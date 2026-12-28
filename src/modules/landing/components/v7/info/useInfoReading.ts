import type { Ref } from "vue";
import { useLandingScroller } from "../../../composables/useLandingScroller";

/**
 * Lectura de una página informativa: cada bloque entra al verse, llena su guía
 * lateral y marca cuál se está leyendo; las fichas se inclinan hacia el ratón.
 */
export function useInfoReading(sheet: Ref<HTMLElement | null>, bar: Ref<HTMLElement | null>) {
  const scroller = useLandingScroller();
  let io: IntersectionObserver | null = null;
  let stops: (() => void)[] = [];
  let frame = 0;
  let card: HTMLElement | null = null;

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

  const rest = () => {
    card?.style.removeProperty("--rx");
    card?.style.removeProperty("--ry");
    card = null;
  };
  function tilt(event: Event) {
    const e = event as PointerEvent;
    if (e.pointerType !== "mouse") return;
    const li = (e.target as HTMLElement).closest<HTMLElement>(".nf-col>ul>li");
    if (li !== card) rest();
    if (!li) return;
    card = li;
    const r = li.getBoundingClientRect();
    li.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 7}deg`);
    li.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 7}deg`);
  }

  function reveal(host: HTMLElement) {
    io = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ isIntersecting, boundingClientRect, target }) => {
          if (!isIntersecting && boundingClientRect.top >= 0) return;
          target.classList.add("in");
          io?.unobserve(target);
        }),
      { rootMargin: "0px 0px -6% 0px" },
    );
    host.querySelectorAll<HTMLElement>(".nf-col>:not(ul,ol),.nf-col>:is(ul,ol)>li").forEach((el) => {
      const index = el.tagName === "LI" ? [...el.parentElement!.children].indexOf(el) : 0;
      el.style.setProperty("--w", `${Math.min(index, 5) * 0.09}s`);
      el.classList.add("nf-r");
      io!.observe(el);
    });
  }

  function stop() {
    io?.disconnect();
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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    listen(host, "pointermove", tilt);
    listen(host, "pointerleave", rest);
    if ("IntersectionObserver" in window) reveal(host);
  }

  return { start, stop };
}
