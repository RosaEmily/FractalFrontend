<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiClose, mdiTrayArrowDown } from "@mdi/js";
import type { MaterialDTO } from "../../dto/classroom.dto";
import { safeWebUrl } from "@/shared/utils/safe-url";
import { AulaPill } from "../ui";
import { formatBytes, formatDate } from "../../utils/format";
import { formatMoment } from "@/shared/utils/viewer-time";

defineProps<{ material: MaterialDTO }>();
defineEmits<{ remove: [id: number] }>();
</script>

<template>
  <!--
    Cada archivo es una TARJETA con borde y fondo, no una fila de lista: así
    se distingue del resto de la pantalla y el bloque de material se lee como
    una unidad. Atenuada si aún no es visible para el alumno.
  -->
  <div
    class="flex items-center gap-3 px-3.5 py-3 mx-2 mb-2 rounded-adm-md bg-surface-page border border-line"
    :class="material.is_visible ? '' : 'opacity-70'"
  >
    <!-- Cuadro con el tipo, no un badge de color: el diseño lo hace neutro. -->
    <span
      class="size-9 shrink-0 grid place-items-center rounded-adm-sm bg-surface-paper border border-line font-mono text-adm-xs font-bold text-secondary-500 uppercase"
    >
      {{ material.type }}
    </span>

    <div class="flex-1 min-w-0">
      <p class="text-adm-base font-semibold text-secondary-900 truncate">
        {{ material.name }}
      </p>
      <p class="font-mono text-adm-xs text-secondary-400 truncate mt-0.5">
        {{ material.type_label }} · {{ formatBytes(material.size) }}
        <template v-if="!material.is_visible">
          · VISIBLE DESDE
          {{
            formatMoment(
              material.visible_from_at,
              material.visible_from,
              formatDate,
            ).toUpperCase()
          }}
        </template>
      </p>
    </div>

    <!--
      Programado y publicado son excluyentes: mientras el alumno no pueda
      verlo, lo que importa es ese estado, no bajarlo.
    -->
    <AulaPill v-if="!material.is_visible" tone="neutral" size="sm">
      Programado
    </AulaPill>
    <a
      v-else
      :href="safeWebUrl(material.url) ?? undefined"
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex items-center gap-1.5 shrink-0 text-adm-base font-semibold text-primary-600"
    >
      <HeroCore :path="mdiTrayArrowDown" class="size-4 text-primary-500" />
      Descargar
    </a>

    <button
      type="button"
      class="cursor-pointer shrink-0 text-secondary-400 hover:text-danger-DEFAULT"
      aria-label="Eliminar material"
      @click="$emit('remove', material.id)"
    >
      <HeroCore :path="mdiClose" class="size-4" />
    </button>
  </div>
</template>
