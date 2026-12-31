<script setup lang="ts">
/** Barra inferior (hasta 1023 px): aparece cuando la tarjeta de inscripción quedó arriba. */
import { computed, onBeforeUnmount, ref, toRef, watch } from "vue";
import { useProgramEnrollment } from "../../../composables/useProgramEnrollment";
import { useSiteContact } from "../../../composables/useSiteContact";
import type { Offer } from "../../../models/offer.model";

const props = defineProps<{ offer: Offer; anchor: HTMLElement | null | undefined }>();

const { soldOut, canBuy, inCart, enroll, priceFormatted } = useProgramEnrollment(toRef(props, "offer"));
const { advisorHref } = useSiteContact();
const advisor = computed(() => advisorHref(`Hola, quiero información sobre el programa ${props.offer.name}`));
const external = computed(() => advisor.value.startsWith("http"));

const show = ref(false);
let io: IntersectionObserver | null = null;
watch(
  () => props.anchor,
  (el) => {
    io?.disconnect();
    if (!el || typeof IntersectionObserver === "undefined") return;
    io = new IntersectionObserver(([entry]) => {
      show.value = !!entry && !entry.isIntersecting && entry.boundingClientRect.top < window.innerHeight / 2;
    });
    io.observe(el);
  },
  { immediate: true },
);
onBeforeUnmount(() => io?.disconnect());
</script>

<template>
  <div class="dt-bar" :class="{ show }">
    <p>
      <small>{{ canBuy ? "Inversión" : soldOut ? "Cupo lleno" : "Matrícula cerrada" }}</small>
      <b>{{ priceFormatted }}</b>
    </p>
    <button v-if="canBuy" type="button" class="btn solid" @click="enroll">{{ inCart ? "Ver mi carrito" : "Inscribirme" }}</button>
    <a
      v-else class="btn solid" :href="advisor"
      :target="external ? '_blank' : undefined" :rel="external ? 'noopener noreferrer' : undefined"
    >Consultar</a>
  </div>
</template>
