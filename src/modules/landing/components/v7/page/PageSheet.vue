<script setup lang="ts">
/**
 * Panel lateral: fijo en escritorio y hoja inferior (diálogo) hasta 900 px,
 * donde `open` lo muestra. Lo abre un botón `.pg-ctl.pg-open` de la página.
 */
import { nextTick, ref, watch } from 'vue'
import { useEscapeKey } from '@/shared/composables/useEscapeKey'
import { useEventListener } from '@/shared/composables/useEventListener'
import { useMediaQuery } from '@/shared/composables/useMediaQuery'
import './page.css'

const props = defineProps<{ open: boolean; title: string; clearable?: boolean; doneLabel?: string }>()
const emit = defineEmits<{ 'update:open': [open: boolean]; clear: [] }>()

const mobile = useMediaQuery('(max-width: 900px)')
const panel = ref<HTMLElement | null>(null)
let opener: HTMLElement | null = null
const close = () => emit('update:open', false)

useEscapeKey(() => { if (props.open) close() })
watch(mobile, (is) => { if (!is && props.open) close() })
watch(
  () => props.open,
  async (open) => {
    if (open) {
      opener = document.activeElement as HTMLElement | null
      await nextTick()
      panel.value?.querySelector<HTMLElement>('footer button')?.focus({ preventScroll: true })
    } else {
      opener?.focus({ preventScroll: true })
      opener = null
    }
  },
)

/* Con la hoja abierta, el tabulador no sale de ella. */
useEventListener(document, 'keydown', (event) => {
  if (!props.open || !mobile.value || event.key !== 'Tab' || !panel.value) return
  const items = [...panel.value.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, summary')]
    .filter((el) => el.getClientRects().length && !(el as HTMLButtonElement).disabled)
  const first = items[0]
  const last = items[items.length - 1]
  if (!first || !last) return
  const inside = panel.value.contains(document.activeElement)
  if (event.shiftKey && (!inside || document.activeElement === first)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
    event.preventDefault()
    first.focus()
  }
})
</script>

<template>
  <div v-if="open && mobile" class="pg-backdrop" aria-hidden="true" @click="close" @wheel.prevent @touchmove.prevent />
  <aside
    ref="panel" class="pg-side" :class="{ open }" :aria-label="title"
    :role="mobile ? 'dialog' : undefined" :aria-modal="mobile && open ? true : undefined"
  >
    <header>
      <slot name="icon">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 8h10M18 8h2M4 16h2M10 16h10" /><circle cx="16" cy="8" r="2" /><circle cx="8" cy="16" r="2" />
        </svg>
      </slot>
      <b>{{ title }}</b>
      <button v-if="clearable" type="button" @click="emit('clear')">Limpiar</button>
    </header>
    <div class="pg-sheet-body">
      <slot />
    </div>
    <footer>
      <slot name="footer" :close="close">
        <button type="button" class="btn solid" @click="close">{{ doneLabel ?? 'Ver resultados' }}</button>
      </slot>
    </footer>
  </aside>
</template>
