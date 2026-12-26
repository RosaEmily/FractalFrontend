import { computed, nextTick, onBeforeUnmount, reactive, ref, watch, type Ref } from "vue";

const EASE = "cubic-bezier(.2,.8,.2,1)";
type Box = { left: string; top: string; width: string; height: string };

/**
 * Fila de fichas sin tocar el scroll de la página: flechas, barra, arrastre,
 * teclado y desplazamiento nativo, o todas en rejilla a pedido. La primera vez
 * que entra en pantalla las fichas salen de un mazo; si todo cabe, no hay controles.
 */
export function useProgramDeck(
  section: Ref<HTMLElement | null>,
  deck: Ref<HTMLElement | null>,
  scroller: Ref<HTMLElement | null>,
) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = still ? "auto" : "smooth";

  const open = ref(false); // «Ver los N»: todas en rejilla
  const dragging = ref(false);
  const slots = ref<Box[]>([]); // huecos marcados mientras se reparte el mazo
  const nav = reactive({ fits: true, total: 0, count: "", size: 1, pos: 0, start: true, end: false });
  const grid = computed(() => open.value && !nav.fits);

  const shown = () => [...(deck.value?.querySelectorAll<HTMLElement>(".prog-card:not([hidden])") ?? [])];
  const offset = (list: HTMLElement[], i: number) => (list[i]?.offsetLeft ?? 0) - (list[0]?.offsetLeft ?? 0);
  const nearest = (list: HTMLElement[], x: number) =>
    list.reduce((best, _, i) => (Math.abs(offset(list, i) - x) < Math.abs(offset(list, best) - x) ? i : best), 0);

  /** Primera y cantidad de fichas que se ven completas (por posición, sin contar giros). */
  function view() {
    const el = deck.value!;
    const list = shown();
    const style = getComputedStyle(el);
    const width = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const full = list.flatMap((c, i) => {
      const x = offset(list, i) - el.scrollLeft;
      return x >= -4 && x + c.offsetWidth <= width + 4 ? [i] : [];
    });
    // A medio camino: la que viene.
    const next = list.findIndex((_, i) => offset(list, i) >= el.scrollLeft - 4);
    return { list, first: full[0] ?? Math.max(0, next), n: full.length || 1 };
  }

  function update() {
    const el = deck.value;
    if (!el?.parentElement) return;
    nav.total = shown().length;
    nav.fits = nav.total <= (Number(getComputedStyle(el.parentElement).getPropertyValue("--n")) || 1);
    if (nav.fits || grid.value) return;
    const { list, first, n } = view();
    nav.count = `${first + 1}${n > 1 ? `–${first + n}` : ""} de ${list.length}`;
    nav.size = el.clientWidth / el.scrollWidth;
    nav.pos = el.scrollLeft / el.scrollWidth;
    nav.start = el.scrollLeft < 2;
    nav.end = el.scrollLeft > el.scrollWidth - el.clientWidth - 2;
  }

  // Reparto: la primera no se mueve; las demás esperan bajo ella y van a su sitio.
  let deal: Animation[] = [];
  let dealIo: IntersectionObserver | null = null;
  const settle = () => deal.forEach((a) => a.finish());
  const above = (top: number) => top < (scroller.value?.getBoundingClientRect().top ?? 0);

  function prepareDeal(el: HTMLElement) {
    const cards = shown();
    const lead = cards[0];
    if (still || !lead || cards.length < 2) return;
    const moving = cards.slice(1, view().n + 1);
    slots.value = moving.map((c) => ({
      left: `${c.offsetLeft}px`, top: `${c.offsetTop}px`, width: `${c.offsetWidth}px`, height: `${c.offsetHeight}px`,
    }));
    lead.style.zIndex = String(moving.length + 1);
    deal = moving.map((c, i) => {
      c.style.zIndex = String(moving.length - i);
      const a = c.animate(
        [
          { translate: `${lead.offsetLeft - c.offsetLeft}px ${(i + 1) * 5}px`, rotate: `${(i % 2 ? -1 : 1) * Math.min(7, 3 + i)}deg` },
          { translate: "0 0", rotate: "0deg" },
        ],
        { duration: 520, delay: Math.min(i, 4) * 70, easing: "cubic-bezier(.3,1.2,.4,1)", fill: "backwards" },
      );
      a.pause();
      return a;
    });
    Promise.all(deal.map((a) => a.finished)).then(() => {
      slots.value = [];
      [lead, ...moving].forEach((c) => (c.style.zIndex = ""));
      deal = [];
    }, () => {});
    dealIo = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      dealIo?.disconnect();
      if (above(e.boundingClientRect.top)) return settle(); // se llega desde abajo: ya están puestas
      deal.forEach((a) => a.play());
    }, { rootMargin: "0px 0px -12% 0px" });
    dealIo.observe(el);
  }

  function go(i: number) {
    settle();
    const list = shown();
    deck.value?.scrollTo({ left: offset(list, Math.max(0, Math.min(list.length - 1, i))), behavior });
  }
  function step(direction: 1 | -1) {
    const v = view();
    go(v.first + direction * v.n);
  }

  let frame = 0;
  function onScroll() {
    frame ||= requestAnimationFrame(() => { frame = 0; update(); });
  }

  let snapTimer = 0;
  /** El imán vuelve cuando ya llegó a la ficha. */
  function restoreSnap() {
    clearTimeout(snapTimer);
    snapTimer = window.setTimeout(() => (dragging.value = false), 600);
  }

  // La barra también se jala (ratón o dedo), como una barra de desplazamiento.
  let grab: number | null = null;
  function slide(event: PointerEvent) {
    const el = deck.value;
    if (!el || grab === null) return;
    const r = (event.currentTarget as HTMLElement).getBoundingClientRect();
    el.scrollLeft = ((event.clientX - r.left) / r.width - grab) * el.scrollWidth;
  }
  const bar = {
    down(event: PointerEvent) {
      const el = deck.value;
      if (event.button || !el) return;
      event.preventDefault();
      settle();
      clearTimeout(snapTimer);
      dragging.value = true;
      el.classList.add("prog-drag"); // ya, sin esperar al render: el imán impediría mover
      const target = event.currentTarget as HTMLElement;
      target.setPointerCapture(event.pointerId);
      const r = target.getBoundingClientRect();
      const at = (event.clientX - r.left) / r.width - el.scrollLeft / el.scrollWidth;
      const size = el.clientWidth / el.scrollWidth;
      grab = at >= 0 && at <= size ? at : size / 2;
      slide(event);
    },
    move: slide,
    up() {
      const el = deck.value;
      if (grab === null || !el) return;
      grab = null;
      if (el.scrollLeft < el.scrollWidth - el.clientWidth - 2) go(nearest(shown(), el.scrollLeft));
      restoreSnap();
    },
  };

  // Arrastre con el ratón (con el dedo ya desliza solo): al soltar queda en una ficha y no dispara el clic.
  let drag: { x: number; from: number; first: number; d: number } | null = null;
  let dragged = false;
  function onPointerDown(event: PointerEvent) {
    const el = deck.value;
    if (el && event.pointerType === "mouse" && !event.button && !open.value && !nav.fits) {
      drag = { x: event.clientX, from: el.scrollLeft, first: view().first, d: 0 };
    }
  }
  function onPointerMove(event: PointerEvent) {
    const el = deck.value;
    if (!drag || !el) return;
    const d = event.clientX - drag.x;
    if (!drag.d && Math.abs(d) < 6) return;
    if (!drag.d) {
      settle();
      clearTimeout(snapTimer);
      dragging.value = true;
      el.classList.add("prog-drag");
      getSelection()?.removeAllRanges();
    }
    drag.d = d;
    el.scrollLeft = drag.from - d;
  }
  function onPointerUp() {
    const g = drag;
    drag = null;
    if (!g?.d || !deck.value) return;
    dragged = true;
    setTimeout(() => (dragged = false));
    const near = nearest(shown(), deck.value.scrollLeft);
    go(near === g.first && Math.abs(g.d) > 40 ? near - Math.sign(g.d) : near);
    restoreSnap();
  }
  function onClickCapture(event: MouseEvent) {
    if (!dragged) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onKeydown(event: KeyboardEvent) {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (event.altKey || event.ctrlKey || event.metaKey || !keys.includes(event.key) || nav.fits || open.value) return;
    event.preventDefault();
    const { list, first } = view();
    go([first - 1, first + 1, 0, list.length - 1][keys.indexOf(event.key)] ?? 0);
  }

  const backToTop = () => {
    const el = section.value;
    if (el && above(el.getBoundingClientRect().top)) el.scrollIntoView({ behavior: "instant" });
  };

  async function toggleOpen() {
    if (!deck.value) return;
    const seen = view().n;
    settle();
    open.value = !open.value;
    deck.value.scrollLeft = 0;
    await nextTick();
    update();
    if (!open.value) backToTop();
    else if (!still) {
      shown().slice(seen).forEach((c, i) => c.animate(
        [{ opacity: 0, translate: "0 1.5rem" }, { opacity: 1, translate: "0 0" }],
        { duration: 350, delay: Math.min(i, 6) * 45, easing: EASE, fill: "backwards" },
      ));
    }
  }

  /** Al filtrar se vuelve al inicio y las fichas entran desde la derecha. */
  async function refilter() {
    settle();
    await nextTick();
    deck.value?.scrollTo({ left: 0, behavior: "instant" });
    update();
    await nextTick();
    backToTop();
    if (still) return;
    shown().forEach((c, i) => c.animate(
      [{ opacity: 0, translate: "2rem 0" }, { opacity: 1, translate: "0 0" }],
      { duration: 450, delay: Math.min(i, 4) * 50, easing: EASE, fill: "backwards" },
    ));
  }

  let ro: ResizeObserver | null = null;
  let width = window.innerWidth;
  function onResize() {
    if (width === window.innerWidth) return;
    width = window.innerWidth;
    settle();
    update();
  }
  function stop() {
    ro?.disconnect();
    dealIo?.disconnect();
    deal.forEach((a) => a.cancel());
    deal = [];
    slots.value = [];
    cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(snapTimer);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
  }

  // Las fichas llegan con la respuesta del API: se arranca cuando existe la fila.
  watch(deck, (el) => {
    stop();
    if (!el) return;
    update();
    prepareDeal(el);
    ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  }, { flush: "post" });
  onBeforeUnmount(stop);

  return {
    nav, grid, dragging, slots, bar,
    update, step, toggleOpen, refilter, onScroll, onPointerDown, onClickCapture, onKeydown,
  };
}
