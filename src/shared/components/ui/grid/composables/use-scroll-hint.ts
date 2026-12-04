import { onBeforeUnmount, type Ref } from "vue";

// Pista de scroll horizontal: marca el contenedor mientras queda contenido
// oculto a cada lado (la sombra la pinta `.fractal-basic-table` en style.css).
export function useScrollHint(tableRef: Ref<{ $el: HTMLElement } | null>) {
  let scroller: HTMLElement | null = null;
  let resizeObs: ResizeObserver | null = null;

  const updateScrollHint = () => {
    const root = tableRef.value?.$el;
    if (!root || !scroller) return;
    const max = scroller.scrollWidth - scroller.clientWidth;
    root.toggleAttribute("data-more-left", scroller.scrollLeft > 1);
    root.toggleAttribute("data-more-right", max - scroller.scrollLeft > 1);
  };

  const setupScrollHint = () => {
    scroller =
      tableRef.value?.$el.querySelector<HTMLElement>(
        ".p-datatable-table-container",
      ) ?? null;
    if (scroller) {
      scroller.addEventListener("scroll", updateScrollHint, { passive: true });
      resizeObs = new ResizeObserver(updateScrollHint);
      resizeObs.observe(scroller);
      const table = scroller.querySelector("table");
      if (table) resizeObs.observe(table);
    }
  };

  onBeforeUnmount(() => {
    scroller?.removeEventListener("scroll", updateScrollHint);
    resizeObs?.disconnect();
  });

  return { setupScrollHint, updateScrollHint };
}
