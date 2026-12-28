<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { pageNumbers } from './page-numbers'
import './page.css'

const props = defineProps<{ page: number; totalPages: number }>()
const emit = defineEmits<{ change: [page: number] }>()

const numbers = computed(() => pageNumbers(props.page, props.totalPages))
const nav = ref<HTMLElement | null>(null)

/** Si el botón pulsado queda deshabilitado, el foco no debe perderse. */
watch(
  () => props.page,
  async () => {
    const active = document.activeElement
    if (!nav.value?.contains(active)) return
    await nextTick()
    if ((active as HTMLButtonElement).disabled || !active?.isConnected) {
      nav.value?.querySelector<HTMLButtonElement>('button:not(:disabled):not(.num)')?.focus({ preventScroll: true })
    }
  },
)
</script>

<template>
  <nav v-if="totalPages > 1" ref="nav" class="pg-pages" aria-label="Páginas">
    <div class="pg-nav">
      <button type="button" class="prev" aria-label="Página anterior" :disabled="page <= 1" @click="emit('change', page - 1)">
        ← <span>Anterior</span>
      </button>
      <template v-for="(n, i) in numbers" :key="n ?? `gap-${i}`">
        <em v-if="n === null">…</em>
        <button v-else type="button" class="num" :aria-current="n === page ? 'page' : undefined" @click="emit('change', n)">{{ n }}</button>
      </template>
      <b>Página {{ page }} de {{ totalPages }}</b>
      <button type="button" class="next" aria-label="Página siguiente" :disabled="page >= totalPages" @click="emit('change', page + 1)">
        <span>Siguiente</span> →
      </button>
    </div>
  </nav>
</template>
