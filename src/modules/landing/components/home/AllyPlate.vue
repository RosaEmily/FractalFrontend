<script lang="ts">
/** Fondo de la ventana según el logo; se calcula una vez por imagen aunque la placa se repita. */
type Tone = { background?: string; class?: string }
const tones = new Map<string, Promise<Tone>>()

/*
 * Si trae fondo propio, ese color; si es claro, ladrillo; si es oscuro, papel.
 * Si no se puede leer (otro dominio sin CORS) queda el tono intermedio, legible con ambos.
 */
function readTone(url: string): Promise<Tone> {
  let tone = tones.get(url)
  if (tone) return tone
  tone = new Promise<Tone>((resolve) => {
    const probe = new Image()
    probe.crossOrigin = 'anonymous'
    probe.onerror = () => resolve({})
    probe.onload = () => {
      try {
        const S = 48
        const canvas = Object.assign(document.createElement('canvas'), { width: S, height: S })
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(probe, 0, 0, S, S)
        const d = ctx.getImageData(0, 0, S, S).data
        const edge: number[][] = [[], [], []]
        let luma = 0
        let ink = 0
        for (let i = 0; i < S * S; i++) {
          const o = i * 4
          const x = i % S
          const y = (i / S) | 0
          if (d[o + 3]! < 128) continue
          luma += 0.299 * d[o]! + 0.587 * d[o + 1]! + 0.114 * d[o + 2]!
          ink++
          if (!x || !y || x === S - 1 || y === S - 1) edge.forEach((list, k) => list.push(d[o + k]!))
        }
        // La mediana del borde: una letra que llegue a la orilla no tiñe el fondo.
        if (edge[0]!.length > S * 4 * 0.85) {
          return resolve({ background: `rgb(${edge.map((l) => l.sort((p, q) => p - q)[l.length >> 1])})` })
        }
        resolve(ink ? { class: luma / ink > 170 ? 'allies-light' : 'allies-dark' } : {})
      } catch {
        resolve({}) // lienzo bloqueado
      }
    }
    probe.src = url
  })
  tones.set(url, tone)
  return tone
}

/** Iniciales para los socios sin logo. */
const monogram = (name: string) =>
  name.split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÁÉÍÓÚÑ0-9]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || name.charAt(0)
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Partner } from '../../models/general.model'

const props = defineProps<{ partner: Partner; eager?: boolean }>()

const failed = ref(false)
const tone = ref<Tone>({})
const logo = computed(() => (failed.value ? '' : props.partner.image_url))

watch(() => props.partner.image_url, async (url) => {
  failed.value = false
  tone.value = {}
  if (url) tone.value = await readTone(url)
}, { immediate: true })
</script>

<template>
  <li :class="{ 'allies-bare': !logo }">
    <div class="allies-win" :class="logo ? tone.class : undefined" :style="logo ? { background: tone.background } : undefined">
      <img v-if="logo" :src="logo" alt="" :loading="eager ? 'eager' : 'lazy'" decoding="async" draggable="false" @error="failed = true">
      <b aria-hidden="true">{{ monogram(partner.name ?? '') }}</b>
    </div>
    <p><span>{{ partner.name }}</span></p>
  </li>
</template>
