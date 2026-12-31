<script setup lang="ts">
import { ref, watch } from "vue";
import { useCartStore } from "../../stores/useCartStore";
import RollingAmount from "./RollingAmount.vue";

/* El total solo lo da el servidor: esqueleto mientras llega, "—" si no lo hay. */
const cart = useCartStore();

/* Al agregar o quitar el total queda vacío un momento: se recuerda el anterior. */
const last = ref(cart.totals?.total ?? null);
watch(
  () => cart.totals?.total,
  (total) => {
    if (total !== undefined) last.value = total;
  },
);
</script>

<template>
  <strong v-if="cart.totals && !cart.validateFailed">
    <RollingAmount :value="cart.totals.total" :currency="cart.currency" />
  </strong>
  <strong v-else-if="cart.validateFailed || (!cart.validating && cart.problems.length)">—</strong>
  <i v-else class="sk" style="width: 9rem; height: 2.6rem" role="status" aria-label="Calculando total" />
</template>
