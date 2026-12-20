<script setup lang="ts">
/**
 * Diálogo de exportación: formato y columnas del archivo.
 *
 * Las columnas disponibles las define la API (`actions/export-columns`), que
 * suele ofrecer más que las del listado. Con todas marcadas el archivo sale
 * completo; con una selección, solo con esas.
 */
import { ref, computed, watch } from "vue";
import { mdiDownload, mdiFileDelimited, mdiFileExcel, mdiInformationOutline, mdiMagnify } from "@mdi/js";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import { ButtonCore, HeroCore, ModalCore } from "@/shared/components";
import apiFractal from "@/shared/helpers/axios/api-fractal";
import type { ExportFormat } from "@/shared/composables/useFileExport";

const props = defineProps<{
  /** Ruta de `actions/export` del recurso. */
  path: string;
  exporting?: boolean;
}>();
const emit = defineEmits<{
  (e: "export", payload: { format: ExportFormat; columns: string[] | null }): void;
}>();
const visible = defineModel<boolean>({ default: false });

const columns = ref<string[]>([]);
const selected = ref<Set<string>>(new Set());
const loading = ref(false);
const failed = ref(false);
const format = ref<ExportFormat>("xlsx");
const query = ref("");

const FORMATS = [
  { value: "xlsx" as const, label: "Excel", desc: "Con diseño, listo para presentar (.xlsx)", icon: mdiFileExcel },
  { value: "csv" as const, label: "CSV", desc: "Datos planos para otros sistemas (.csv)", icon: mdiFileDelimited },
];

const load = async () => {
  loading.value = true;
  failed.value = false;
  try {
    const resp = await apiFractal.get<{ columns: string[] }>(
      props.path.replace(/export$/, "export-columns"),
      { background: true },
    );
    columns.value = resp.data?.columns ?? [];
    selected.value = new Set(columns.value);
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
};

/** Se recarga al abrir: el catálogo depende del recurso, no se guarda entre aperturas. */
watch(visible, (open) => {
  if (open) {
    query.value = "";
    void load();
  }
});

const visibleColumns = computed(() => {
  const q = query.value.trim().toLowerCase();
  return q ? columns.value.filter((c) => c.toLowerCase().includes(q)) : columns.value;
});
const count = computed(() => selected.value.size);
const allSelected = computed(
  () => columns.value.length > 0 && count.value === columns.value.length,
);

const toggle = (name: string) => {
  const next = new Set(selected.value);
  if (next.has(name)) next.delete(name);
  else next.add(name);
  selected.value = next;
};
const setAll = (on: boolean) => {
  selected.value = on ? new Set(columns.value) : new Set();
};

const submit = () => {
  emit("export", {
    format: format.value,
    // Todas marcadas = sin filtro: el archivo trae el catálogo completo.
    columns: allSelected.value ? null : columns.value.filter((c) => selected.value.has(c)),
  });
};
</script>

<template>
  <ModalCore
    v-model="visible"
    header="Exportar listado"
    modal
    :draggable="false"
    dismissable-mask
    :style="{ width: '40rem', maxWidth: '95vw' }"
  >
    <p class="export-note">
      <HeroCore :path="mdiInformationOutline" size="16" />
      Se exportan los registros que ves ahora, con los filtros y el orden aplicados.
    </p>

    <section class="export-section">
      <h3 class="export-label">Formato</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          v-for="f in FORMATS"
          :key="f.value"
          type="button"
          class="export-format"
          :class="{ 'export-format--on': format === f.value }"
          :aria-pressed="format === f.value"
          @click="format = f.value"
        >
          <span class="export-format__icon"><HeroCore :path="f.icon" size="22" /></span>
          <span class="export-format__text">
            <span class="export-format__title">{{ f.label }}</span>
            <span class="export-format__desc">{{ f.desc }}</span>
          </span>
          <span class="export-format__radio" aria-hidden="true"></span>
        </button>
      </div>
    </section>

    <section class="export-section">
      <div class="mb-2 flex items-center justify-between gap-3">
        <h3 class="export-label !mb-0">
          Columnas
          <span class="export-count">{{ count }} de {{ columns.length }}</span>
        </h3>
        <span class="flex gap-1">
          <button type="button" class="export-link" @click="setAll(true)">Todas</button>
          <button type="button" class="export-link" @click="setAll(false)">Ninguna</button>
        </span>
      </div>

      <label v-if="columns.length > 8" class="export-search">
        <HeroCore :path="mdiMagnify" size="16" />
        <input v-model="query" type="search" placeholder="Buscar columna" />
      </label>

      <p v-if="loading" class="export-state">Cargando columnas…</p>
      <p v-else-if="failed" class="export-state !text-danger-DEFAULT">
        No se pudieron cargar las columnas. Cierra e inténtalo de nuevo.
      </p>
      <p v-else-if="!visibleColumns.length" class="export-state">Sin coincidencias.</p>
      <ul v-else class="export-grid">
        <li v-for="name in visibleColumns" :key="name">
          <div
            class="export-col"
            :class="{ 'export-col--on': selected.has(name) }"
            @click="toggle(name)"
          >
            <ToggleCheck :label="name" :on="selected.has(name)" @click.stop @toggle="toggle(name)" />
          </div>
        </li>
      </ul>
    </section>

    <template #footer>
      <span class="export-summary">
        {{ count }} {{ count === 1 ? "columna" : "columnas" }} ·
        {{ format === "xlsx" ? "Excel" : "CSV" }}
      </span>
      <ButtonCore class="!w-auto" label="Cancelar" severity="secondary" text @click="visible = false" />
      <ButtonCore
        class="!w-auto"
        label="Descargar"
        :icon="mdiDownload"
        :loading="exporting"
        :disabled="loading || failed || count === 0"
        @click="submit"
      />
    </template>
  </ModalCore>
</template>

<style scoped src="./export-dialog.css"></style>
