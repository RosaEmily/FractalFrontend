<script setup lang="ts">
import { SkeletonCore } from "@/shared/components";
import { ErrorCode } from "@/shared/constants/error-code";
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import CheckoutLayout from "../layouts/main.vue";
import StepLayout from "../components/StepLayout.vue";
import RadioButton from "primevue/radiobutton";
import LandingButton from "@/modules/landing/components/ui/LandingButton.vue";
import PayMark from "../components/PayMark.vue";
import type { PaymentMethod } from "../models/checkout.model";
import { checkoutService } from "../services/checkout.service";
import { useCartStore } from "../stores/useCartStore";

const router = useRouter();
const cart = useCartStore();
const toast = useToastStore();

const methods = ref<PaymentMethod[]>([]);
const selected = ref<number | null>(null);
const loading = ref(true);
const paying = ref(false);

// Una tarjeta no es una marca: la fila muestra las que acepta, como el carrito.
const CARD_BRANDS = ["visa", "mastercard", "amex"];

const loadFailed = ref(false);

const loadMethods = async () => {
  const { data, error } = await safeRequest(() => checkoutService.methods(), { showAlert: false });
  loadFailed.value = !data && error?.code !== ErrorCode.REQUEST_CANCELLED;
  methods.value = data ?? [];
  // Preselecciona el primero: negocio ya decidió el orden con `sort_order`.
  selected.value = methods.value[0]?.id ?? null;
  loading.value = false;
};

const reload = async () => {
  loading.value = true;
  await loadMethods();
};

onMounted(async () => {
  /*
   * Cada paso es una URL recargable, así que se puede llegar aquí sin haber
   * pasado por el carrito: sin ítems no hay nada que pagar.
   */
  if (cart.isEmpty) {
    router.replace({ name: "checkout-cart" });
    return;
  }

  // Repone los totales del servidor tras una recarga; si no, el resumen
  // quedaría en S/ 0.00 hasta que el usuario volviera al carrito.
  cart.ensureValidated();

  await loadMethods();
});

/**
 * Avanza a la pantalla de cobro del método elegido.
 *
 * No compra aquí: cada método tiene su propia pantalla (formulario de tarjeta,
 * QR de billetera o salto a la pasarela), y esa es la que registra la matrícula.
 * Antes se compraba directo desde este paso, saltándose esas tres pantallas del
 * diseño.
 */
const goToPayment = async () => {
  if (!selected.value || paying.value) return;

  // Revalida antes de avanzar: el cupo pudo llenarse mientras elegía el método.
  paying.value = true;
  let ok = false;
  try {
    ok = await cart.validate();
  } catch {
    paying.value = false;
    toast.showToastError({ detail: "No pudimos validar tu carrito. Inténtalo de nuevo." });
    return;
  }
  paying.value = false;

  // Fallo de red al validar (no un problema del carrito): se queda para reintentar.
  if (!ok && cart.validateFailed) {
    toast.showToastError({ detail: "No pudimos validar tu carrito. Inténtalo de nuevo." });
    return;
  }

  if (!ok) {
    toast.showToastError({ detail: "Revisa tu carrito: hay programas que ya no se pueden comprar." });
    router.push({ name: "checkout-cart" });
    return;
  }

  router.push({ name: "checkout-pay", query: { method: String(selected.value) } });
};
</script>

<template>
  <CheckoutLayout
    step="method"
    :primary="selected ? 'Continuar' : 'Selecciona un método'"
    :primary-disabled="!selected || loading"
    :loading="paying"
    @primary="goToPayment"
  >
    <StepLayout
      :index="4"
      eyebrow="Método de pago"
      title="Elige cómo pagar."
      sub="Elige el método con el que quieres completar tu matrícula."
      @back="router.push({ name: 'checkout-buyer' })"
    >
      <div v-if="loading" class="space-y-3">
        <SkeletonCore v-for="n in 4" :key="n" class="bg-surface-cream! rounded-adm-md!" height="4.5rem" />
      </div>

      <div v-else-if="loadFailed" class="max-w-160 rounded-adm-lg border border-line bg-surface-paper p-7 text-center">
        <p class="text-[0.938rem] text-secondary-500">No pudimos cargar los métodos de pago.</p>
        <LandingButton variant="secondary" size="md" :arrow="false" class="mt-4" @click="reload">Reintentar</LandingButton>
      </div>

      <div v-else class="flex max-w-160 flex-col gap-3">
        <label
          v-for="method in methods"
          :key="method.id"
          class="flex cursor-pointer items-center gap-4 rounded-adm-lg border-[1.5px] bg-surface-paper px-5 py-[1.125rem] transition-all"
          :class="selected === method.id ? 'border-primary-500 shadow-md' : 'border-line shadow-sm hover:border-secondary-400'"
        >
          <RadioButton
            v-model="selected"
            name="payment-method"
            :value="method.id"
            class="shrink-0"
          />
          <span class="min-w-0 flex-1">
            <span class="block font-display text-[1.063rem] font-bold text-secondary-900">
              {{ method.name }}
            </span>
            <span class="mt-[0.188rem] block text-[0.813rem] text-secondary-500">{{ method.description }}</span>
          </span>
          <span class="flex shrink-0 items-center gap-2">
            <PayMark
              v-for="brand in method.type === 'card' ? CARD_BRANDS : [method.name]"
              :key="brand"
              :name="brand"
              :height="method.type === 'card' ? 22 : 26"
              :class="brand === 'amex' ? 'max-sm:hidden' : ''"
            />
          </span>
        </label>
      </div>
    </StepLayout>
  </CheckoutLayout>
</template>
