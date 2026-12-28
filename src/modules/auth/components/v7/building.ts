/**
 * Edificio en isométrica del acceso (port de `modelo.js` de la maqueta): se
 * levanta al entrar y responde al formulario mirando el DOM de la tarjeta.
 */
type Point = [number, number, number];

const NS = "http://www.w3.org/2000/svg";
const U = 40;
const H = 1.6;
const T = 0.22;
/** x, y, ancho, fondo y vuelo de la terraza de cada planta. */
const SIZE: [number, number, number, number, number?][] = [
  [0, 0, 8, 6],
  [0, 0, 8, 6],
  [0, 0, 8, 6, 10],
  [1, 1, 6, 4],
];
const FIELD_LEVEL: Record<string, number> = { email: 0, password: 1, password_confirmation: 1, captcha: 2 };

export interface BuildingElements {
  svg: SVGSVGElement;
  card: HTMLElement;
  view: HTMLElement;
}

export const createBuilding = ({ svg, card, view }: BuildingElements) => {
  const still = window.matchMedia("(prefers-reduced-motion:reduce)");
  const wide = window.matchMedia("(min-width:1024px)");

  const el = (tag: string, cls: string, parent: Element) => {
    const node = document.createElementNS(NS, tag) as SVGElement;
    if (cls) node.setAttribute("class", cls);
    parent.append(node);
    return node;
  };
  const polys: { node: SVGElement; points: Point[]; level: number }[] = [];
  const lines: { node: SVGElement; points: Point[]; level: number }[] = [];
  const poly = (parent: Element, cls: string, points: Point[], level: number) =>
    polys.push({ node: el("polygon", cls, parent), points, level });
  const line = (parent: Element, cls: string, a: Point, b: Point, level: number) => {
    const node = el("path", cls, parent);
    node.setAttribute("pathLength", "1");
    lines.push({ node, points: [a, b], level });
  };

  // Terreno: ejes con su burbuja, como en un plano.
  const ground = el("g", "lm-ground", svg);
  const marks: { text: string; point: Point }[] = [];
  ([[0, "A"], [4, "B"], [8, "C"]] as const).forEach(([x, text]) => {
    line(ground, "axis", [x, -0.8, 0], [x, 8, 0], -1);
    marks.push({ text, point: [x, 8.5, 0] });
  });
  ([[0, "3"], [3, "2"], [6, "1"]] as const).forEach(([y, text]) => {
    line(ground, "axis", [-0.8, y, 0], [10.6, y, 0], -1);
    marks.push({ text, point: [11.1, y, 0] });
  });
  const bubbles = marks.map((mark) => {
    const group = el("g", "bubble", ground);
    el("circle", "", group).setAttribute("r", "13");
    el("text", "", group).textContent = mark.text;
    return { group, point: mark.point };
  });

  const levels = SIZE.map(([x, y, w, d, over], k) => {
    const group = el("g", "lv", svg);
    const x1 = x + w;
    const y1 = y + d;
    const s = over || x1;
    poly(group, "side r", [[s, y, 0], [s, y1, 0], [s, y1, T], [s, y, T]], k);
    poly(group, "side l", [[x, y1, 0], [s, y1, 0], [s, y1, T], [x, y1, T]], k);
    poly(group, "top", [[x, y, T], [s, y, T], [s, y1, T], [x, y1, T]], k);
    [x, x + w / 2, x1].forEach((cx) => [y, y + d / 2, y1].forEach((cy) => line(group, "col", [cx, cy, T], [cx, cy, H], k)));
    poly(group, "wall r", [[x1, y, T], [x1, y1, T], [x1, y1, H], [x1, y, H]], k);
    poly(group, "wall l", [[x, y1, T], [x1, y1, T], [x1, y1, H], [x, y1, H]], k);
    const right = Math.round(d / 2);
    const left = Math.round(w / 2);
    for (let i = 0; i < right; i++) {
      const a = y + (i * d) / right + 0.35;
      const b = y + ((i + 1) * d) / right - 0.35;
      poly(group, "win", [[x1, a, 0.55], [x1, b, 0.55], [x1, b, H - 0.25], [x1, a, H - 0.25]], k);
    }
    for (let i = 0; i < left; i++) {
      const a = x + (i * w) / left + 0.35;
      const b = x + ((i + 1) * w) / left - 0.35;
      poly(group, "win", [[a, y1, 0.55], [b, y1, 0.55], [b, y1, H - 0.25], [a, y1, H - 0.25]], k);
    }
    poly(group, "roof", [[x, y, H], [x1, y, H], [x1, y1, H], [x, y1, H]], k);
    if (over) {
      [y, y + d / 2, y1].forEach((cy) => line(group, "rail", [s, cy, T], [s, cy, T + 0.6], k));
      line(group, "rail", [s, y, T + 0.6], [s, y1, T + 0.6], k);
      line(group, "rail", [x1, y1, T + 0.6], [s, y1, T + 0.6], k);
    }
    if (k === 0) {
      for (let i = 0; i < 3; i++) {
        const step = y1 + i * 0.35;
        poly(group, "side l", [[2, step, 0], [4, step, 0], [4, step + 0.35, 0], [2, step + 0.35, 0]], k);
      }
    }
    return { group, corner: [x1, y, H / 2] as Point };
  });

  const scan = el("polygon", "scan", svg);
  const tags = levels.map(() => {
    const group = el("g", "tag", svg);
    const path = el("path", "", group);
    const dot = el("circle", "", group);
    const text = el("text", "", group);
    dot.setAttribute("r", "4");
    return { group, path, dot, text };
  });

  let door = "";
  let gap = 0;
  let angle = 0;
  let aim: number | null = null;
  let start = performance.now();
  let focus: number | null = null;
  let flags = { busy: false, done: false, err: false };
  let doneAt = 0;
  let box = "";
  let frame = 0;

  const project = ([x, y, z]: Point, k: number, drop?: number[]): [number, number] => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const dx = x - 4;
    const dy = y - 3;
    const a = 4 + dx * c - dy * s;
    const b = 3 + dx * s + dy * c;
    const h = k < 0 ? 0 : z + k * (H + gap) + (drop?.[k] ?? 0);
    return [(a - b) * 0.866 * U, (a + b) * 0.5 * U - h * U];
  };
  const xy = (p: [number, number]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const ease = (p: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);

  const draw = (now: number) => {
    const t = still.matches ? 99 : (now - start) / 1000;
    const target = door === "admin" && !flags.done ? 1.1 : 0;
    gap = still.matches ? target : gap + (target - gap) * 0.07;
    const sway = still.matches ? 0 : (aim ?? Math.sin(t / 5) * 0.06);
    angle += (sway - angle) * 0.05;
    const p = levels.map((_, k) => ease((t - 0.6 - k * 0.32) / 0.7));
    const drop = p.map((v) => (1 - v) * 3);
    polys.forEach((o) => o.node.setAttribute("points", o.points.map((q) => xy(project(q, o.level, drop))).join(" ")));
    lines.forEach((o) => o.node.setAttribute("d", "M" + o.points.map((q) => xy(project(q, o.level, drop))).join("L")));
    bubbles.forEach((b) => b.group.setAttribute("transform", `translate(${xy(project(b.point, -1))})`));
    const auto = t > 3 && !still.matches ? Math.floor((t - 3) / 2.4) % 4 : null;
    const on = focus ?? auto;
    const lit = doneAt ? Math.floor((now - doneAt) / 150) : -1;
    levels.forEach((l, k) => {
      l.group.style.opacity = String(p[k]);
      l.group.classList.toggle("on", k === on || k <= lit);
      l.group.classList.toggle("err", flags.err && k === (focus ?? 0));
    });
    // Plano de corte: sube cada tanto y sin parar mientras se envía.
    const every = flags.busy ? 1.3 : 9;
    const phase = ((t - 4) % every) / 1.3;
    const cut = !still.matches && !flags.done && t > 4 && phase < 1;
    scan.style.display = cut ? "" : "none";
    if (cut) {
      const z = phase * (4 * H + 3 * gap);
      const corners: [number, number][] = [[-0.6, -0.6], [10.6, -0.6], [10.6, 6.6], [-0.6, 6.6]];
      scan.setAttribute(
        "points",
        corners
          .map(([x, y]) => {
            const c = project([x, y, 0], -1);
            return xy([c[0], c[1] - z * U]);
          })
          .join(" "),
      );
    }
    // Encuadre: el panel va despiezado y necesita más alto.
    const top = -270 - gap * 130;
    const view4: [number, number, number, number] = wide.matches
      ? [-320, top, 950, 385 - top]
      : [-250, top, 640, 370 - top];
    if (box !== view4.join(" ")) svg.setAttribute("viewBox", (box = view4.join(" ")));
    const scale = Math.min(svg.clientWidth / view4[2], svg.clientHeight / view4[3]) || 1;
    svg.style.setProperty("--fs", `${(15 / scale).toFixed(1)}px`);
    tags.forEach((o, k) => {
      const c = project(levels[k]!.corner, k, drop);
      const y = c[1].toFixed(1);
      o.path.setAttribute("d", `M${xy(c)}L390,${y}`);
      o.dot.setAttribute("cx", String(c[0]));
      o.dot.setAttribute("cy", y);
      o.text.setAttribute("x", "402");
      o.text.setAttribute("y", y);
      o.group.style.opacity = String(ease((t - 2.4 - k * 0.15) / 0.4));
      o.group.classList.toggle("on", k === on || k <= lit);
    });
  };
  const loop = (now: number) => {
    draw(now);
    if (!still.matches) frame = requestAnimationFrame(loop);
  };
  const redraw = () => {
    if (still.matches && door) draw(performance.now());
  };

  const read = () => {
    const done = card.classList.contains("ok");
    if (done && !flags.done) doneAt = performance.now();
    if (!done) doneAt = 0;
    flags = {
      busy: !!view.querySelector("#send.busy"),
      done,
      err: !!view.querySelector(".p-invalid,.p-message-error"),
    };
    svg.classList.toggle("xray", !!view.querySelector(".acc-eyebtn[aria-pressed=true]"));
    redraw();
  };
  const observer = new MutationObserver(read);
  observer.observe(card, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "aria-pressed"] });

  const onFocusIn = (event: FocusEvent) => {
    const target = event.target as HTMLInputElement;
    focus = FIELD_LEVEL[target.name] ?? (target.id === "send" ? 3 : target.closest(".acc-otp") ? 2 : null);
    redraw();
  };
  const onFocusOut = () => {
    focus = null;
    redraw();
  };
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && wide.matches) aim = (event.clientX / window.innerWidth - 0.5) * 0.24;
  };
  const onLeave = () => (aim = null);
  view.addEventListener("focusin", onFocusIn);
  view.addEventListener("focusout", onFocusOut);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  window.addEventListener("resize", redraw);

  return {
    show(next: "classroom" | "admin", names: string[]) {
      tags.forEach((o, k) => (o.text.textContent = names[k] ?? ""));
      if (door === next) return redraw();
      const first = !door;
      door = next;
      if (first) {
        gap = door === "admin" ? 1.1 : 0;
        start = performance.now();
        frame = requestAnimationFrame(loop);
      }
      redraw();
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      view.removeEventListener("focusin", onFocusIn);
      view.removeEventListener("focusout", onFocusOut);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", redraw);
    },
  };
};
