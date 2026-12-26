import { onBeforeUnmount, onMounted, type Ref } from "vue";

/**
 * Entrada al hacer scroll: cada `.rv` recibe `.in` al verse y, si contiene un
 * `[data-count]`, ese número sube desde cero. Observa también lo que llega
 * después (respuestas de la API). Con «reducir movimiento» no hace nada.
 */
export function useReveal(root: Ref<HTMLElement | null>) {
  let io: IntersectionObserver | null = null;
  let mo: MutationObserver | null = null;
  const seen = new WeakSet<Element>();

  function count(el: HTMLElement) {
    const target = Number(el.dataset.count);
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 1400);
      el.textContent = String(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  onMounted(() => {
    const host = root.value;
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    host.classList.add("js");
    io = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return;
          io?.unobserve(target);
          target.classList.add("in");
          const number = target.querySelector<HTMLElement>("[data-count]");
          if (number) count(number);
        }),
      { threshold: 0.15 },
    );
    const scan = () =>
      host.querySelectorAll(".rv").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io?.observe(el);
      });
    mo = new MutationObserver(scan);
    mo.observe(host, { childList: true, subtree: true });
    scan();
  });

  onBeforeUnmount(() => {
    io?.disconnect();
    mo?.disconnect();
  });
}
