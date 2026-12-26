<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import PathCard from './PathCard.vue'
import type { Offer } from '../../models/offer.model'
import './lineas.css'

const props = defineProps<{ offers: Offer[]; loading: boolean }>()

const current = ref(0)
const active = computed(() => Math.min(current.value, Math.max(0, props.offers.length - 1)))
/** Con tres líneas o más se elige una a la vez. */
const picking = computed(() => props.offers.length >= 3)

const rail = useTemplateRef<HTMLElement>('rail')

function show(i: number) {
  const n = props.offers.length
  current.value = (i + n) % n
  const tab = rail.value?.children[current.value] as HTMLElement | undefined
  if (!rail.value || !tab) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  rail.value.scrollTo({ left: tab.offsetLeft - (rail.value.clientWidth - tab.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' })
}
</script>

<template>
  <section v-if="loading || offers.length" class="block routes on-dark" :aria-busy="loading || undefined">
    <div class="wrap">
      <div class="rv intro">
        <h2>Tu carrera se levanta piso por piso</h2>
        <p class="lead">Diplomados y especializaciones: varios cursos en una sola ruta, para sumar un nivel con cada uno, con docentes en actividad.</p>
      </div>

      <div v-if="loading" class="lineas" aria-label="Cargando las líneas de carrera">
        <header class="lineas-head">
          <div class="lineas-cover lineas-cover-sk hv-sk" />
          <div class="lineas-sk-title"><i class="hv-sk" style="height: 2rem" /><i class="hv-sk" style="height: 1.4rem; width: 70%" /></div>
          <i class="hv-sk" style="height: 2rem; width: 8rem" />
          <i class="hv-sk lineas-sk-pill" style="width: 12rem" />
        </header>
        <div class="lineas-body">
          <div class="lineas-stage">
            <i class="hv-sk" style="height: 2.5rem; width: 10rem" />
            <div class="lineas-scene"><i class="hv-sk" style="width: 60%; max-width: 18rem; aspect-ratio: 2" /></div>
            <i class="hv-sk" style="height: 1.6rem; width: 45%" />
            <i class="hv-sk" style="height: 1rem; width: 75%" />
          </div>
          <div class="lineas-index">
            <i v-for="k in 4" :key="k" class="hv-sk" style="height: 3.25rem" />
          </div>
        </div>
      </div>

      <template v-else>
        <div v-if="picking" class="lineas-pick">
          <button type="button" aria-label="Línea anterior" @click="show(active - 1)">←</button>
          <div ref="rail" class="lineas-tabs" role="group" aria-label="Elige una línea de carrera">
            <button v-for="(o, i) in offers" :key="o.id" type="button" :title="o.name" :aria-pressed="i === active" @click="show(i)">{{ o.name }}</button>
          </div>
          <p aria-live="polite">{{ active + 1 }} de {{ offers.length }}</p>
          <button type="button" aria-label="Línea siguiente" @click="show(active + 1)">→</button>
        </div>
        <PathCard v-for="(o, i) in offers" :key="o.id" :offer="o" :hidden="picking && i !== active" />
      </template>
    </div>
  </section>
</template>
