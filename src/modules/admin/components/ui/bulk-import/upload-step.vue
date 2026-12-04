<script setup lang="ts">
import { ArrowUpTrayIcon, ChevronRightIcon } from "@heroicons/vue/24/outline";
import { ButtonCore } from "@/shared/components";
import { ref } from "vue";
import {
  IMPORT_LIMITS,
  type ImportColumn,
} from "@/modules/admin/modules/people/shared/import/types";

defineProps<{
  columns: ImportColumn[];
  busy: boolean;
  reading: boolean;
  number: (value: number) => string;
}>();
const emit = defineEmits<{
  pick: [];
  drop: [file: File];
  read: [];
}>();
const mode = defineModel<"file" | "paste">("mode", { required: true });
const text = defineModel<string>("text", { required: true });
const dragging = ref(false);
function onDrop(event: DragEvent) {
  dragging.value = false;
  const file = event.dataTransfer?.files[0];
  if (file) emit("drop", file);
}
</script>

<template>
  <div class="import-upload-grid">
    <div class="min-w-0">
      <div class="import-mode" role="group" aria-label="Origen de los datos">
        <button
          :class="{ selected: mode === 'file' }"
          :disabled="busy"
          @click="mode = 'file'"
        >
          Subir archivo</button
        ><button
          :class="{ selected: mode === 'paste' }"
          :disabled="busy"
          @click="mode = 'paste'"
        >
          Pegar desde Excel
        </button>
      </div>
      <div
        v-if="mode === 'file'"
        class="import-drop"
        :class="{ dragging, reading }"
        @dragover.prevent="dragging = true"
        @dragleave.prevent="dragging = false"
        @drop.prevent="onDrop"
      >
        <span class="import-upload-icon"
          ><ArrowUpTrayIcon class="size-6"
        /></span>
        <h3>
          {{
            reading
              ? "Leyendo y revisando tu archivo…"
              : "Arrastra tu archivo aquí"
          }}
        </h3>
        <p>o selecciónalo desde tu equipo</p>
        <ButtonCore
          class="!w-auto"
          :label="reading ? 'Revisando archivo' : 'Seleccionar archivo'"
          :loading="reading"
          :disabled="busy"
          @click="emit('pick')"
        />
        <span class="import-file-help"
          >XLSX, CSV o TSV · hasta 2 MB y 1.000 registros</span
        >
      </div>
      <div v-else class="import-paste">
        <label for="import-paste"
          >Copia las celdas, incluida la fila de encabezados</label
        ><textarea
          id="import-paste"
          v-model="text"
          rows="8"
          :disabled="busy"
          placeholder="Pega aquí los datos de tu hoja de cálculo…"
        /><ButtonCore
          class="!w-auto"
          label="Revisar datos"
          :loading="reading"
          :disabled="!text.trim() || busy"
          @click="emit('read')"
        />
      </div>
    </div>
    <aside class="import-guide">
      <span class="import-guide-label">ANTES DE EMPEZAR</span>
      <h3>Un archivo listo,<br />menos correcciones.</h3>
      <ol>
        <li>
          <span>01</span>
          <div>
            <b>Usa la plantilla</b>
            <p>
              Conserva los nombres de las columnas y coloca una persona por
              fila.
            </p>
          </div>
        </li>
        <li>
          <span>02</span>
          <div>
            <b>Revisa documentos y correos</b>
            <p>
              No deben repetirse. Guarda los documentos como texto para
              conservar los ceros.
            </p>
          </div>
        </li>
        <li>
          <span>03</span>
          <div>
            <b>Nos encargamos de las cuentas</b>
            <p>
              Al terminar podrás descargar las contraseñas temporales en el
              reporte.
            </p>
          </div>
        </li>
      </ol>
      <p class="import-guide-foot">
        Hasta {{ number(IMPORT_LIMITS.rows) }} registros por archivo. En XLSX se
        lee la primera hoja.
      </p>
    </aside>
  </div>
  <details class="import-columns">
    <summary>
      <span class="import-columns-title">Ver columnas de la plantilla</span>
      <span class="import-columns-count">{{ columns.length }} columnas</span>
      <ChevronRightIcon class="import-columns-chevron size-4" />
    </summary>
    <div class="import-columns-grid">
      <p
        v-for="column in columns"
        :key="column.key"
        class="import-column"
        :class="{ required: column.required }"
      >
        <span class="import-column-head">
          <b>{{ column.label }}</b>
          <em>{{ column.required ? "Obligatorio" : "Opcional" }}</em>
        </span>
        <small>{{ column.example || "—" }}</small>
      </p>
    </div>
  </details>
</template>

<style scoped src="./upload-step.css"></style>
