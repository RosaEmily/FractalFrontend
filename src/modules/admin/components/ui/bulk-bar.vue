<script setup lang="ts">
/**
 * Barra flotante de acciones masivas (`AdmBulkBar` del diseño).
 *
 * Aparece abajo-centro en cuanto hay selección: píldora oscura con el contador,
 * las tres acciones y una X para cancelar. El diseño la pide en 8 pantallas
 * (usuarios, matrículas, programas, cursos, instructores, estudiantes y las dos
 * de sistema), y como `SectionList` la monta, la heredan todos los listados.
 *
 * ⚠️ NO reemplaza a las acciones del menú "Crear": el diseño tiene **las dos**
 * (`AdmCreateDropdown` también las lista). La barra es el acceso directo cuando
 * ya hay filas marcadas.
 */
import { HeroCore } from "@/shared/components";
import { useEscapeKey } from "@/shared/composables/useEscapeKey";
import {
  mdiCheckCircleOutline,
  mdiCloseCircleOutline,
  mdiTrashCanOutline,
  mdiClose,
} from "@mdi/js";

const props = defineProps<{
  count: number;
  /** Una acción masiva está corriendo: se bloquean los botones. */
  busy?: boolean;
  /** Un listado sin toggle de estado no muestra habilitar/deshabilitar. */
  showStatus?: boolean;
  showDelete?: boolean;
  /** Acciones propias del listado (p. ej. descargar en ZIP). */
  actions?: { label: string; icon: string }[];
}>();

const emit = defineEmits<{
  (e: "enable" | "disable" | "delete" | "clear"): void;
  (e: "action", index: number): void;
}>();

/**
 * Escape cancela la selección (como en Gmail o Linear), salvo mientras una
 * acción corre o si hay un diálogo encima, que consume su propio Escape.
 */
useEscapeKey(() => {
  if (props.count > 0 && !props.busy) emit("clear");
});
</script>

<template>
  <Transition name="adm-bulk">
    <div
      v-if="props.count > 0"
      class="adm-bulk-bar"
      role="toolbar"
      aria-label="Acciones sobre la selección"
      :aria-busy="props.busy"
    >
      <div class="adm-bulk-head">
        <span class="adm-bulk-count" role="status" aria-live="polite">
          {{ props.count }}
          <span class="sr-only">
            seleccionado{{ props.count === 1 ? "" : "s" }}
          </span>
        </span>
        <span class="adm-bulk-label" aria-hidden="true">
          seleccionado{{ props.count === 1 ? "" : "s" }}
        </span>
        <button
          type="button"
          class="adm-bulk-close"
          v-tooltip.top="'Cancelar selección'"
          aria-label="Cancelar selección"
          :disabled="props.busy"
          @click="emit('clear')"
        >
          <HeroCore :path="mdiClose" size="13" />
        </button>
      </div>
      <span class="adm-bulk-sep" />

      <div class="adm-bulk-actions">
        <button
          v-for="(action, index) in props.actions"
          :key="action.label"
          type="button"
          class="adm-bulk-btn"
          :disabled="props.busy"
          @click="emit('action', index)"
        >
          <HeroCore :path="action.icon" size="14" />
          <span class="adm-bulk-btn__text">{{ action.label }}</span>
        </button>
        <button
          v-if="props.showStatus"
          type="button"
          class="adm-bulk-btn"
          :disabled="props.busy"
          @click="emit('enable')"
        >
          <HeroCore :path="mdiCheckCircleOutline" size="14" />
          <span class="adm-bulk-btn__text">Habilitar</span>
        </button>
        <button
          v-if="props.showStatus"
          type="button"
          class="adm-bulk-btn"
          :disabled="props.busy"
          @click="emit('disable')"
        >
          <HeroCore :path="mdiCloseCircleOutline" size="14" />
          <span class="adm-bulk-btn__text">Deshabilitar</span>
        </button>
        <button
          v-if="props.showDelete"
          type="button"
          class="adm-bulk-btn adm-bulk-btn--danger"
          :disabled="props.busy"
          @click="emit('delete')"
        >
          <HeroCore :path="mdiTrashCanOutline" size="14" />
          <span class="adm-bulk-btn__text">Eliminar</span>
        </button>
      </div>
    </div>
  </Transition>
</template>
