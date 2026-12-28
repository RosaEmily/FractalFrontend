/**
 * Movimiento de las fichas de docentes (maqueta `instructores.js`): entran al
 * asomar, viajan a su sitio al filtrar, viven solo en pantalla (`.seen`), se
 * desplazan con el scroll y se inclinan con el puntero. Solo transform/opacity.
 */
import { nextTick, onBeforeUnmount, onMounted, watch, type Ref, type WatchSource } from 'vue'
import { useEventListener } from '@/shared/composables/useEventListener'

const EASE = 'cubic-bezier(.22,.8,.3,1)'

export function useCardMotion(
  grid: Ref<HTMLElement | null>,
  source: WatchSource<unknown>,
  page: () => number,
) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const places = new Map<string, DOMRect>()
  let shown = page()
  let side = 0
  let batch = 0
  let frame = 0
  let enter: IntersectionObserver | null = null
  let live: IntersectionObserver | null = null

  const cards = () => [...(grid.value?.querySelectorAll<HTMLElement>('article[data-k]') ?? [])]
  const anim = (el: Element, from: Keyframe, duration = 420, delay = 0) =>
    el.animate?.([from, {}], { duration, delay, easing: EASE, fill: 'backwards' })

  const drift = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0
      grid.value?.querySelectorAll<HTMLElement>('article.seen').forEach((card) => {
        const r = card.getBoundingClientRect()
        const y = ((r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight) * 1.6
        card.style.setProperty('--sy', Math.max(-1, Math.min(1, y)).toFixed(3))
      })
    })
  }

  function watchCards() {
    enter?.disconnect()
    live?.disconnect()
    if (reduce) return
    side = Math.sign(page() - shown)
    shown = page()
    batch = 0
    cards().forEach((card) => {
      live?.observe(card)
      const old = places.get(card.dataset.k!)
      if (!old || side) return void enter?.observe(card)
      const r = card.getBoundingClientRect()
      const x = old.left - r.left
      const y = old.top - r.top
      if ((x || y) && Math.min(r.top, old.top) < window.innerHeight && Math.max(r.bottom, old.bottom) > 0) {
        anim(card, { translate: `${x}px ${y}px` }, 520)
      }
    })
  }

  /* Antes de repintar se guarda dónde estaba cada ficha. */
  watch(source, () => {
    places.clear()
    cards().forEach((card) => places.set(card.dataset.k!, card.getBoundingClientRect()))
  }, { flush: 'pre' })
  watch(source, async () => {
    await nextTick()
    watchCards()
  }, { flush: 'post' })

  onMounted(() => {
    if (!reduce) {
      enter = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return
        enter?.unobserve(target)
        const delay = (batch++ % 4) * 80
        anim(target, { opacity: 0.2, translate: side ? `${side * 3}rem 0` : '0 2.5rem', scale: '.96' }, 550, delay)
        target.querySelectorAll('.spec, .mentors-who, .in-foot').forEach((el, i) =>
          anim(el, { opacity: 0, translate: '0 1rem' }, 450, delay + 150 + i * 80))
      }))
      live = new IntersectionObserver((entries) => {
        entries.forEach((e) => e.target.classList.toggle('seen', e.isIntersecting))
        drift()
      }, { threshold: 0.15 })
    }
    watchCards()
  })
  onBeforeUnmount(() => {
    enter?.disconnect()
    live?.disconnect()
    cancelAnimationFrame(frame)
  })

  /* En captura: el scroll vive en el contenedor del layout, no en la ventana. */
  useEventListener(document, 'scroll', drift, { capture: true, passive: true })

  return {
    tilt(event: PointerEvent) {
      if (reduce || event.pointerType !== 'mouse') return
      const card = (event.target as Element).closest<HTMLElement>('article[data-k]')
      if (!card) return
      const r = card.getBoundingClientRect()
      card.style.setProperty('--px', ((event.clientX - r.left) / r.width - 0.5).toFixed(3))
      card.style.setProperty('--py', ((event.clientY - r.top) / r.height - 0.5).toFixed(3))
    },
    rest(event: PointerEvent) {
      const card = (event.target as Element).closest<HTMLElement>('article[data-k]')
      if (!card || card.contains(event.relatedTarget as Node | null)) return
      card.style.removeProperty('--px')
      card.style.removeProperty('--py')
    },
  }
}
