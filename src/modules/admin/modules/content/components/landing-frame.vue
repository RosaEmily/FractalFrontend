<script setup lang="ts">
/**
 * Marco de vista previa: pinta un bloque REAL de la landing a su ancho de
 * escritorio y lo escala para que quepa en el formulario. Así no se mantiene
 * una copia del diseño en el panel (que se desactualiza): lo que se ve es el
 * mismo componente que se publica, con los datos del borrador.
 *
 * Es solo para mirar: sin clics, sin foco ni lectores de pantalla (`inert`).
 * El contenido responde al ancho de la ventana (media queries), no al del marco.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = withDefaults(
  defineProps<{
    width?: number;
    /** Resalta las zonas marcadas con `data-zone` y avisa cuál se pulsa. */
    editable?: boolean;
    active?: string | null;
  }>(),
  { width: 1280, editable: false, active: null },
);
const emit = defineEmits<{ (e: "zone", id: string): void }>();

const outer = ref<HTMLElement | null>(null);
const inner = ref<HTMLElement | null>(null);
const scale = ref(1);
/** Ancho real del marco: si sobra espacio, el contenido lo ocupa entero (sin franja vacía). */
const frameWidth = ref(props.width);
const innerHeight = ref(0);
let observer: ResizeObserver | null = null;

const measure = () => {
  if (!outer.value || !inner.value) return;
  const available = outer.value.clientWidth;
  scale.value = Math.min(1, available / props.width);
  frameWidth.value = scale.value < 1 ? props.width : available;
  innerHeight.value = inner.value.offsetHeight;
  nextTick(updateBoxes);
};

type Box = { id: string; left: number; top: number; width: number; height: number };
const hovered = ref<Box | null>(null);
const activeBox = ref<Box | null>(null);

/** Caja que une todos los elementos de una zona, relativa al marco. */
const zoneBoxes = (): Box[] => {
  if (!outer.value || !inner.value) return [];
  const origin = outer.value.getBoundingClientRect();
  const byId = new Map<string, { l: number; t: number; r: number; b: number }>();
  inner.value.querySelectorAll<HTMLElement>("[data-zone]").forEach((el) => {
    const id = el.dataset.zone!;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const cur = byId.get(id);
    byId.set(id, {
      l: Math.min(cur?.l ?? Infinity, rect.left),
      t: Math.min(cur?.t ?? Infinity, rect.top),
      r: Math.max(cur?.r ?? -Infinity, rect.right),
      b: Math.max(cur?.b ?? -Infinity, rect.bottom),
    });
  });
  return [...byId.entries()].map(([id, v]) => ({
    id,
    left: v.l - origin.left - 6,
    top: v.t - origin.top - 4,
    width: v.r - v.l + 12,
    height: v.b - v.t + 8,
  }));
};

function updateBoxes() {
  if (!props.editable) return;
  activeBox.value = props.active ? (zoneBoxes().find((b) => b.id === props.active) ?? null) : null;
}

/** La zona más pequeña bajo el cursor: una columna gana sobre el pie entero. */
const boxAt = (event: MouseEvent): Box | null => {
  if (!outer.value) return null;
  const origin = outer.value.getBoundingClientRect();
  const x = event.clientX - origin.left;
  const y = event.clientY - origin.top;
  let best: Box | null = null;
  for (const box of zoneBoxes()) {
    const inside = x >= box.left && x <= box.left + box.width && y >= box.top && y <= box.top + box.height;
    if (inside && (!best || box.width * box.height < best.width * best.height)) best = box;
  }
  return best;
};

const onMove = (event: MouseEvent) => {
  if (props.editable) hovered.value = boxAt(event);
};
const onClick = (event: MouseEvent) => {
  const box = props.editable ? boxAt(event) : null;
  if (box) emit("zone", box.id);
};

watch(() => [props.active, props.editable], () => nextTick(updateBoxes));
const boxStyle = (b: Box) => ({
  left: `${b.left}px`,
  top: `${b.top}px`,
  width: `${b.width}px`,
  height: `${b.height}px`,
});

onMounted(() => {
  observer = new ResizeObserver(measure);
  if (outer.value) observer.observe(outer.value);
  if (inner.value) observer.observe(inner.value);
  measure();
});
onBeforeUnmount(() => observer?.disconnect());

const frameStyle = computed(() => ({ height: `${innerHeight.value * scale.value}px` }));
const innerStyle = computed(() => ({
  width: `${frameWidth.value}px`,
  transform: `scale(${scale.value})`,
}));
</script>

<template>
  <div
    ref="outer"
    class="relative w-full overflow-hidden rounded-adm-sm border border-line bg-surface-page"
    :class="{ 'cursor-pointer': editable && hovered }"
    :style="frameStyle"
    :aria-hidden="editable ? undefined : true"
    @mousemove="onMove"
    @mouseleave="hovered = null"
    @click="onClick"
  >
    <div ref="inner" class="origin-top-left pointer-events-none select-none" :style="innerStyle" inert>
      <slot />
    </div>
    <template v-if="editable">
      <div
        v-if="activeBox"
        class="absolute rounded-md border-2 border-primary-500 bg-primary-500/5 pointer-events-none"
        :style="boxStyle(activeBox)"
      />
      <div
        v-if="hovered && hovered.id !== activeBox?.id"
        class="absolute rounded-md border-2 border-dashed border-primary-500/70 bg-primary-500/5 pointer-events-none"
        :style="boxStyle(hovered)"
      >
        <span class="absolute -top-3 right-2 rounded bg-primary-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">Editar</span>
      </div>
    </template>
  </div>
</template>
