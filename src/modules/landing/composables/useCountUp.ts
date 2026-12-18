import { ref } from 'vue'
import { formatKpi } from './format'

export function useCountUp(target: number, format: string, duration = 2000) {
  const currentValue = ref(formatKpi(0, format))
  const hasAnimated = ref(false)

  let running = false

  const start = () => {
    // Evita reiniciar el conteo, o lanzar un segundo bucle mientras corre el primero.
    if (hasAnimated.value || running) return
    running = true
    const startTime = performance.now()

    const animate = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - (1 - progress) * (1 - progress)
      currentValue.value = formatKpi(target * eased, format)

      if (progress < 1) {
        requestAnimationFrame(animate)
      } else {
        currentValue.value = formatKpi(target, format)
        hasAnimated.value = true
        running = false
      }
    }

    requestAnimationFrame(animate)
  }

  return { currentValue, start, hasAnimated }
}
