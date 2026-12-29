import type { Ref } from "vue";
import { useLandingScroller } from "../../../composables/useLandingScroller";

/**
 * Lectura de una página informativa: cada bloque llena su guía lateral a medida
 * que se avanza y marca cuál se está leyendo.
 */
export function useInfoReading(sheet: Ref<HTMLElement | null>, bar: Ref<HTMLElement | null>) {
  const scroller = useLandingScroller();
  let stops: (() => void)[] = [];
  let frame = 0;

  const listen = (target: EventTarget, type: string, fn: (event: Event) => void) => {
    target.addEventListener(type, fn, { passive: true });
    stops.push(() => target.removeEventListener(type, fn));
  };

  function read() {
    frame = 0;
    const host = sheet.value;
    if (!host) return;
    const box = scroller.value;
    const rest = box ? box.scrollHeight - box.clientHeight : 0;
    const end = !!box && rest - box.scrollTop < 4;
    const line = window.innerHeight * 0.62;
    if (bar.value) bar.value.style.scale = `${rest > 0 ? Math.min(1, box!.scrollTop / rest) : 0} 1`;
    host.querySelectorAll<HTMLElement>(".nf-band").forEach((band) => {
      const c = band.firstElementChild!.getBoundingClientRect();
      const p = end ? 1 : Math.max(0, Math.min(1, (line - c.top) / (c.height || 1)));
      band.style.setProperty("--p", p.toFixed(3));
      band.classList.toggle("now", p > 0 && p < 1);
    });
    /* Una tabla más ancha que la pantalla se desvanece mientras quede algo a la derecha. */
    host.querySelectorAll<HTMLElement>(".nf-table").forEach((table) => {
      table.classList.toggle("more", table.scrollWidth - table.clientWidth - table.scrollLeft > 2);
    });
  }
  const later = () => {
    frame ||= requestAnimationFrame(read);
  };

  function stop() {
    stops.forEach((off) => off());
    stops = [];
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function start() {
    stop();
    const host = sheet.value;
    if (!host) return;
    if (scroller.value) listen(scroller.value, "scroll", later);
    listen(window, "resize", later);
    host.querySelectorAll(".nf-table").forEach((table) => listen(table, "scroll", later));
    later();
  }

  return { start, stop };
}
