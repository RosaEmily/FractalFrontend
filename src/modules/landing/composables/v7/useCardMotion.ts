/**
 * Movimiento de las fichas de docentes (maqueta `instructores.js`): al filtrar o
 * paginar, las nuevas entran al asomar y las que ya estaban viajan a su sitio.
 * La primera carga no anima. Solo transform/opacity.
 */
import { nextTick, onBeforeUnmount, onMounted, watch, type Ref, type WatchSource } from 'vue'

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
  let enter: IntersectionObserver | null = null

  const cards = () => [...(grid.value?.querySelectorAll<HTMLElement>('article[data-k]') ?? [])]
  const anim = (el: Element, from: Keyframe, duration = 420, delay = 0) =>
    el.animate?.([from, {}], { duration, delay, easing: EASE, fill: 'backwards' })

  function watchCards() {
    enter?.disconnect()
    if (reduce) return
    side = Math.sign(page() - shown)
    shown = page()
    batch = 0
    cards().forEach((card) => {
      const old = places.get(card.dataset.k!)
      if (!old || side) {
        if (places.size) enter?.observe(card)
        return
      }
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
    }
    watchCards()
  })
  onBeforeUnmount(() => enter?.disconnect())
}
