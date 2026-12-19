<script setup lang="ts">
/**
 * Pestañas con subrayado, integradas bajo el encabezado de página
 * (`shell.jsx` → `AulaTabs`).
 *
 * ⚠️ No sustituyen a `AulaCourseSelect`: el diseño usa las tarjetas cuando hay
 * que elegir entre cursos equivalentes (clases, notas, cuadro) y estas cuando
 * cada opción lleva su propio ESTADO en la etiqueta —"Revit Architecture · por
 * cerrar"—, que es el caso de las actas: lo que importa no es qué curso sino
 * cuál se puede cerrar.
 */
import { computed } from "vue";
import { TabsCore } from "@/shared/components/core";

export interface AulaTabItem {
  key: number | string;
  label: string;
  /** Icono MDI (path). */
  icon?: string;
  /** Contador: solo se pasa cuando el dato YA llegó (nunca un 0 inventado). */
  count?: number | null;
}

const props = defineProps<{ tabs: AulaTabItem[] }>();

const model = defineModel<number | string | null>({ default: null });

const items = computed(() =>
  props.tabs.map((t) => ({
    value: t.key,
    label: t.label,
    icon: t.icon,
    count: t.count,
  })),
);
</script>

<template>
  <TabsCore v-model="model" :items="items" class="mt-5.5" />
</template>
