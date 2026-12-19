<script setup lang="ts">
import LandingEyebrow from "@/modules/landing/components/ui/LandingEyebrow.vue";
import { SkeletonCore } from "@/shared/components";
import LandingImage from "@/modules/landing/components/ui/LandingImage.vue";
import StepState from "./StepState.vue";
import CheckoutSummary from "./CheckoutSummary.vue";
import { useCartStore } from "../stores/useCartStore";
import { hasSession } from "@/shared/utils/session";
import { formatMoney } from "../utils/money";

/* Sin imagen propia, la del sistema: nunca un recuadro con texto. */
const placeholder = new URL("@/assets/course/placeholder.jpg", import.meta.url).href;

const props = defineProps<{
  index: number;
  eyebrow: string;
  title: string;
  sub?: string;
}>();

defineEmits<{ back: [] }>();

const cart = useCartStore();

/* Con sesión la barra omite "Cuenta": el número del paso la acompaña. */
const stepNumber = props.index > 2 && hasSession("classroom") ? props.index - 1 : props.index;
</script>

<template>
  <button
    type="button"
    class="mb-5.5 inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-secondary-500 transition-colors hover:text-secondary-900"
    @click="$emit('back')"
  >
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M13 8H3M7 4 3 8l4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    Volver
  </button>

  <div class="grid grid-cols-1 items-start gap-10 min-[56.25rem]:grid-cols-[1.55fr_1fr]">
    <section class="min-w-0">
      <LandingEyebrow :index="stepNumber">{{ eyebrow }}</LandingEyebrow>
      <h1 class="mt-3.5 font-display text-[1.875rem] leading-[1.1] font-bold tracking-[-0.02em] text-secondary-900 sm:text-[2.5rem]">
        {{ title }}
      </h1>
      <p v-if="sub" class="mt-2.5 max-w-135 text-[0.969rem] leading-normal text-secondary-500">
        {{ sub }}
      </p>

      <div class="mt-7.5">
        <slot />
      </div>

    </section>

    <!-- En una columna el pedido va ARRIBA, como en el diseño. -->
    <aside class="min-w-0 min-[56.25rem]:sticky min-[56.25rem]:-top-5">
      <div class="rounded-adm-lg border border-line bg-surface-paper p-6 shadow-md">
        <p class="mb-4 font-mono text-caption tracking-[0.08em] text-secondary-400 uppercase">Tu pedido</p>
        <!-- Sin líneas aún: esqueleto mientras carga, aviso si falló. Nunca en blanco. -->
        <div v-if="!cart.lines.length" class="mb-4.5">
          <StepState
            v-if="cart.validateFailed"
            compact
            title="No pudimos cargar tu pedido"
            text="Revisa tu conexión e inténtalo de nuevo."
            action="Reintentar"
            @action="cart.validate()"
          />
          <div v-else class="flex flex-col gap-3" aria-busy="true" aria-label="Cargando tu pedido">
            <div v-for="n in cart.count || 1" :key="n" class="flex items-center gap-3">
              <SkeletonCore class="bg-surface-cream! rounded-adm-sm!" width="2.875rem" height="2.875rem" />
              <SkeletonCore class="bg-surface-cream! rounded-adm-sm!" width="60%" height="2.25rem" />
            </div>
          </div>
        </div>
        <ul v-else class="mb-4.5 flex flex-col gap-3">
          <li v-for="item in cart.lines" :key="item.offerId" class="flex items-center gap-3">
            <LandingImage
              :src="item.imageUrl"
              :alt="`Imagen de ${item.name}`"
              :fallback-src="placeholder"
              img-class="size-11.5 shrink-0 rounded-adm-sm border border-line object-cover"
            />
            <div class="min-w-0 flex-1">
              <p class="truncate text-[0.844rem] leading-tight font-semibold text-secondary-900">{{ item.name }}</p>
              <p class="mt-0.5 font-mono text-[0.656rem] text-secondary-400">{{ item.kind }}</p>
            </div>
            <span class="font-display text-[0.938rem] font-bold whitespace-nowrap text-secondary-900">
              {{ formatMoney(item.price, item.currency) }}
            </span>
          </li>
        </ul>
        <CheckoutSummary v-if="cart.lines.length || !cart.validateFailed" dense />
      </div>
    </aside>
  </div>
</template>
