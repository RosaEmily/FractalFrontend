<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useMediaQuery } from '@/shared/composables/useMediaQuery'
import type { Banner } from '../../models/general.model'

const props = defineProps<{ slide: Banner; active: boolean; draggable: boolean }>()
const emit = defineEmits<{ drag: [on: boolean]; swipe: [dir: number] }>()

const desktop = computed(() => props.slide.desktop || props.slide.mobile)
const mobile = computed(() => (props.slide.mobile || props.slide.desktop || '').replace(/ /g, '%20'))
const failed = ref(false)
watch(desktop, () => { failed.value = false })

const isMobile = useMediaQuery('(max-width:52rem)')
const alt = computed(() => (isMobile.value && props.slide.mobile && props.slide.image_alt_mobile) || props.slide.image_alt)

/** Título en palabras (entran una por una); la porción `**...**` va resaltada. */
const title = computed(() => {
  const text = props.slide.title ?? ''
  const match = text.match(/\*\*(.+?)\*\*/)
  const parts = match
    ? [text.slice(0, match.index), match[1]!, text.slice(match.index! + match[0].length)]
    : [text]
  let word = 0
  return parts.map((part, i) => ({
    accent: i === 1,
    tokens: part.split(/(\s+)/).filter(Boolean).map(t => ({ text: t, word: t.trim() ? word++ : -1 })),
  }))
})

const facts = computed(() => {
  const meta = props.slide.meta
  return [['Inicia', meta?.inicia], ['Duración', meta?.duracion], ['Cupos', meta?.cupos], ['Precio', meta?.precio]]
    .filter(([, value]) => value)
})

// Arrastre: la imagen sigue al dedo y el aviso acompaña al puntero.
let from: number | null = null
const figure = (e: PointerEvent) => e.currentTarget as HTMLElement

function onDown(e: PointerEvent) {
  if (!props.draggable || e.button) return
  from = e.clientX
  figure(e).classList.add('hero-drag')
  figure(e).setPointerCapture(e.pointerId)
  emit('drag', true)
}
function onMove(e: PointerEvent) {
  const el = figure(e)
  const box = el.getBoundingClientRect()
  el.style.setProperty('--hx', `${e.clientX - box.left}px`)
  el.style.setProperty('--hy', `${e.clientY - box.top}px`)
  if (from !== null) el.style.setProperty('--drag', `${(e.clientX - from) * .45}px`)
}
function onEnd(e: PointerEvent) {
  if (from === null) return
  const moved = e.type === 'pointerup' ? e.clientX - from : 0
  from = null
  figure(e).classList.remove('hero-drag')
  figure(e).style.removeProperty('--drag')
  emit('drag', false)
  if (Math.abs(moved) > 50) emit('swipe', moved < 0 ? 1 : -1)
}
</script>

<template>
  <div class="slide" :class="[slide.dark ? 'slide-dark' : 'slide-light', { on: active }]" :inert="!active">
    <div class="wrap">
      <div class="copy">
        <span v-if="slide.tag" class="tag">{{ slide.tag }}</span>
        <p v-if="slide.kicker" class="kicker">{{ slide.kicker }}</p>
        <h1 v-if="slide.title" :class="{ 'hero-long': slide.title.length > 55 }"><template v-for="(part, i) in title" :key="i"><span :class="{ acc: part.accent }"><template v-for="(token, j) in part.tokens" :key="j"><span v-if="token.word >= 0" class="hero-word" :style="{ '--w': token.word }">{{ token.text }}</span><template v-else>{{ token.text }}</template></template></span></template></h1>
        <p v-if="slide.sub" class="sub">{{ slide.sub }}</p>
        <div v-if="slide.cta || slide.cta2" class="actions">
          <RouterLink v-if="slide.cta" class="btn main" to="/programs">{{ slide.cta }}</RouterLink>
          <RouterLink v-if="slide.cta2" class="btn ghost" to="/contact">{{ slide.cta2 }}</RouterLink>
        </div>
        <div v-if="facts.length" class="facts">
          <div v-for="[label, value] in facts" :key="label!"><small>{{ label }}</small><b>{{ value }}</b></div>
        </div>
      </div>

      <figure
        v-if="desktop && !failed"
        class="shot"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onEnd"
        @pointercancel="onEnd"
      >
        <img class="back" :src="desktop" alt="" aria-hidden="true">
        <picture>
          <source media="(max-width:52rem)" :srcset="mobile">
          <img :src="desktop" :alt="alt" draggable="false" @error="failed = true">
        </picture>
        <!-- Copia «en plano» (bordes por filtro SVG), decorativa. -->
        <picture class="hero-plan" aria-hidden="true">
          <source media="(max-width:52rem)" :srcset="mobile">
          <img :src="desktop" alt="" draggable="false">
        </picture>
        <span v-if="draggable" class="hero-hint" aria-hidden="true">‹ Arrastra ›</span>
      </figure>
    </div>
  </div>
</template>
