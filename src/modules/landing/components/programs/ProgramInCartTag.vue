<script setup lang="ts">
import { computed } from "vue";
import { mdiCheckCircle } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import { useCartStore } from "@/modules/checkout/stores/useCartStore";

const props = defineProps<{ offerId: number }>();

const cart = useCartStore();
const inCart = computed(() => cart.has(props.offerId));
</script>

<template>
  <!-- Marca los programas que el visitante ya agregó, para no tener que recordarlos. -->
  <span
    v-if="inCart"
    class="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 font-mono text-caption font-semibold tracking-wide text-success-DEFAULT uppercase"
  >
    <HeroCore :path="mdiCheckCircle" class="size-3.5 shrink-0" />
    En tu carrito
  </span>
</template>
