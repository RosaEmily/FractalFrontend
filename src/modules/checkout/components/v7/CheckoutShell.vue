<script setup lang="ts">
/**
 * Marco de la compra v7: franja, logo y sesión arriba; pasos en la cabecera y
 * barra de acciones abajo, sobre la franja legal. Sin menú ni pie del sitio.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch } from "vue";
import { RouterLink, useRouter } from "vue-router";
import Logo from "@/assets/fractal.png";
import { syncClassroomUser, useClassroomRole } from "@/modules/classroom/composables/useClassroomRole";
import { useSiteContact } from "@/modules/landing/composables/useSiteContact";
import { useOnline } from "@/shared/composables/useOnline";
import { useServiceReload } from "@/shared/composables/useServiceStatus";
import { hasSession } from "@/shared/utils/session";
import { useNotice } from "../../composables/v7/useNotice";
import { useCartStore } from "../../stores/useCartStore";
import { formatMoney } from "../../utils/money";
import CheckoutDialog from "./CheckoutDialog.vue";
import CheckoutLegal from "./CheckoutLegal.vue";
import CheckoutSteps from "./CheckoutSteps.vue";
import CkIcon from "./CkIcon.vue";
import type { StepKey } from "./stepKeys";
import "@/modules/landing/components/home/base.css";
import "@/modules/landing/components/navbar/header.css";
import "@/modules/landing/components/v7/page/page.css";
import "./checkout.css";
import "./bar.css";

const props = defineProps<{
  view: "carrito" | "cuenta" | "pago" | "pagar" | "verificando" | "sinconfirmar" | "exito" | "rechazado";
  step: StepKey;
  fail?: boolean;
  busy?: boolean;
  /** Sin `bar` no hay barra de acciones: ya no hay compra que cancelar. */
  bar?: { primary?: string; off?: boolean; busy?: boolean; method?: string } | null;
}>();
const emit = defineEmits<{ primary: [] }>();

const router = useRouter();
const cart = useCartStore();
const { notice, hide } = useNotice();
const { topStripText } = useSiteContact();

/* Una cookie no es reactiva: se lee al montar y el perfil se relee. */
const loggedIn = ref(hasSession("classroom"));
const { fullName, initials, user } = useClassroomRole();

const online = useOnline();
watch(online, (isOnline) => {
  if (isOnline && cart.validateFailed) cart.validate();
});
useServiceReload(() => (cart.validateFailed ? cart.validate() : undefined));

const confirmCancel = ref(false);
const cancelPurchase = () => {
  confirmCancel.value = false;
  cart.clear();
  router.push({ name: "programs" });
};

const count = computed(() => `${cart.count} ${cart.count === 1 ? "ítem" : "ítems"}`);
const mixed = computed(() => cart.problems.some((p) => p.code === "mixed_currency"));

/* Cada pantalla empieza arriba, también las que cambian sin cambiar de ruta. */
const root = ref<HTMLElement | null>(null);
watch(() => props.view, () => root.value?.scrollTo?.({ top: 0 }));

/* La barra fija no debe tapar el foco ni el final del panel lateral. */
const barEl = ref<HTMLElement | null>(null);
const barHeight = ref(0);
const measure = async () => {
  await nextTick();
  barHeight.value = barEl.value?.offsetHeight ?? 0;
};
onMounted(() => {
  syncClassroomUser();
  measure();
  window.addEventListener("resize", measure);
});
onUpdated(measure);
onBeforeUnmount(() => window.removeEventListener("resize", measure));
</script>

<template>
  <div ref="root" class="hv7 cp-root" :data-view="view" :style="{ '--bar': `${barHeight}px` }">
    <div class="hdr-strip">
      <span class="flex items-center gap-2.5">
        <span class="size-1.5 shrink-0 rounded-full bg-primary-500 animate-pulse-dot" />
        {{ topStripText ?? "Autodesk Authorized Training Center en Perú" }}
      </span>
    </div>

    <header class="cp-top">
      <RouterLink to="/" class="cp-logo" aria-label="Ir al inicio"><img :src="Logo" alt="Fractal Studio" /></RouterLink>
      <div v-if="loggedIn && fullName" class="cp-user">
        <i>{{ initials }}</i>
        <span><b>{{ fullName }}</b><small>{{ user?.email }}</small></span>
      </div>
      <RouterLink v-else-if="!loggedIn && view !== 'cuenta'" class="btn cp-line cp-enter" :to="{ name: 'checkout-auth' }">
        <CkIcon name="user" />Iniciar sesión
      </RouterLink>
    </header>

    <main :aria-busy="busy">
      <section class="pg-head cp-head">
        <div class="wrap">
          <div class="pg-intro"><slot name="intro" :logged-in="loggedIn" /></div>
          <div class="cp-art"><CheckoutSteps :now="step" :fail="fail" :logged-in="loggedIn" /></div>
        </div>
      </section>
      <div class="wrap cp-body"><slot /></div>
    </main>

    <div v-if="props.bar" ref="barEl" class="cp-bar" role="region" aria-label="Acciones de la compra">
      <button type="button" class="cancel" @click="confirmCancel = true">Cancelar compra</button>
      <div class="cpend">
        <span v-if="cart.totals && cart.count && !cart.validateFailed && !mixed" class="mt">
          <small>Total · {{ count }}{{ props.bar.method ? ` · ${props.bar.method}` : "" }}</small>
          <b>{{ formatMoney(cart.totals.total, cart.currency) }}</b>
        </span>
        <span class="ssl"><CkIcon name="lock" /> Pago seguro · SSL</span>
        <button
          v-if="props.bar.primary"
          type="button"
          class="btn cp-main"
          :disabled="props.bar.off || props.bar.busy"
          :aria-busy="!!props.bar.busy"
          @click="emit('primary')"
        >
          <template v-if="props.bar.busy"><i class="spin" /> Procesando…</template>
          <template v-else>{{ props.bar.primary }}<CkIcon name="go" /></template>
        </button>
      </div>
    </div>

    <CheckoutLegal />

    <CheckoutDialog
      :open="confirmCancel"
      icon="cart"
      title="¿Seguro que quieres salir?"
      keep="Continuar con mi compra"
      confirm="Sí, cancelar compra"
      @dismiss="confirmCancel = false"
      @confirm="cancelPurchase"
    >
      <p>Tu pedido está casi listo. Si cancelas, se vacía el carrito y tendrás que elegir todo de nuevo desde el catálogo.</p>
      <div class="lose">
        <span>{{ cart.count }} {{ cart.count === 1 ? "programa" : "programas" }} en tu carrito</span>
        <b v-if="cart.totals">{{ formatMoney(cart.totals.total, cart.currency) }}</b>
      </div>
    </CheckoutDialog>

    <div v-if="notice" class="cp-toast" role="alert">
      <CkIcon name="alert" />
      <p>{{ notice }}</p>
      <button type="button" aria-label="Cerrar aviso" @click="hide"><CkIcon name="x" /></button>
    </div>
  </div>
</template>
