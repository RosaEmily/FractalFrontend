<script setup lang="ts">
/** Canales del panel: WhatsApp destacado, teléfono y correo, y la sede con su plano. */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PageEmpty from '../page/PageEmpty.vue'
import { useSiteContact } from '../../../composables/useSiteContact'
import { useLandingScroller } from '../../../composables/useLandingScroller'
import { vEnter } from './enter'

defineProps<{ loading: boolean; failed: boolean }>()
defineEmits<{ retry: [] }>()

const { email, phone, address, mailHref, telHref, whatsappHref, whatsappDigits, footer } = useSiteContact()
const notes = computed(() => footer.value?.contactPage)
const chat = computed(() => whatsappHref())
/** El número de WhatsApp se muestra como el panel escribió el celular, si es el mismo. */
const chatNumber = computed(() => {
  const digits = whatsappDigits.value ?? ''
  const own = phone.value?.replace(/\D/g, '')
  return own && digits.endsWith(own) ? phone.value : `+${digits}`
})
const rows = computed(() => [
  ...(phone.value && telHref.value
    ? [{ key: 'phone', label: 'Teléfono', value: phone.value, href: telHref.value, note: notes.value?.phoneNote ?? 'Llámanos directamente', path: 'M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2C10.500 21 3 13.500 3 6a2 2 0 0 1 2-2z' }]
    : []),
  ...(email.value && mailHref.value
    ? [{ key: 'mail', label: 'Correo', value: email.value, href: mailHref.value, note: notes.value?.emailNote ?? 'Respondemos en menos de 24 horas hábiles', path: 'M3 6h18v12H3zM3 7l9 7 9-7' }]
    : []),
])
const mapsHref = computed(() =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.value ?? '')}`)

const BLOCKS = [[30, 20, 80, 48], [140, 10, 60, 38], [30, 92, 70, 40], [140, 92, 60, 44], [232, 10, 60, 58], [318, 20, 70, 48], [232, 92, 62, 44], [318, 92, 82, 48], [428, 10, 80, 38], [428, 92, 48, 44], [500, 30, 80, 106], [30, 160, 80, 40], [140, 160, 70, 40], [320, 160, 80, 40], [428, 160, 90, 40]]
const GO = 'M5 12h14M13 6l6 6-6 6'

/* WhatsApp y el plano siguen al puntero. */
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
function follow(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || reduce) return
  const el = event.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  el.style.setProperty('--px', ((event.clientX - r.left) / r.width - 0.5).toFixed(3))
  el.style.setProperty('--py', ((event.clientY - r.top) / r.height - 0.5).toFixed(3))
}
function release(event: PointerEvent) {
  const el = event.currentTarget as HTMLElement
  el.style.removeProperty('--px')
  el.style.removeProperty('--py')
}

/* La columna acompaña al formulario solo si cabe entera. */
const scroller = useLandingScroller()
const side = ref<HTMLElement | null>(null)
const stick = ref(false)
let observer: ResizeObserver | null = null
onMounted(() => {
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(() => {
    stick.value = !!side.value && side.value.offsetHeight < (scroller?.value?.clientHeight ?? window.innerHeight) - 32
  })
  observer.observe(side.value!)
  if (scroller?.value) observer.observe(scroller.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="side" class="ct-side" :class="{ stick }">
    <template v-if="loading">
      <i v-for="n in 3" :key="n" class="ct-sk ch" aria-hidden="true" />
    </template>
    <PageEmpty
      v-else-if="failed" kind="error" title="No pudimos cargar los canales"
      :actions="[{ label: 'Reintentar' }]" @action="$emit('retry')"
    />
    <template v-else>
      <a
        v-if="chat" v-enter class="ct-wa" :href="chat" target="_blank" rel="noopener noreferrer"
        @pointermove="follow" @pointerleave="release"
      >
        <svg class="ct-chat" viewBox="0 0 150 110" aria-hidden="true"><g class="b1"><rect x="6" y="8" width="96" height="42" rx="18" /><circle cx="34" cy="29" r="4" /><circle cx="54" cy="29" r="4" /><circle cx="74" cy="29" r="4" /></g><g class="b2"><rect x="48" y="60" width="96" height="42" rx="18" /><path d="M76 81l10 10 20-20" /></g></svg>
        <small><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8.500 19zM9 9c0 3 3 6 6 6l1-1.500-2.200-1-1 1c-1.300-.5-2.300-1.500-2.800-2.800l1-1-1-2.200z" /></svg> WhatsApp</small>
        <b>{{ chatNumber }}</b>
        <em>{{ notes?.whatsappNote ?? 'Escríbenos por chat' }}</em>
        <span class="go">Abrir chat <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="GO" /></svg></span>
      </a>
      <div v-if="rows.length" v-enter="1" class="ct-rows">
        <a v-for="row in rows" :key="row.key" class="ct-row" :href="row.href">
          <span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="row.path" /></svg></span>
          <span><small>{{ row.label }}</small><b>{{ row.value.split('@')[0] }}<template v-if="row.value.includes('@')"><wbr>@{{ row.value.split('@')[1] }}</template></b><em>{{ row.note }}</em></span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="GO" /></svg>
        </a>
      </div>
      <div v-if="address" v-enter="2" class="ct-sede" @pointermove="follow" @pointerleave="release">
        <div class="ct-plano">
          <svg viewBox="0 0 600 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect v-for="([x, y, w, h], i) in BLOCKS" :key="i" :x="x" :y="y" :width="w" :height="h" rx="5" />
            <path class="ruta" d="M-10 180H122V78H216" />
          </svg>
          <span class="pin"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12zM12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z" /></svg></span>
        </div>
        <div class="ct-dir">
          <small>Sede</small>
          <b>{{ address }}</b>
          <a class="btn white" :href="mapsHref" target="_blank" rel="noopener noreferrer">Cómo llegar <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="GO" /></svg></a>
        </div>
      </div>
    </template>
  </div>
</template>
