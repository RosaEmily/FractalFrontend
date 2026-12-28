import { onBeforeUnmount, watch, type Ref } from "vue";

/** El puntero inclina las piezas `[data-live]` (`--px` y `--py` van de -.5 a .5). */
export function useTilt(root: Ref<HTMLElement | null>) {
  let lit: HTMLElement | null = null;
  let host: HTMLElement | null = null;

  const rest = () => {
    lit?.style.removeProperty("--px");
    lit?.style.removeProperty("--py");
    lit = null;
  };
  const aim = (event: PointerEvent) => {
    const el = (event.target as Element).closest<HTMLElement>("[data-live]");
    if (el !== lit) rest();
    if (!el) return;
    lit = el;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", ((event.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty("--py", ((event.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const lift = (event: PointerEvent) => { if (event.pointerType !== "mouse") rest(); };
  const events: [string, EventListener][] = [
    ["pointermove", aim as EventListener],
    ["pointerdown", aim as EventListener],
    ["pointerup", lift as EventListener],
    ["pointercancel", lift as EventListener],
    ["pointerleave", rest],
  ];
  const unbind = () => events.forEach(([name, fn]) => host?.removeEventListener(name, fn));

  watch(root, (el) => {
    unbind();
    host = el;
    if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    events.forEach(([name, fn]) => el.addEventListener(name, fn, { passive: true }));
  });
  onBeforeUnmount(unbind);
}
