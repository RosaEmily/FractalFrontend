<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import type { CartLine } from "../../models/checkout.model";
import { checkoutService } from "../../services/checkout.service";
import { useCartStore } from "../../stores/useCartStore";
import { formatMoney } from "../../utils/money";
import CkIcon from "./CkIcon.vue";
import OfferThumb from "./OfferThumb.vue";

/* El backend excluye agotadas, las del carrito y las matriculadas. */
const cart = useCartStore();
const offers = ref<CartLine[]>([]);
const emit = defineEmits<{ added: [offerId: number] }>();

const load = async () => {
  offers.value = await checkoutService.recommendations(cart.ids).catch(() => []);
};
onMounted(load);
watch(() => cart.ids.join(","), load);

const add = (offerId: number) => {
  emit("added", offerId);
  cart.add(offerId);
};
</script>

<template>
  <section v-if="offers.length" class="cp-up">
    <h2>Completa tu formación <small>suelen llevarse juntos</small></h2>
    <ul>
      <li v-for="offer in offers" :key="offer.offerId">
        <OfferThumb :src="offer.imageUrl" />
        <div><small>{{ offer.kind }}</small><b>{{ offer.name }}</b><span>{{ formatMoney(offer.price, offer.currency) }}</span></div>
        <button type="button" :aria-label="`Agregar ${offer.name} al carrito`" @click="add(offer.offerId)"><CkIcon name="plus" /></button>
      </li>
    </ul>
  </section>
</template>
