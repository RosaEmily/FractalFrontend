/** El puntero inclina las piezas `[data-live]`: `--px` y `--py` van de -.5 a .5. */
import { useEventListener } from '@/shared/composables/useEventListener'

export function useLiveTilt() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let lit: HTMLElement | null = null

  const rest = () => {
    lit?.style.removeProperty('--px')
    lit?.style.removeProperty('--py')
    lit = null
  }
  function aim(event: PointerEvent) {
    if (reduce) return
    const el = (event.target as Element).closest?.<HTMLElement>('[data-live]') ?? null
    if (el !== lit) rest()
    if (!el) return
    lit = el
    const r = el.getBoundingClientRect()
    el.style.setProperty('--px', ((event.clientX - r.left) / r.width - 0.5).toFixed(3))
    el.style.setProperty('--py', ((event.clientY - r.top) / r.height - 0.5).toFixed(3))
  }
  const release = (event: PointerEvent) => { if (event.pointerType !== 'mouse') rest() }

  useEventListener(document, 'pointermove', aim, { passive: true })
  useEventListener(document, 'pointerdown', aim, { passive: true })
  useEventListener(document, 'pointerup', release)
  useEventListener(document, 'pointercancel', release)
  useEventListener(() => document.documentElement, 'pointerleave', rest)
}
