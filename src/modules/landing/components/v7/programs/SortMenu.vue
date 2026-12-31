<script setup lang="ts">
import { computed, ref } from 'vue'
import { useEventListener } from '@/shared/composables/useEventListener'
import { CATALOG_SORTS } from '../../../utils/program-catalog'

const props = defineProps<{ value: string }>()
const emit = defineEmits<{ change: [value: string] }>()

const root = ref<HTMLDetailsElement | null>(null)
const current = computed(() => CATALOG_SORTS.find((s) => s.value === props.value) ?? CATALOG_SORTS[0]!)

function close(focus = false) {
  const el = root.value
  if (!el?.open) return
  if (focus && el.contains(document.activeElement)) el.querySelector('summary')?.focus({ preventScroll: true })
  el.open = false
}
function choose(value: string) {
  close(true)
  emit('change', value)
}
useEventListener(document, 'click', (event) => { if (!root.value?.contains(event.target as Node)) close() })
useEventListener(document, 'keydown', (event) => { if (event.key === 'Escape') close(true) })
function leave(event: FocusEvent) {
  if (event.relatedTarget && !root.value?.contains(event.relatedTarget as Node)) close()
}
</script>

<template>
  <details ref="root" class="pg-sort" @focusout="leave">
    <summary class="pg-ctl">Ordenar: <b>{{ current.label }}</b></summary>
    <ul>
      <li v-for="s in CATALOG_SORTS" :key="s.value" :class="{ sep: s.sep }">
        <button type="button" :aria-pressed="s.value === current.value" @click="choose(s.value)">{{ s.label }}</button>
      </li>
    </ul>
  </details>
</template>
