<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { mdiPlus } from "@mdi/js";

import { HeroCore } from "@/shared/components";
import LandingImage from "@/modules/landing/components/ui/LandingImage.vue";
import { checkoutService } from "../services/checkout.service";
import type { CartLine } from "../models/checkout.model";
import { useCartStore } from "../stores/useCartStore";
import { formatMoney } from "../utils/money";

/**
 * "Completa tu formación": programas que sugiere el backend
 * (`checkout/recommendations`). Él excluye los agotados, los que ya están en el
 * carrito y los que el alumno tiene matriculados, y limita a 2; acá solo se
 * pintan.
 */
const cart = useCartStore();

const recommendations = ref<CartLine[]>([]);
const loading = ref(true);

async function load() {
  recommendations.value = await checkoutService
    .recommendations(cart.ids)
    .catch(() => []);
  loading.value = false;
}

onMounted(load);

// Agregar o quitar un programa cambia qué conviene recomendar.
watch(() => cart.ids.join(","), load);
</script>

<template>
  <!-- Sin recomendaciones no se dibuja el bloque: un título sin nada debajo
       ocupa lugar y no dice nada. -->
  <section v-if="!loading && recommendations.length" class="mt-9">
    <div class="mb-4 flex flex-wrap items-center gap-2.5">
      <span
        class="font-display text-xl font-bold tracking-tight text-secondary-900"
      >
        Completa tu formación
      </span>
      <span class="text-sm text-secondary-500">· suelen llevarse juntos</span>
    </div>

    <div class="grid grid-cols-1 gap-3.5 md:grid-cols-2">
      <article
        v-for="offer in recommendations"
        :key="offer.offerId"
        class="flex items-center gap-4 rounded-adm-lg border border-line bg-surface-paper p-4"
      >
        <LandingImage
          :src="offer.imageUrl"
          :alt="offer.name"
          :fallback-text="offer.prefix"
          img-class="size-16 shrink-0 rounded-adm-md border border-line object-cover"
          fallback-class="grid size-16 shrink-0 place-items-center rounded-adm-md border border-line bg-surface-cream font-mono text-[0.5rem] text-secondary-400"
        />

        <div class="min-w-0 flex-1">
          <span
            class="font-mono text-[0.594rem] tracking-[0.06em] text-secondary-400 uppercase"
          >
            {{ offer.kind }}
          </span>
          <p
            class="mt-0.5 truncate font-display text-base font-bold tracking-tight text-secondary-900"
          >
            {{ offer.name }}
          </p>
          <p
            class="mt-1.5 font-display text-base font-extrabold text-primary-500"
          >
            {{ formatMoney(offer.price, offer.currency) }}
          </p>
        </div>

        <button
          type="button"
          class="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-pill border-[1.5px] border-primary-500 bg-accent-soft text-primary-500"
          :aria-label="`Agregar ${offer.name} al carrito`"
          @click="cart.add(offer.offerId)"
        >
          <HeroCore :path="mdiPlus" class="size-5" />
        </button>
      </article>
    </div>
  </section>
</template>
