<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import HomePicture from './HomePicture.vue'
import type { Offer } from '../../models/offer.model'

/**
 * Ficha del carrusel de programas. Sin `offer` es la silueta de carga.
 * `catalog`: añade «Curso con {docente}», como en la página de programas.
 */
const props = defineProps<{ offer?: Offer; index: number; catalog?: boolean }>()

const who = computed(() => {
  const o = props.offer
  if (!props.catalog || !o) return ''
  const kind = o.type === 'learning_path' ? 'Línea de carrera' : 'Curso'
  const names = [...new Set(o.courses.map((c) => c.teacher).filter(Boolean))]
  if (!names.length) return kind
  const shown = names.slice(0, 2).join(' y ')
  return `${kind} con ${names.length > 2 ? `${names.slice(0, 2).join(', ')} y ${names.length - 2} más` : shown}`
})

// Dibujos que quedan a la vista cuando el programa no tiene imagen (o falla).
const ART = [
  'M50 40H270V160H50zM140 40V110M140 135V160M50 100H100M125 100H140M205 40V85M205 110V160M205 110H270M100 100a25 25 0 0 1 25 25M140 110a25 25 0 0 1 25 25',
  'M160 30l90 45v70l-90 45-90-45V75zM70 75l90 45 90-45M160 120v70M70 98l90 45 90-45M70 121l90 45 90-45M115 52l90 45v70M205 52l-90 45v70',
  'M20 150c50-10 60-60 110-55s50 55 100 40 50-70 75-75M20 172c50-10 60-60 110-55s50 55 100 40 50-70 75-75M20 128c50-10 60-60 110-55s50 55 100 40 50-70 75-75M20 106c50-10 60-60 110-55s50 55 100 40 50-70 75-75',
]
const art = computed(() => (ART[props.offer?.type === 'learning_path' ? 2 : props.index % 3] ?? '').split(/(?=M)/))

const courses = computed(() => (props.offer?.courses ?? []).map((c) => c.name).filter(Boolean))
const path = computed(() => courses.value.length > 1 ? courses.value.slice(0, courses.value.length > 5 ? 4 : 5) : [])
const rest = computed(() => courses.value.length > 5 ? courses.value.length - 4 : 0)
const tags = computed(() => [...new Set((props.offer?.courses ?? []).flatMap((c) => c.tags ?? []))].slice(0, 4))

const until = computed(() => {
  const day = props.offer?.enrollment_end_date?.slice(0, 10)
  if (!day || !(new Date(`${day}T23:59:59`).getTime() > Date.now())) return ''
  return new Date(`${day}T00:00`).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' })
})

const specs = computed(() => {
  const o = props.offer
  if (!o) return []
  const slots = o.available_slots
  return [
    { label: 'Duración', value: o.duration_label ?? '' },
    { label: 'Inscripción hasta', value: until.value },
    {
      label: 'Cupos libres',
      value: slots == null ? '' : slots > 0 ? String(slots) : 'Agotados',
      seats: slots && slots > 0 && o.max_students ? Math.min(1, slots / o.max_students) : null,
    },
  ].filter((s) => s.value)
})

// Inclinación que sigue al ratón y trazo del dibujo al entrar en pantalla.
const card = ref<HTMLElement | null>(null)
const seen = ref(false)
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
let io: IntersectionObserver | null = null

function tilt(event: PointerEvent) {
  const el = card.value
  if (!el || still || event.pointerType !== 'mouse') return
  const r = el.getBoundingClientRect()
  el.style.setProperty('--px', ((event.clientX - r.left) / r.width - 0.5).toFixed(3))
  el.style.setProperty('--py', ((event.clientY - r.top) / r.height - 0.5).toFixed(3))
}
function untilt() {
  card.value?.style.setProperty('--px', '0')
  card.value?.style.setProperty('--py', '0')
}

onMounted(() => {
  if (still || !props.offer || !card.value) return
  io = new IntersectionObserver(([e]) => { if (e) seen.value = e.isIntersecting }, { threshold: 0.25 })
  io.observe(card.value)
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <article
    ref="card"
    class="prog-card"
    :class="[`prog-t${index % 3}`, { 'prog-seen': seen }]"
    @pointermove="tilt"
    @pointerleave="untilt"
  >
    <div class="prog-in">
      <div class="prog-art">
        <template v-if="offer">
          <span v-if="offer.prefix" aria-hidden="true">{{ offer.prefix }}</span>
          <svg viewBox="0 0 320 200" aria-hidden="true"><path v-for="(d, i) in art" :key="i" pathLength="1" :d="d" /></svg>
          <HomePicture :src="offer.image_url" :alt="offer.image_alt" />
          <em v-if="offer.status_label" class="prog-state">{{ offer.status_label }}</em>
        </template>
      </div>
      <div v-if="offer" class="prog-body">
        <h3>{{ offer.name }}</h3>
        <p v-if="who" class="pg-who">{{ who }}</p>
        <ol v-if="path.length" class="prog-path">
          <li v-for="(name, i) in path" :key="i">{{ name }}</li>
          <li v-if="rest" class="prog-rest">+{{ rest }} cursos más</li>
        </ol>
        <ul v-else-if="tags.length" class="prog-tags">
          <li v-for="tag in tags" :key="tag">{{ tag }}</li>
        </ul>
        <dl v-if="specs.length" class="prog-specs">
          <div v-for="s in specs" :key="s.label">
            <dt>{{ s.label }}</dt>
            <dd>{{ s.value }}<i v-if="s.seats" class="prog-seats" :style="{ '--v': s.seats }" /></dd>
          </div>
        </dl>
        <div class="prog-buy">
          <b>{{ offer.price }}</b>
          <RouterLink class="btn white" :to="offer.href" :aria-label="`Quiero saber más de ${offer.name}`">Quiero saber más</RouterLink>
        </div>
      </div>
      <!-- Silueta: el mismo marcado con texto tapado, para conservar altos y rejilla. -->
      <div v-else class="prog-body">
        <h3><span>Programa de ejemplo</span></h3>
        <ol class="prog-path"><li v-for="i in 3" :key="i">xxxxxxxx</li></ol>
        <dl class="prog-specs">
          <div v-for="i in 3" :key="i"><dt>xxxxxxxxxxxx</dt><dd>xxxxxxx</dd></div>
        </dl>
        <div class="prog-buy"><b>S/ 000.00</b><span class="btn white">Quiero saber más</span></div>
      </div>
    </div>
  </article>
</template>
