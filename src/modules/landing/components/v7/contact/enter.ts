import type { Directive } from 'vue'

/*
 * Entrada de tarjetas y preguntas al verse. Se anima con WAAPI para no pisar el
 * `translate`/`transition` de sus estados hover; sin animación, se ven igual.
 */
const observers = new WeakMap<Element, IntersectionObserver>()

export const vEnter: Directive<HTMLElement, number | undefined> = {
  mounted(el, { value }) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      io.disconnect()
      el.animate?.([{ opacity: 0.2, translate: '0 2rem', scale: 0.97 }, {}], {
        duration: 500,
        delay: Math.min(value ?? 0, 6) * 90,
        easing: 'cubic-bezier(.22,.8,.3,1)',
        fill: 'backwards',
      })
    })
    io.observe(el)
    observers.set(el, io)
  },
  unmounted(el) {
    observers.get(el)?.disconnect()
  },
}
