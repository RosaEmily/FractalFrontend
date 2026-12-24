<script setup lang="ts">
import { computed } from "vue";
import { HeroCore } from "@/shared/components";
import { mdiVideoOutline } from "@mdi/js";
import type { Session } from "../../models/classroom.model";
import { agendaTone } from "../../constants/agenda";
import {
  formatTime,
  formatTimeRange,
  joinMeta,
  minutesOf,
} from "../../utils/format";
import { endMinutes } from "../../utils/agenda-layout";

const props = defineProps<{
  session: Session;
  /** La clase está ocurriendo ahora mismo. */
  live: boolean;
  /** Comparte el ancho con otras clases a la misma hora: al enfocarla se expande. */
  shared?: boolean;
}>();

defineEmits<{ open: [session: Session] }>();

const tone = computed(() => agendaTone(props.session.courseName));
/** Sin hora de fin se muestra solo la de inicio, nunca un rango a medias. */
const range = computed(
  () =>
    formatTimeRange(props.session.startTime, props.session.endTime) ||
    formatTime(props.session.startTime),
);
/** Con menos de una hora el bloque solo cabe en dos líneas. */
const compact = computed(
  () => endMinutes(props.session) - minutesOf(props.session.startTime) < 60,
);
const detail = computed(() => props.session.topic ?? props.session.name);
/** Curso, programa (distingue el mismo curso en dos programas), horario y tema. */
const tip = computed(() =>
  joinMeta(
    props.session.courseName,
    props.session.offerName,
    range.value,
    detail.value,
  ),
);
</script>

<template>
  <button
    type="button"
    class="absolute flex flex-col gap-0.5 overflow-hidden rounded-adm-sm border-l-4 px-2 py-1 text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary-500"
    :class="[
      tone.event,
      session.isDone ? 'opacity-60' : '',
      live ? 'ring-2 ring-primary-500/40' : '',
      shared
        ? 'hover:z-30 hover:!left-0.5 hover:!w-[calc(100%-0.25rem)] hover:!bg-surface-paper hover:!opacity-100 hover:shadow-md focus-visible:z-30 focus-visible:!left-0.5 focus-visible:!w-[calc(100%-0.25rem)] focus-visible:!bg-surface-paper focus-visible:!opacity-100'
        : '',
    ]"
    v-tooltip.top="tip"
    @click="$emit('open', session)"
  >
    <span class="flex items-center gap-1.5">
      <span
        v-if="live"
        class="size-1.5 shrink-0 animate-pulse rounded-full bg-primary-500"
        aria-label="En vivo"
      />
      <span class="truncate text-adm-sm font-semibold text-secondary-900">
        {{ session.courseName }}
      </span>
      <HeroCore
        v-if="session.meetLink && !compact"
        :path="mdiVideoOutline"
        class="ml-auto size-3.5 shrink-0 text-secondary-500"
      />
    </span>
    <span class="truncate font-mono text-adm-xs text-secondary-500">
      {{ range }}
    </span>
    <span
      v-if="!compact && detail"
      class="truncate text-adm-xs text-secondary-500"
    >
      {{ detail }}
    </span>
  </button>
</template>
