<script setup lang="ts">
import { computed } from 'vue'
import type { Testimonial } from '../../models/testimonial.model'
import OpinionCard from './OpinionCard.vue'
import OpinionsStream from './OpinionsStream.vue'
import './opiniones.css'

const props = defineProps<{ reviews: Testimonial[]; loading: boolean }>()

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
/* Hasta 5 quietas; desde 6 se mueven solas. */
const moving = computed(() => !reduce && props.reviews.length > 5)
</script>

<template>
  <section v-if="loading" class="block op-section" aria-busy="true" aria-label="Cargando las opiniones">
    <div class="wrap op-head">
      <span class="hv-sk op-sk-title" />
      <span class="hv-sk op-sk-lead" />
    </div>
    <div class="wrap">
      <div class="op-grid">
        <blockquote v-for="i in 3" :key="i">
          <span class="hv-sk op-sk-line" /><span class="hv-sk op-sk-line" /><span class="hv-sk op-sk-line short" />
          <footer><span class="hv-sk op-sk-face" /><span class="hv-sk op-sk-name" /></footer>
        </blockquote>
      </div>
    </div>
  </section>
  <section v-else-if="reviews.length" class="block op-section">
    <div class="wrap op-head">
      <h2 class="rv">No nos creas. Créeles a ellos.</h2>
      <p class="lead">Esto cuentan quienes ya llevaron nuestros programas.{{ moving ? ' Arrástralas para verlas a tu ritmo.' : '' }}</p>
    </div>
    <div class="wrap">
      <OpinionsStream v-if="moving" :reviews="reviews" />
      <div v-else class="op-grid" :data-n="reviews.length">
        <OpinionCard v-for="(review, i) in reviews" :key="i" :review="review" />
      </div>
    </div>
  </section>
</template>
