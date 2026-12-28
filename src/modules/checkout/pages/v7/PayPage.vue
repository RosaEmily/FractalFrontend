<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSiteContact } from "@/modules/landing/composables/useSiteContact";
import BrandMark from "../../components/v7/BrandMark.vue";
import CaptchaBox from "../../components/v7/CaptchaBox.vue";
import CheckoutIntro from "../../components/v7/CheckoutIntro.vue";
import CheckoutShell from "../../components/v7/CheckoutShell.vue";
import CheckoutVoucher from "../../components/v7/CheckoutVoucher.vue";
import CkIcon from "../../components/v7/CkIcon.vue";
import OrderPanel from "../../components/v7/OrderPanel.vue";
import { useNotice } from "../../composables/v7/useNotice";
import { usePaymentMethods } from "../../composables/v7/usePaymentMethods";
import { usePurchase } from "../../composables/v7/usePurchase";
import type { PaymentMethodType } from "../../models/checkout.model";
import { useCartStore } from "../../stores/useCartStore";
import { formatMoney } from "../../utils/money";

const route = useRoute();
const router = useRouter();
const cart = useCartStore();
const { show } = useNotice();
const { advisorHref } = useSiteContact();
const { methods, loading, load } = usePaymentMethods();

const methodId = Number(route.query.method);
const method = computed(() => methods.value.find((m) => m.id === methodId) ?? null);
const { captcha, captchaError, canPay, paying, stage, charging, uncertainAt, pay } = usePurchase(() => method.value);

// Solo el total del servidor; mientras llega no se inventa una cifra.
const total = computed(() => (cart.totals ? formatMoney(cart.totals.total, cart.currency) : "…"));

const SUB: Record<PaymentMethodType, string> = {
  card: "Revisa el total y registra tu matrícula.",
  wallet: "Revisa el total y registra tu matrícula.",
  redirect: "Serás redirigido a la pasarela segura de {name} para completar el pago.",
};
/* Aviso del cobro simulado: hoy siempre se aprueba. */
const test = computed(() => {
  const name = method.value?.name;
  const why = {
    card: "la pasarela todavía no está integrada",
    wallet: `${name} aún no está integrado`,
    redirect: `la conexión con ${name} aún no está habilitada`,
  }[method.value?.type ?? "card"];
  return `${why}, así que el cobro se aprueba al continuar y tu acceso al aula queda activo.`;
});
const STAGES = ["Revisando tu carrito", "Cobrando", "Registrando tu matrícula"];

onMounted(async () => {
  if (cart.isEmpty || !methodId) return router.replace({ name: "checkout-cart" });
  cart.ensureValidated();
  if (!(await load())) return;
  if (!methods.value.length && !method.value) show("No pudimos cargar los métodos de pago. Inténtalo de nuevo.");
  // Un método que ya no está activo no puede cobrar: se vuelve a elegir.
  if (!method.value) router.replace({ name: "checkout-method" });
});

const view = computed(() => (paying.value ? "verificando" : uncertainAt.value ? "sinconfirmar" : "pagar"));
const methodLabel = computed(() => (method.value?.type === "card" ? "Tarjeta" : method.value?.name));
const tiles = computed(() => [
  {
    label: "Fecha y hora",
    value: uncertainAt.value?.toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" }) ?? "",
    icon: "clock" as const,
  },
  { label: "Método", value: method.value?.name ?? "", icon: "lock" as const },
]);
const backToPay = () => (uncertainAt.value = null);
</script>

