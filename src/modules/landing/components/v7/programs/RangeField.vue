<script setup lang="ts">
/** Deslizador de dos puntas; emite al soltar, los montos siguen al pulgar. */
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  label: string
  min: number
  max: number
  value?: [number, number]
  format: (value: number) => string
  step?: number
}>()
const emit = defineEmits<{ change: [range: [number, number]] }>()

const current = (): [number, number] => props.value ?? [props.min, props.max]
const draft = ref(current())
watch(() => [props.value?.[0], props.value?.[1], props.min, props.max], () => { draft.value = current() })

const sorted = computed(() => [...draft.value].sort((a, b) => a - b) as [number, number])
const percent = (v: number) => `${((v - props.min) / (props.max - props.min)) * 100}%`

function move(index: 0 | 1, event: Event) {
  draft.value[index] = Number((event.target as HTMLInputElement).value)
}
</script>

<template>
  <div class="pg-range" :style="{ '--a': percent(sorted[0]), '--z': percent(sorted[1]) }">
    <input
      v-for="(end, i) in ['desde', 'hasta']" :key="end"
      type="range" :min="min" :max="max" :step="step ?? 1" :value="draft[i]"
      :aria-label="`${label} ${end}`" :aria-valuetext="format(draft[i]!)"
      @input="move(i as 0 | 1, $event)" @change="emit('change', sorted)"
    >
  </div>
  <div class="pg-ends">
    <p><small>Desde</small>{{ format(sorted[0]) }}</p>
    <p><small>Hasta</small>{{ format(sorted[1]) }}</p>
  </div>
</template>
