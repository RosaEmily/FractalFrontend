<script setup lang="ts">
/**
 * Acreditaciones: sello giratorio y una placa por socio, que se estampa al llegar.
 * Desde tres, las filas corren solas.
 */
import { computed, ref } from 'vue'
import type { Partner } from '../../models/general.model'
import { useGeneralStore } from '../../stores/useGeneralStore'
import AllyPlate from './AllyPlate.vue'
import AlliesFlow from './AlliesFlow.vue'
import './allies.css'

const props = defineProps<{ partners: Partner[]; loading: boolean }>()

const generalStore = useGeneralStore()
const ringText = computed(() => {
  const name = generalStore.data?.site_name?.trim().toUpperCase()
  return `ACREDITACIONES OFICIALES ✦${name ? ` ${name} ✦` : ''}`
})

/** Relleno del esqueleto: solo da forma, va tapado. */
const GHOSTS = [1, 2, 3, 4, 5].map((i) => ({ id: String(i), name: 'xxxxxxxxxx', image_url: '', image_alt: '' }))

const list = computed(() => (props.loading ? GHOSTS : props.partners))
const count = computed(() => list.value.length)

const size = computed(() => (count.value <= 2 ? 'xl' : count.value <= 6 ? 'l' : count.value <= 12 ? 'm' : 's'))
const columns = computed(() => {
  const n = count.value
  const c = n <= 3 ? n : n === 4 ? 2 : n === 5 || n === 6 || n === 9 ? 3 : n <= 8 ? 4 : n <= 20 && n % 5 ? 4 : 5
  const small = size.value === 's'
  return { '--c': c, '--t': Math.min(n, small ? 4 : 3), '--m': Math.min(n, small ? 2 : c === 1 ? 1 : 2) }
})

const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const flows = computed(() => !still && !props.loading && count.value > 2)
const open = ref(false)

/** Cuántas placas a la vista antes de plegar: en pantalla ancha (d) y en móvil (m). */
const SHOW = { d: 20, m: 8 }
const buttons = computed(() => Object.entries(SHOW).filter(([, max]) => count.value > max + 2))
const extra = (i: number) => buttons.value.filter(([, max]) => i >= max).map(([key]) => `allies-x${key}`)

const label = (max: number) => (open.value ? 'Ver menos' : flows.value ? `Ver los ${count.value}` : `Ver ${count.value - max} más`)

const section = ref<HTMLElement | null>(null)
function toggle() {
  open.value = !open.value
  if (!open.value) section.value?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
}
</script>

<template>
  <section
    v-if="count"
    :key="String(loading)"
    ref="section"
    class="allies"
    :class="{ sk: loading, 'allies-flows': flows, 'allies-open': open }"
    :data-size="size"
    :aria-busy="loading || undefined"
    :aria-label="loading ? 'Cargando las acreditaciones' : undefined"
  >
    <div class="wrap allies-in" :inert="loading">
      <div class="allies-head rv">
        <svg class="allies-seal" viewBox="0 0 200 200" role="img" aria-label="Acreditaciones oficiales">
          <circle class="allies-disc" cx="100" cy="100" r="98" />
          <circle cx="100" cy="100" r="90" />
          <circle cx="100" cy="100" r="58" />
          <g class="allies-spin">
            <path id="hv-allies-ring" d="M100 26a74 74 0 1 1-.01 0" />
            <text><textPath href="#hv-allies-ring" textLength="462" lengthAdjust="spacingAndGlyphs">{{ ringText }}</textPath></text>
          </g>
          <path class="allies-cube" d="M100 66l30 17v34l-30 17-30-17V83zM70 83l30 17 30-17M100 100v34" />
          <path class="allies-check" d="M84 101l11 11 22-24" />
        </svg>
        <h2>Software y sellos que pesan en tu CV</h2>
      </div>
      <div class="allies-board">
        <AlliesFlow v-if="flows" :partners="list" :open="open" />
        <ul v-else class="allies-wall rv" :style="columns">
          <AllyPlate v-for="(partner, i) in list" :key="partner.id" :partner="partner" :class="extra(i)" :style="{ '--i': i % 12 }" />
        </ul>
        <template v-if="!loading">
          <button
            v-for="[key, max] in buttons"
            :key="key"
            type="button"
            class="allies-more"
            :class="`allies-more-${key}`"
            :aria-expanded="open"
            @click="toggle"
          >
            {{ label(max) }}
          </button>
        </template>
      </div>
    </div>
  </section>
</template>
