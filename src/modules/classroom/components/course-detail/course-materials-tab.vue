<script setup lang="ts">
import { computed } from "vue";
import { HeroCore } from "@/shared/components";
import { mdiDownloadOutline, mdiFileDocumentOutline } from "@mdi/js";
import { AulaCard, AulaEmpty, AulaStat } from "../ui";
import { safeWebUrl } from "@/shared/utils/safe-url";
import { formatBytes } from "../../utils/format";
import type { Material, StudentCourse } from "../../models/classroom.model";

const props = defineProps<{ course: StudentCourse }>();

/** Material agrupado por la clase a la que pertenece. */
const materialsBySession = computed(() => {
  const groups = new Map<string, Material[]>();

  (props.course.materials ?? []).forEach((material) => {
    const key = material.sessionName ?? "Material del curso";
    groups.set(key, [...(groups.get(key) ?? []), material]);
  });

  return [...groups.entries()];
});

/** Peso total de lo publicado, para el resumen. */
const materialsSize = computed(() =>
  (props.course.materials ?? []).reduce((total, m) => total + (m.size ?? 0), 0),
);
</script>

<template>
  <div
    v-if="course.materials.length"
    class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 mb-4"
  >
    <AulaStat
      label="Archivos disponibles"
      :value="course.materials.length"
      :delta="`en ${materialsBySession.length} ${materialsBySession.length === 1 ? 'clase' : 'clases'}`"
      :icon="mdiFileDocumentOutline"
    />
    <AulaStat
      label="Peso total"
      :value="formatBytes(materialsSize)"
      :icon="mdiDownloadOutline"
      tone="info"
    />
  </div>

  <div
    v-for="[sessionName, materials] in materialsBySession"
    :key="sessionName"
    class="mb-4"
  >
    <h3
      class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em] mb-2"
    >
      {{ sessionName }}
    </h3>
    <AulaCard pad="sm">
      <a
        v-for="material in materials"
        :key="material.id"
        :href="safeWebUrl(material.url) ?? undefined"
        target="_blank"
        rel="noopener noreferrer"
        class="adm-row flex items-center justify-between gap-4 px-2 py-2.5 border-b border-line-soft last:border-0"
      >
        <div class="flex items-center gap-3 min-w-0">
          <span
            class="font-mono text-adm-xs px-1.5 py-0.5 rounded-adm-sm bg-accent-soft text-primary-500 shrink-0"
          >
            {{ material.typeLabel }}
          </span>
          <div class="min-w-0">
            <p class="text-secondary-900 truncate">{{ material.name }}</p>
            <p class="text-adm-sm text-secondary-500 truncate mt-0.5">
              {{ material.sizeLabel }}
              <template v-if="material.uploaderName">
                · subido por {{ material.uploaderName }}
              </template>
            </p>
          </div>
        </div>
        <HeroCore
          :path="mdiDownloadOutline"
          class="size-4 text-secondary-400 shrink-0"
        />
      </a>
    </AulaCard>
  </div>

  <AulaEmpty
    v-if="!course.materials.length"
    title="El docente aún no sube material"
    sub="Cuando el docente suba diapositivas, lecturas o archivos de práctica, los verás acá."
  />
</template>
