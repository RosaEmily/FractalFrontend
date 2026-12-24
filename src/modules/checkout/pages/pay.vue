<script setup lang="ts">
import { ErrorCode } from "@/shared/constants/error-code";
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import LandingButton from "@/modules/landing/components/ui/LandingButton.vue";
import { CaptchaFieldUi, InputTextCore, SkeletonCore } from "@/shared/components";
import { useCaptcha } from "@/shared/composables/useCaptcha";
import { isUncertainFailure, safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import { getSessionUserId } from "@/shared/utils/session";
import CheckoutLayout from "../layouts/main.vue";
import StepLayout from "../components/StepLayout.vue";
import PayMark from "../components/PayMark.vue";
import QrCode from "../components/QrCode.vue";
import type { PaymentMethod } from "../models/checkout.model";
import { checkoutService } from "../services/checkout.service";
import { useCartStore } from "../stores/useCartStore";
import { formatMoney } from "../utils/money";

const route = useRoute();
const router = useRouter();
const cart = useCartStore();
const toast = useToastStore();

const method = ref<PaymentMethod | null>(null);
const loading = ref(true);
const paying = ref(false);

/**
 * Captcha propio: la compra es un flujo crítico. Cada imagen admite UN intento
 * y vence a los 90 s, así que tras cualquier fallo se pide otra; el botón queda
 * bloqueado hasta que haya imagen y respuesta.
 */
const captcha = useCaptcha();
const captchaError = ref<string | null>(null);
const canPay = computed(
  () =>
    !captcha.enabled.value || (!!captcha.token.value && captcha.filled.value),
);

const methodId = Number(route.query.method);
/** A nombre de quién se abrió la pantalla (el mismo perfil que muestra la cabecera). */
const mountedUserId = getSessionUserId("classroom");

// Solo el total del servidor; mientras llega no se inventa una cifra.
const totalLabel = computed(() => (cart.totals ? formatMoney(cart.totals.total, cart.currency) : "…"));

/** Qué explica la pantalla, según cómo cobra el método elegido. */
const SUB: Record<PaymentMethod["type"], string> = {
  card: "Ingresa los datos de tu tarjeta.",
  wallet: "Escanea el código con tu app y confirma el pago desde tu celular.",
  redirect: "Serás redirigido a la pasarela segura de {name} para completar el pago.",
};

onMounted(async () => {
  if (cart.isEmpty || !methodId) {
    router.replace({ name: "checkout-cart" });
    return;
  }

  cart.ensureValidated();

  const { data, error } = await safeRequest(() => checkoutService.methods(), { showAlert: false });
  loading.value = false;

  if (!data) {
    // Fallo de red: se avisa en vez de mandar a elegir otro método.
    if (error?.code !== ErrorCode.REQUEST_CANCELLED) {
      toast.showToastError({ detail: "No pudimos cargar los métodos de pago. Inténtalo de nuevo." });
      router.replace({ name: "checkout-method" });
    }
    return;
  }

  method.value = data.find((m) => m.id === methodId) ?? null;

  // Un método que ya no está activo no puede cobrar: se vuelve a elegir.
  if (!method.value) router.replace({ name: "checkout-method" });
});

/**
 * Registra la matrícula.
 *
 * La API crea la matrícula y cobra con el método elegido (`PaymentGatewayService`,
 * hoy simulado: siempre aprueba). `payment_status` de la respuesta dice cómo
 * terminó; un cobro rechazado va a la pantalla de rechazo.
 */
const pay = async () => {
  if (paying.value || !method.value) return;

  captchaError.value = null;
  if (!canPay.value) {
    captchaError.value = "Escribe el código de la imagen.";
    return;
  }

  // Se bloquea ANTES del primer await: un doble clic llega mientras se valida.
  paying.value = true;

  let ok = false;
  try {
    ok = await cart.validate();
  } catch {
    // Red o 5xx al validar: se libera el botón para poder reintentar.
    paying.value = false;
    toast.showToastError({ detail: "No pudimos validar tu carrito. Inténtalo de nuevo." });
    return;
  }
  // Fallo de red al validar (no un problema del carrito): se queda para reintentar.
  if (!ok && cart.validateFailed) {
    paying.value = false;
    toast.showToastError({ detail: "No pudimos validar tu carrito. Inténtalo de nuevo." });
    return;
  }
  if (!ok) {
    paying.value = false;
    toast.showToastError({ detail: "Revisa tu carrito: hay programas que ya no se pueden comprar." });
    router.push({ name: "checkout-cart" });
    return;
  }

  // La compra viaja con la sesión vigente, que otra pestaña puede haber
  // cambiado: se recarga para mostrar a quién se matricularía antes de enviar.
  if (getSessionUserId("classroom") !== mountedUserId) {
    window.location.reload();
    return;
  }

  const { data, error } = await safeRequest(
    () =>
      checkoutService.purchase(cart.offerIds, method.value!.id, captcha.payload()),
    { showAlert: false },
  );

  // Copia ignorada o cancelada: la compra en curso decide el resultado.
  if (error?.code === ErrorCode.REQUEST_CANCELLED) return;
  paying.value = false;

  // Sesión vencida: el interceptor ya lleva al login; no hubo rechazo.
  if (error?.httpCode === 401) return;

  // La imagen ya se gastó (acierte o no): siempre se pide otra si seguimos aquí.
  if (!data) void captcha.load();

  if (!data) {
    // Captcha mal resuelto o vencido: se corrige aquí, sin ir al rechazo.
    if (
      error?.code === ErrorCode.CAPTCHA_INVALID ||
      error?.code === ErrorCode.CAPTCHA_REQUIRED
    ) {
      captchaError.value = error.message;
      return;
    }

    // Demasiados intentos: no se llegó a cobrar, se reintenta aquí.
    if (error?.httpCode === 429) {
      toast.showToastError({ detail: "Demasiados intentos. Espera un momento y vuelve a intentarlo." });
      return;
    }

    // Sin respuesta (red, 5xx): el cobro puede haberse confirmado en el servidor.
    // No se declara rechazo ni se limpia el carrito: se pide revisar antes de reintentar.
    if (!error || isUncertainFailure(error)) {
      toast.showToastError({
        detail:
          "No pudimos confirmar el resultado de tu pago. Revisa tus cursos en el aula antes de intentarlo de nuevo.",
      });
      return;
    }

    // Validación del servidor (cupo, ventana, ya matriculado): se corrige en el carrito.
    if (error.code === "VALIDATION_ERROR") {
      toast.showToastError({ detail: error.message });
      router.push({ name: "checkout-cart" });
      return;
    }

    router.replace({ name: "checkout-rejected", query: { method: String(method.value.id), code: error.code } });
    return;
  }

  if (data.payment_status !== "paid") {
    // Rechazo real de la pasarela: pantalla propia con motivos y salidas.
    router.replace({
      name: "checkout-rejected",
      query: { method: String(method.value.id), code: "declined" },
    });
    return;
  }

  cart.clear();
  router.replace({ name: "checkout-success", query: { enrollment: String(data.enrollment_id) } });
};
</script>

<template>
  <CheckoutLayout step="card">
    <StepLayout
      :index="3"
      :eyebrow="`MÉTODO · ${(method?.name ?? '').toUpperCase()}`"
      title="Completa tu pago."
      :sub="method ? SUB[method.type].replace('{name}', method.name) : ''"
      @back="router.push({ name: 'checkout-method' })"
    >
      <SkeletonCore v-if="loading" class="max-w-140 bg-surface-cream! rounded-adm-lg!" height="16rem" />

      <div v-else-if="method" class="max-w-140">
        <!-- ── Tarjeta ──────────────────────────────────────────────── -->
        <div v-if="method.type === 'card'" class="rounded-adm-lg border border-line bg-surface-paper p-7">
          <!-- Tarjeta ilustrativa: da contexto de qué se está llenando. -->
          <div
            class="co-card-bg relative mb-6 overflow-hidden rounded-adm-lg p-6 text-white"
          >
            <span class="absolute -top-8 -right-8 size-35 rounded-pill bg-primary-500 opacity-25" />
            <div class="relative flex items-center justify-between">
              <span class="co-card-chip h-8 w-10.5 rounded-adm-sm" />
              <PayMark name="visa" :height="26" />
            </div>
            <p class="relative mt-6.5 font-mono text-base tracking-[0.08em] sm:text-[1.313rem] sm:tracking-[0.12em]">
              •••• •••• •••• ••••
            </p>
            <div class="relative mt-4.5 flex justify-between font-mono text-xs">
              <span><span class="block text-[0.563rem] opacity-60">TITULAR</span>—</span>
              <span><span class="block text-[0.563rem] opacity-60">VENCE</span>—</span>
            </div>
          </div>

          <!--
            Los campos van deshabilitados a propósito: sin pasarela integrada,
            un formulario que acepte un número de tarjeta real recogería datos
            sensibles que nadie puede procesar ni proteger.
          -->
          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label class="sm:col-span-2 block">
              <span class="mb-1.5 block text-small font-medium text-secondary-500">Número de tarjeta</span>
              <InputTextCore class="checkout-field" type="text" disabled placeholder="0000 0000 0000 0000" />
            </label>
            <label class="sm:col-span-2 block">
              <span class="mb-1.5 block text-small font-medium text-secondary-500">Nombre del titular</span>
              <InputTextCore class="checkout-field" type="text" disabled placeholder="Como aparece en la tarjeta" />
            </label>
            <label class="block">
              <span class="mb-1.5 block text-small font-medium text-secondary-500">Vencimiento</span>
              <InputTextCore class="checkout-field" type="text" disabled placeholder="MM/AA" />
            </label>
            <label class="block">
              <span class="mb-1.5 block text-small font-medium text-secondary-500">CVV</span>
              <InputTextCore class="checkout-field" type="text" disabled placeholder="123" />
            </label>
          </div>

          <p class="mt-4 rounded-adm-md border border-amber-DEFAULT/40 bg-amber-soft px-4 py-3 text-small leading-relaxed text-secondary-500">
            Pago de prueba: la pasarela todavía no está integrada, así que el
            cobro se aprueba al continuar y tu acceso al aula queda activo.
          </p>
        </div>

        <!-- ── Billetera (QR) ───────────────────────────────────────── -->
        <div v-else-if="method.type === 'wallet'" class="rounded-adm-lg border border-line bg-surface-paper p-8 text-center">
          <div class="mb-4.5 inline-flex"><PayMark :name="method.name" :height="34" /></div>

          <div class="mx-auto size-52.5 rounded-adm-lg border border-line bg-white p-4 shadow-sm">
            <QrCode />
          </div>

          <p class="mt-5 text-[0.938rem] font-semibold text-secondary-900">
            Escanea con {{ method.name }} y paga {{ totalLabel }}
          </p>
          <p class="mt-4 rounded-adm-md border border-amber-DEFAULT/40 bg-amber-soft px-4 py-3 text-left text-small leading-relaxed text-secondary-500">
            Pago de prueba: {{ method.name }} aún no está integrado, así que el
            cobro se aprueba al continuar y tu acceso al aula queda activo.
          </p>
        </div>

        <!-- ── Pasarela externa ─────────────────────────────────────── -->
        <div v-else class="rounded-adm-lg border border-line bg-surface-paper p-8 text-center">
          <div class="mb-5.5 inline-flex"><PayMark :name="method.name" :height="38" /></div>

          <h3 class="font-display text-[1.375rem] font-bold text-secondary-900">
            Te llevaremos a {{ method.name }}
          </h3>
          <p class="mx-auto mt-3 max-w-95 text-sm leading-relaxed text-secondary-500">
            Completarás el pago de <strong class="text-secondary-900">{{ totalLabel }}</strong>
            en el entorno seguro de {{ method.name }}. Al terminar, volverás a Fractal.
          </p>

          <p class="mt-4 rounded-adm-md border border-amber-DEFAULT/40 bg-amber-soft px-4 py-3 text-left text-small leading-relaxed text-secondary-500">
            Pago de prueba: la conexión con {{ method.name }} aún no está
            habilitada, así que el cobro se aprueba al continuar y tu acceso al
            aula queda activo.
          </p>
        </div>

        <!-- Verificación de seguridad antes de confirmar. -->
        <CaptchaFieldUi
          v-model:answer="captcha.answer.value"
          class="mt-5"
          :image="captcha.image.value"
          :loading="captcha.loading.value"
          :failed="captcha.failed.value"
          :error="captchaError"
          @refresh="captcha.load()"
        />

        <LandingButton
          variant="primary"
          size="lg"
          :arrow="false"
          class="mt-5.5 w-full justify-center"
          :disabled="paying || !canPay"
          :aria-busy="paying"
          @click="pay"
        >
          {{ paying ? "Procesando…" : `Registrar matrícula — ${totalLabel}` }}
        </LandingButton>
      </div>
    </StepLayout>
  </CheckoutLayout>
</template>
