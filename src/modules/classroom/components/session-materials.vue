<script setup lang="ts">
import { formatMoment } from "@/shared/utils/viewer-time";
import { ButtonCore } from "@/shared/components";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import { useSessionMaterials } from "../composables/useSessionMaterials";
import { AulaBar, AulaCard, AulaPill } from "./ui";
import { formatBytes, formatDate } from "../utils/format";
import MaterialRow from "./materials/material-row.vue";
import MaterialPendingRow from "./materials/material-pending-row.vue";
import MaterialDropzone from "./materials/material-dropzone.vue";

const props = defineProps<{
  classSessionId: number;
  /** Fecha de la clase, para el atajo de "publicar el día de la clase". */
  sessionDate?: string | null;
}>();

const {
  materials,
  loading,
  loadFailed,
  load,
  uploading,
  scheduled,
  totalSize,
  pending,
  addFiles,
  removePending,
  saveAll,
  remove,
} = useSessionMaterials(props);
</script>

<template>
  <AulaCard pad="sm">
    <!--
      Título de tarjeta, no eyebrow: en el diseño es display bold y compite con
      el resto de la pantalla, porque subir material es una acción principal.
    -->
    <div class="flex items-center gap-3 flex-wrap px-2 pt-1 pb-2">
      <p
        class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight"
      >
        Material de la clase
      </p>
      <AulaPill v-if="materials.length" tone="neutral" size="sm">
        {{ materials.length }}
        {{ materials.length === 1 ? "archivo" : "archivos" }}
      </AulaPill>
      <span
        v-if="materials.length"
        class="font-mono text-adm-xs text-secondary-400 ml-auto"
      >
        {{ formatBytes(totalSize) }}
      </span>
    </div>

    <div v-if="loading" class="px-2 py-2 space-y-3">
      <div v-for="n in 2" :key="n" class="flex items-center gap-3">
        <AulaBar :w="34" :h="18" :r="4" />
        <span class="flex-1 min-w-0">
          <AulaBar w="55%" :h="12" />
          <AulaBar w="25%" :h="9" class="mt-2" />
        </span>
      </div>
    </div>

    <p
      v-else-if="loadFailed"
      class="flex flex-wrap items-center gap-2 px-2 py-2 text-adm-sm text-secondary-500"
    >
      No pudimos cargar el material.
      <button
        type="button"
        class="cursor-pointer font-semibold text-primary-500 underline"
        @click="load()"
      >
        Reintentar
      </button>
    </p>

    <MaterialRow
      v-for="material in materials"
      :key="material.id"
      :material="material"
      @remove="remove"
    />

    <MaterialPendingRow
      v-for="(file, index) in pending"
      :key="`${file.name}:${file.size}`"
      :file="file"
      :uploading="uploading"
      @remove="removePending(index)"
    />

    <MaterialDropzone @add="addFiles" />

    <div
      v-if="pending.length"
      class="flex items-center justify-end gap-2.5 flex-wrap px-2 pt-1"
    >
      <ButtonCore
        label="Descartar"
        size="small"
        text
        class="!w-auto"
        :disabled="uploading"
        @click="pending = []"
      />
      <ButtonCore
        :label="
          uploading
            ? 'Subiendo…'
            : pending.length === 1
              ? 'Guardar archivo'
              : `Guardar ${pending.length} archivos`
        "
        size="small"
        class="!w-auto"
        :loading="uploading"
        @click="saveAll"
      />
    </div>

    <div
      v-if="sessionDate"
      class="flex items-center gap-3.5 flex-wrap px-2 pb-1 mt-3.5"
    >
      <ToggleCheck
        label="Publicar recién el día de la clase"
        :hint="
          formatMoment(`${sessionDate}T00:00:00-05:00`, sessionDate, (day) =>
            formatDate(day, true),
          )
        "
        :on="scheduled"
        @toggle="scheduled = $event"
      />
      <!-- Dónde acaba el archivo: responde la duda antes de que se haga. -->
      <span class="text-adm-sm text-secondary-400 ml-auto">
        Los alumnos del curso lo ven en la sesión y en la pestaña Material.
      </span>
    </div>
  </AulaCard>
</template>
