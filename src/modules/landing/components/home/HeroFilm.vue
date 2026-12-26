<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import type { Banner } from '../../models/general.model'

const props = defineProps<{ banner: Banner[]; current: number; progress: number; seconds: number; held: boolean; stopped: boolean }>()
defineEmits<{ go: [index: number]; step: [dir: number]; toggle: [] }>()

const rail = ref<HTMLElement | null>(null)
const moreLeft = ref(false)
const moreRight = ref(false)
const broken = reactive(new Set<string>())

const image = (b: Banner) => b.desktop || b.mobile
const label = (b: Banner) => (b.title ?? '').replace(/\*\*/g, '')
const button = (i: number) => rail.value?.querySelectorAll('button')[i]

function edges() {
  const el = rail.value
  if (!el) return
  moreLeft.value = el.scrollLeft > 4
  moreRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
}

// La miniatura activa queda al centro de la tira.
watch(() => props.current, async () => {
  await nextTick()
  const el = rail.value
  const active = button(props.current)
  if (!el || !active) return
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollTo({ left: active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' })
})

let observer: ResizeObserver | null = null
onMounted(() => {
  observer = new ResizeObserver(edges)
  if (rail.value) observer.observe(rail.value)
})
watch(() => props.banner, () => nextTick(edges))
onBeforeUnmount(() => observer?.disconnect())

defineExpose({ focus: (i: number) => button(i)?.focus() })
</script>

<template>
  <div class="film" :class="{ paused: held }" :style="{ '--p': progress }">
    <div ref="rail" class="steps" :class="{ 'more-l': moreLeft, 'more-r': moreRight }" @scroll.passive="edges">
      <button v-for="(b, i) in banner" :key="b.id" type="button" :aria-label="`Anuncio ${i + 1}`" :aria-pressed="i === current" @click="$emit('go', i)">
        <img v-if="image(b) && !broken.has(b.id)" :src="image(b)" alt="" @error="broken.add(b.id)">
        <span>{{ label(b) }}</span>
        <i :style="{ scale: i === current ? `${progress} 1` : '0 1' }" />
      </button>
    </div>
    <div class="controls">
      <p class="hero-count">{{ current + 1 }} / {{ banner.length }}</p>
      <button type="button" class="arrow" aria-label="Anuncio anterior" @click="$emit('step', -1)">‹</button>
      <button type="button" class="arrow pause" :aria-label="stopped ? 'Reanudar' : 'Pausar'" :aria-pressed="stopped" @click="$emit('toggle')" />
      <button type="button" class="arrow" aria-label="Anuncio siguiente" @click="$emit('step', 1)">›</button>
      <p class="timer" aria-hidden="true">
        <small>{{ held ? 'Carrusel' : 'Siguiente en' }}</small>
        <b>{{ held ? 'En pausa' : `${seconds} s` }}</b>
      </p>
    </div>
  </div>
</template>
