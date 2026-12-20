<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { RouterLink, useRouter } from "vue-router";
import Logo from "@/assets/fractal.png";
import LandingButton from "@/modules/landing/components/ui/LandingButton.vue";
import {
  syncClassroomUser,
  useClassroomRole,
} from "@/modules/classroom/composables/useClassroomRole";
import { useOnline } from "@/shared/composables/useOnline";
import { hasSession } from "@/shared/utils/session";
import CheckoutStepBar from "../components/CheckoutStepBar.vue";
import CancelPurchaseDialog from "../components/CancelPurchaseDialog.vue";
import type { CheckoutStep } from "../constants/steps";
import { useCartStore } from "../stores/useCartStore";
import { formatMoney } from "../utils/money";

/*
 * ⚠️ `showSteps` necesita default explícito: Vue castea las props booleanas
 * ausentes a `false`, no a `undefined`, así que `showSteps !== false` era falso
 * en todas las pantallas que no la pasaban — la barra de pasos y el botón de
 * cancelar no se renderizaban nunca.
 */
const props = withDefaults(
  defineProps<{
    step: CheckoutStep;
    showSteps?: boolean;
    /** CTA del paso: vive en el footer, no en el cuerpo de la pantalla. */
    primary?: string;
    primaryDisabled?: boolean;
    loading?: boolean;
  }>(),
  { showSteps: true, primary: "", primaryDisabled: false, loading: false },
);

defineEmits<{ primary: [] }>();

const router = useRouter();
const cart = useCartStore();
const confirmCancel = ref(false);

/*
 * Al volver la señal (el aviso es global, en App.vue), el carrito que no pudo
 * validarse se reintenta solo en vez de esperar un clic.
 */
const online = useOnline();
watch(online, (isOnline) => {
  if (isOnline && cart.validateFailed) cart.validate();
});

/*
 * Con sesión de AULA no hay paso Cuenta: la barra lo quita y la cabecera
 * muestra a quién se le va a matricular. Se lee al montar porque una cookie no
 * es reactiva, y el perfil se relee por si cambió en otra pestaña.
 */
const loggedIn = ref(false);
const { fullName, initials, user } = useClassroomRole();

onMounted(() => {
  syncClassroomUser();
  loggedIn.value = hasSession("classroom");
});

/*
 * Cancelar VACÍA el carrito, así que se confirma antes: es destructivo y el
 * usuario puede haber armado un pedido de varios programas. Salir sin más
 * (el logo, el botón atrás) no borra nada.
 */
const cancelPurchase = () => {
  confirmCancel.value = false;
  cart.clear();
  router.push({ name: "programs" });
};
</script>

<template>
  <!-- La pantalla mide lo que la ventana: cabecera y footer quedan quietos y
       solo el contenido hace scroll, dentro del <main>. -->
  <div class="flex h-dvh flex-col overflow-hidden bg-surface-page">
    <header
      class="z-40 grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b md:gap-6 border-line bg-surface-paper/92 px-4.5 py-4 backdrop-blur-md sm:px-8 lg:px-16"
    >
      <RouterLink to="/" class="shrink-0 justify-self-start">
        <img :src="Logo" alt="Fractal Studio" class="h-9" />
      </RouterLink>

      <!-- La barra desaparece al terminar: en confirmación o rechazo ya no
           hay pasos que recorrer y marcaría un avance sin sentido. -->
      <div v-if="props.showSteps">
        <CheckoutStepBar :current="step" :logged-in="loggedIn" class="hidden md:flex" />
        <CheckoutStepBar :current="step" :logged-in="loggedIn" compact class="md:hidden" />
      </div>
      <span v-else />

      <div class="flex items-center justify-end">
        <div v-if="loggedIn && fullName" class="flex items-center gap-2.25">
          <span
            class="grid size-7.5 shrink-0 place-items-center rounded-pill bg-accent-soft font-display text-small font-bold text-primary-600"
          >
            {{ initials }}
          </span>
          <span class="hidden flex-col leading-tight sm:flex">
            <span class="text-small font-bold whitespace-nowrap text-secondary-900">{{ fullName }}</span>
            <span class="font-mono text-[0.656rem] whitespace-nowrap text-secondary-400">{{ user?.email }}</span>
          </span>
        </div>
      </div>
    </header>

    <CancelPurchaseDialog
      :open="confirmCancel"
      @confirm="cancelPurchase"
      @dismiss="confirmCancel = false"
    />

    <main class="flex min-h-0 flex-1 flex-col overflow-y-auto px-4.5 pt-7 pb-16 sm:px-8 sm:pt-10 lg:px-16">
      <slot />
    </main>

    <!-- Solo mientras haya compra que cancelar: en la confirmación ya se
         registró la matrícula y no hay nada que abandonar. -->
    <footer
      v-if="props.showSteps"
      class="z-30 flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line bg-surface-paper/92 px-4.5 py-3 sm:gap-y-3 sm:py-3.5 backdrop-blur-md sm:px-8 lg:px-16"
    >
      <!-- Discreto a propósito: salir no debe competir con "Proceder al pago".
           El alto mínimo de 44 px lo hace cómodo de tocar sin que destaque. -->
      <button
        type="button"
        class="order-2 min-h-11 w-full cursor-pointer rounded-pill px-2 font-body text-small font-medium text-secondary-500 underline-offset-2 transition-colors duration-150 hover:text-danger-DEFAULT hover:underline focus-visible:text-danger-DEFAULT sm:order-none sm:w-auto"
        @click="confirmCancel = true"
      >
        Cancelar compra
      </button>

      <div class="order-1 flex w-full items-center justify-between gap-3 sm:order-none sm:w-auto sm:justify-start sm:gap-5">
        <!-- Total siempre visible en móvil, donde el resumen queda más abajo. -->
        <span v-if="cart.totals" class="flex flex-col leading-tight sm:hidden">
          <span class="font-mono text-micro tracking-[0.06em] text-secondary-400 uppercase">Total</span>
          <span class="font-display text-base font-extrabold text-secondary-900">
            {{ formatMoney(cart.totals.total, cart.currency) }}
          </span>
        </span>
        <span
          class="hidden items-center gap-2 sm:inline-flex font-mono text-caption font-semibold tracking-[0.06em] whitespace-nowrap text-secondary-500"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" class="text-success-DEFAULT" aria-hidden="true">
            <rect x="4" y="10" width="16" height="11" rx="2.5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.7" />
            <path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
            <circle cx="12" cy="15" r="1.6" fill="currentColor" />
          </svg>
          <span class="hidden sm:inline">PAGO SEGURO · SSL</span>
          <span class="sm:hidden">SSL</span>
        </span>

        <LandingButton
          v-if="props.primary"
          variant="primary"
          size="md"
          :disabled="props.primaryDisabled || props.loading"
          :aria-busy="props.loading"
          @click="$emit('primary')"
        >
          {{ props.loading ? "Procesando…" : props.primary }}
        </LandingButton>
      </div>
    </footer>
  </div>
</template>
