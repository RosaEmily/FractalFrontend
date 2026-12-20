<script setup lang="ts">
import { computed } from "vue";
import { mdiCartOutline } from "@mdi/js";
import { HeroCore, ModalCore } from "@/shared/components";
import LandingButton from "@/modules/landing/components/ui/LandingButton.vue";
import { useCartStore } from "../stores/useCartStore";
import { formatMoney } from "../utils/money";

defineProps<{ open: boolean }>();

const emit = defineEmits<{ confirm: []; dismiss: [] }>();

const cart = useCartStore();

const TITLE = "¿Seguro que quieres salir?";

/** Lo que se pierde, dicho con sus cifras: es el motivo para no irse. */
const summary = computed(() => {
  const noun = cart.count === 1 ? "programa" : "programas";
  return `${cart.count} ${noun} en tu carrito`;
});
const total = computed(() =>
  cart.totals ? formatMoney(cart.totals.total, cart.currency) : null,
);

// Escape, clic en el fondo y bloqueo de scroll los resuelve el Dialog de PrimeVue.
const pt = {
  root: {
    class: "!rounded-adm-lg !border-0 !bg-surface-paper !shadow-lg",
    "aria-label": TITLE,
  },
  mask: { class: "!bg-secondary-900/45 !p-5 backdrop-blur-[2px]" },
};
</script>

<template>
  <ModalCore
    :model-value="open"
    modal
    :show-header="false"
    :closable="false"
    :draggable="false"
    :dismissable-mask="true"
    :block-scroll="true"
    :base-z-index="200"
    content-class="!p-7"
    :style="{ width: '100%', maxWidth: '25rem' }"
    :pt="pt"
    @update:model-value="(v) => !v && emit('dismiss')"
  >
    <div
      class="mb-4 grid size-11 place-items-center rounded-pill bg-accent-soft text-primary-500"
    >
      <HeroCore :path="mdiCartOutline" class="size-6" />
    </div>

    <h3 class="font-display text-[1.188rem] font-bold text-secondary-900">
      {{ TITLE }}
    </h3>
    <p class="mt-2.5 font-body text-sm leading-relaxed text-secondary-500">
      Tu pedido está casi listo. Si cancelas, se vacía el carrito y tendrás que
      elegir todo de nuevo desde el catálogo.
    </p>

    <!-- Lo que se perdería: cantidad y total, para que la decisión sea concreta. -->
    <div
      class="mt-4 mb-5.5 flex items-center justify-between gap-3 rounded-adm-md border border-line bg-surface-page px-4 py-3"
    >
      <span class="font-body text-small font-semibold text-secondary-900">{{
        summary
      }}</span>
      <span
        v-if="total"
        class="font-display text-base font-extrabold text-secondary-900"
      >
        {{ total }}
      </span>
    </div>

    <!-- El botón principal es el primero del DOM: recibe el foco al abrir. -->
    <LandingButton size="lg" class="w-full" autofocus @click="emit('dismiss')">
      Continuar con mi compra
    </LandingButton>
    <button
      type="button"
      class="mt-2 min-h-11 w-full cursor-pointer rounded-pill py-2 text-center font-body text-small font-medium text-secondary-400 underline-offset-2 transition-colors duration-150 hover:text-danger-DEFAULT hover:underline focus-visible:text-danger-DEFAULT"
      @click="emit('confirm')"
    >
      Sí, cancelar compra
    </button>
  </ModalCore>
</template>
