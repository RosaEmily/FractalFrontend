<script setup lang="ts">
import { computed } from 'vue'
import { useSiteContact } from '../../composables/useSiteContact'

const { footer } = useSiteContact()

const legalName = computed(() => footer.value?.legalName ?? 'FRACTAL STUDIO S.A.C.')
const ruc = computed(() => footer.value?.ruc ?? null)
const legalAddress = computed(() => footer.value?.legalAddress ?? null)

const STEPS = [
  { n: '01', title: 'Completa la hoja', text: 'Cuéntanos qué pasó y qué solución esperas.' },
  { n: '02', title: 'Recibe tu constancia', text: 'Te enviamos un código y una copia a tu correo.' },
  { n: '03', title: 'Te respondemos', text: 'Dentro de 15 días hábiles, por el mismo correo.' },
]
</script>

<template>
  <!-- Izquierda: contexto y datos del proveedor -->
  <div>
    <p class="font-mono text-[0.6875rem] tracking-widest uppercase text-secondary-400 mb-3">LIBRO DE RECLAMACIONES · PERÚ</p>
    <h1 class="font-display font-bold text-[clamp(44px,5.5vw,68px)] leading-[0.98] tracking-tight text-secondary-900 text-balance">
      Tu opinión<br><span class="text-primary-500">nos importa</span>.
    </h1>
    <p class="font-body text-[1.0625rem] text-secondary-500 leading-relaxed mt-3 mb-8 max-w-lg text-pretty">
      Si algo no salió como esperabas, regístralo aquí. Cada hoja recibe un código y una respuesta por escrito.
    </p>

    <ol class="flex flex-col gap-3 mb-8">
      <li v-for="s in STEPS" :key="s.n" class="flex gap-4 bg-surface-paper border border-line rounded-lg p-4">
        <span class="font-mono text-[0.75rem] font-semibold text-primary-500 pt-0.5">{{ s.n }}</span>
        <div>
          <p class="font-display font-bold text-[1rem] text-secondary-900 leading-tight">{{ s.title }}</p>
          <p class="font-body text-[0.8125rem] text-secondary-500 mt-0.5">{{ s.text }}</p>
        </div>
      </li>
    </ol>

    <div class="bg-surface-cream border border-line rounded-lg p-5">
      <p class="font-mono text-[0.594rem] tracking-widest uppercase text-secondary-400 mb-2.5">PROVEEDOR</p>
      <p class="font-display font-bold text-[1rem] text-secondary-900">{{ legalName }}</p>
      <p v-if="ruc" class="font-body text-[0.8125rem] text-secondary-500 mt-1">RUC {{ ruc }}</p>
      <p v-if="legalAddress" class="font-body text-[0.8125rem] text-secondary-500">{{ legalAddress }}</p>
    </div>
  </div>
</template>
