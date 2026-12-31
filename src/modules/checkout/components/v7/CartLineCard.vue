<script setup lang="ts">
import type { CartLine, CartProblem } from "../../models/checkout.model";
import { formatMoney } from "../../utils/money";
import CkIcon from "./CkIcon.vue";
import OfferThumb from "./OfferThumb.vue";

defineProps<{ line: CartLine; problem?: CartProblem | null }>();
defineEmits<{ remove: [] }>();
</script>

<template>
  <li class="cp-item" :class="{ bad: problem }">
    <OfferThumb class="cppic" :src="line.imageUrl" />
    <div class="cpinfo">
      <span class="cptag" :class="{ path: line.isPath }">{{ line.kind }}</span>
      <h3>{{ line.name }}</h3>
      <p v-if="line.meta" class="meta"><CkIcon name="clock" /> {{ line.meta }}</p>
      <p v-if="problem" class="err"><CkIcon name="alert" /> {{ problem.message }}</p>
    </div>
    <div class="cpbuy">
      <b>{{ formatMoney(line.price, line.currency) }}</b>
      <small>1 cupo · no acumulable</small>
      <button type="button" :aria-label="`Quitar ${line.name}`" @click="$emit('remove')"><CkIcon name="x" /> Quitar</button>
    </div>
  </li>
</template>
