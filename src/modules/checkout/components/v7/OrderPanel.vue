<script setup lang="ts">
import { useCartStore } from "../../stores/useCartStore";
import { formatMoney } from "../../utils/money";
import CartTotal from "./CartTotal.vue";
import CkIcon from "./CkIcon.vue";
import OfferThumb from "./OfferThumb.vue";

const cart = useCartStore();
</script>

<template>
  <aside class="cp-card cp-order">
    <h2>Tu pedido</h2>
    <div v-if="cart.validateFailed" class="cp-card cp-state" role="alert">
      <span class="ic"><CkIcon name="alert" /></span>
      <h2>No pudimos cargar tu pedido</h2>
      <p>Revisa tu conexión e inténtalo de nuevo.</p>
      <button type="button" class="btn cp-line" @click="cart.validate()">Reintentar<CkIcon name="re" /></button>
    </div>
    <ul v-else-if="!cart.lines.length" aria-busy="true" aria-label="Cargando tu pedido">
      <li v-for="n in cart.count || 1" :key="n">
        <i class="sk" style="width: 3.25rem; height: 3.25rem" />
        <div><i class="sk" style="width: 100%; height: 0.9rem" /><i class="sk" style="width: 50%; height: 0.7rem" /></div>
        <i class="sk" style="width: 4rem; height: 1rem" />
      </li>
    </ul>
    <ul v-else>
      <li v-for="line in cart.lines" :key="line.offerId">
        <OfferThumb :src="line.imageUrl" />
        <div><b>{{ line.name }}</b><small>{{ line.kind }}</small></div>
        <span>{{ formatMoney(line.price, line.currency) }}</span>
      </li>
    </ul>
    <div class="tot"><span>Total a pagar</span><CartTotal /></div>
  </aside>
</template>
