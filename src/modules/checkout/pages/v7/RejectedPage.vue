<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useSiteContact } from "@/modules/landing/composables/useSiteContact";
import CheckoutIntro from "../../components/v7/CheckoutIntro.vue";
import CheckoutShell from "../../components/v7/CheckoutShell.vue";
import CheckoutVoucher from "../../components/v7/CheckoutVoucher.vue";
import CkIcon, { type CkIconName } from "../../components/v7/CkIcon.vue";
import { usePaymentMethods } from "../../composables/v7/usePaymentMethods";
import { useCartStore } from "../../stores/useCartStore";
import { formatMoney } from "../../utils/money";

const route = useRoute();
const router = useRouter();
const cart = useCartStore();
const { advisorHref } = useSiteContact();
const { methods, load } = usePaymentMethods();

const methodId = route.query.method as string | undefined;
const code = route.query.code as string | undefined;

// Texto propio por código: la URL nunca aporta el mensaje que se muestra.
const REASON_BY_CODE: Record<string, string> = {
  sold_out: "Uno de los programas ya no tiene cupos disponibles.",
  already_enrolled: "Ya estás matriculado en uno de los programas del carrito.",
  enrollment_closed: "La matrícula de uno de los programas ya cerró.",
  enrollment_not_open: "La matrícula de uno de los programas aún no abre.",
  course_already_active: "Uno de los programas incluye un curso que ya llevas en otro programa vigente.",
  schedule_conflict: "El horario de uno de los programas se cruza con tus clases.",
};
const reason = code && Object.keys(REASON_BY_CODE).includes(code) ? REASON_BY_CODE[code] : undefined;
const isKnownCode = !code || code === "declined" || !!reason;
const showPaymentReasons = !code || code === "declined";
const REASONS = [
  "Fondos insuficientes o límite excedido",
  "Datos de la tarjeta incorrectos",
  "Tu banco bloqueó la operación por seguridad",
];

onMounted(() => {
  cart.ensureValidated();
  if (methodId) load();
});

const amount = computed(() =>
  !cart.isEmpty && cart.totals?.total ? formatMoney(cart.totals.total, cart.currency) : null,
);
/** Momento del rechazo; al abrir la URL a mano no existe y no se inventa. */
const at = (window.history.state as { at?: number } | null)?.at;
const tiles = computed(() => {
  const out: { label: string; value: string; icon: CkIconName }[] = [];
  if (at) out.push({ label: "Fecha y hora", value: new Date(at).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" }), icon: "clock" });
  const method = methods.value.find((m) => String(m.id) === methodId);
  if (method) out.push({ label: "Método", value: method.name, icon: "lock" });
  return out;
});

/** Reintentar vuelve al mismo método; el carrito sigue intacto. */
const retry = () =>
  methodId
    ? router.push({ name: "checkout-pay", query: { method: methodId } })
    : router.push({ name: "checkout-method" });
</script>

<template>
  <CheckoutShell view="rechazado" step="cobro" fail>
    <template #intro="{ loggedIn }">
      <CheckoutIntro step="cobro" title="No pudimos procesar" accent="tu pago" :logged-in="loggedIn">
        <template v-if="reason">{{ reason }}</template>
        <template v-else-if="!isKnownCode">
          No pudimos confirmar el resultado. Revisa tus cursos en el aula antes de intentarlo de nuevo.
        </template>
        <template v-else>
          El pago no pudo completarse y <strong>no se realizó ningún cargo</strong>. Verifica los datos o prueba con otro método.
        </template>
      </CheckoutIntro>
    </template>

    <div class="cp-grid first">
      <div class="cp-col">
        <CheckoutVoucher tone="bad" title="Cobro rechazado" :amount="amount" :tiles="tiles" />
        <div v-if="showPaymentReasons" class="cp-card">
          <h2>Posibles motivos</h2>
          <ul class="cp-why"><li v-for="item in REASONS" :key="item">{{ item }}</li></ul>
        </div>
        <div class="cp-card cp-help">
          <CkIcon name="chat" />
          <p>¿Sigues con problemas? <a class="cp-link" :href="advisorHref('Hola, no pude completar mi pago')" target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a></p>
        </div>
      </div>
      <div class="cp-side">
        <div class="cp-sum">
          <header><span>{{ cart.isEmpty ? "Pago no completado" : "Tu carrito sigue intacto" }}</span></header>
          <div v-if="amount" class="tot"><span>Total a pagar</span><strong>{{ amount }}</strong></div>
          <button type="button" class="btn white" @click="retry">Reintentar el pago<CkIcon name="go" /></button>
          <button type="button" class="btn cp-ghost" @click="router.push({ name: 'checkout-method' })">Usar otro método de pago</button>
        </div>
      </div>
    </div>
  </CheckoutShell>
</template>