<template>
  <CheckoutShell
    :view="view"
    step="cobro"
    :fail="view === 'sinconfirmar'"
    :busy="loading"
    :bar="view === 'pagar' ? { method: methodLabel } : null"
  >
    <template #intro="{ loggedIn }">
      <CheckoutIntro v-if="view === 'verificando'" step="cobro" title="Verificando" accent="tu pago" :logged-in="loggedIn">
        No cierres ni recargues esta página.
      </CheckoutIntro>
      <CheckoutIntro v-else-if="view === 'sinconfirmar'" step="cobro" title="No pudimos confirmar" accent="tu pago" :logged-in="loggedIn">
        Puede que el cobro sí se haya realizado. Revisa tus cursos en el aula antes de intentarlo de nuevo.
      </CheckoutIntro>
      <CheckoutIntro
        v-else
        step="cobro"
        title="Completa"
        accent="tu pago"
        :logged-in="loggedIn"
        :back="{ label: 'Método', name: 'checkout-method' }"
      >
        {{ method ? SUB[method.type].replace("{name}", method.name) : "" }}
      </CheckoutIntro>
    </template>

    <div v-if="view === 'verificando'" class="cp-card cp-verify" role="status">
      <div class="cp-emblem verificando" aria-hidden="true">
        <svg viewBox="0 0 200 200">
          <circle class="cpring" cx="100" cy="100" r="88" pathLength="1" />
          <circle class="disc" cx="100" cy="100" r="68" />
          <circle v-for="(x, i) in [68, 100, 132]" :key="x" class="dot" :style="{ '--k': i }" :cx="x" cy="100" r="8" />
        </svg>
      </div>
      <h2>{{ charging }} con {{ method?.name }}</h2>
      <ol>
        <li v-for="(text, i) in STAGES" :key="text" :class="{ done: i < stage, now: i === stage, just: i === stage - 1 }">
          <i><CkIcon v-if="i < stage" name="ok" /><b v-else-if="i === stage" class="spin" /></i>{{ text }}
        </li>
      </ol>
    </div>

    <div v-else-if="view === 'sinconfirmar'" class="cp-grid first">
      <div class="cp-col">
        <CheckoutVoucher tone="wait" title="Cobro sin confirmar" :amount="charging" :tiles="tiles" />
        <div class="cp-card cp-how">
          <h2>Antes de volver a pagar</h2>
          <ol>
            <li>Entra al aula y revisa si tus cursos ya aparecen</li>
            <li>Si no aparecen, escríbenos para revisar el cobro</li>
          </ol>
        </div>
      </div>
      <div class="cp-side">
        <div class="cp-sum">
          <header><span>No pagues dos veces</span></header>
          <button type="button" class="btn white" @click="router.push({ name: 'classroom-home' })">Ir al aula<CkIcon name="go" /></button>
          <a class="btn cp-ghost" :href="advisorHref('Hola, no se confirmó mi pago')" target="_blank" rel="noopener noreferrer">Escribir por WhatsApp<CkIcon name="go" /></a>
          <button type="button" class="btn cp-ghost" @click="backToPay">Volver al pago</button>
        </div>
      </div>
    </div>

    <div v-else class="cp-grid">
      <div class="cp-col">
        <template v-if="loading || !method">
          <i class="sk" style="width: 100%; height: 6rem" role="status" aria-label="Cargando" />
          <div class="cp-card"><i class="sk" style="width: 100%; height: 11rem" /></div>
          <i class="sk pill" style="width: 100%; height: 3.5rem" />
        </template>
        <template v-else>
          <div class="cp-due">
            <div><span>Vas a pagar</span><strong>{{ total }}</strong></div>
            <span v-if="method.type === 'card'" class="marks">
              <BrandMark v-for="brand in ['visa', 'mastercard', 'amex', 'diners']" :key="brand" :name="brand" />
            </span>
            <BrandMark v-else :name="method.name" />
            <button type="button" class="btn cp-line" @click="router.push({ name: 'checkout-method' })">Cambiar método</button>
          </div>
          <div v-if="method.type === 'redirect'" class="cp-card">
            <div class="cp-center">
              <h2>Te llevaremos a {{ method.name }}</h2>
              <p>Completarás el pago de <strong>{{ total }}</strong> en el entorno seguro de {{ method.name }}. Al terminar, volverás a Fractal.</p>
              <div class="cp-hop" aria-hidden="true"><span>Fractal</span><i /><span>{{ method.name }}</span></div>
            </div>
          </div>
          <p class="cp-test"><CkIcon name="alert" /><span><b>Pago de prueba:</b> {{ test }}</span></p>
          <CaptchaBox
            v-model:answer="captcha.answer.value"
            :image="captcha.image.value"
            :loading="captcha.loading.value"
            :failed="captcha.failed.value"
            :error="captchaError"
            @refresh="captcha.load()"
          />
          <button id="pay" type="button" class="btn cp-main cp-pay" :disabled="paying || !canPay" :aria-busy="paying" @click="pay">
            Registrar matrícula — {{ total }}<CkIcon name="go" />
          </button>
          <p class="soft cp-under">Al confirmar se realiza el cobro y verás tu constancia.</p>
        </template>
      </div>
      <div class="cp-side"><OrderPanel /></div>
    </div>
  </CheckoutShell>
</template>
