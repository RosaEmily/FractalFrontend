<script setup lang="ts">
import { safeWebUrl } from "@/shared/utils/safe-url";
import { HeroCore } from "@/shared/components";
import { mdiVideoOutline } from "@mdi/js";
import type { TeacherSessionDTO } from "../../dto/teacher.dto";
import { formatDate, formatTimeRange, weekdayLabel } from "../../utils/format";

defineProps<{
  session: TeacherSessionDTO;
  label: string;
}>();

defineEmits<{ go: [] }>();
</script>

<template>
  <!--
    ⚠️ `div` propio y NO `AulaCard`: la tarjeta declara `bg-surface-paper`
    en su `class` estático, y una clase de fondo pasada desde fuera
    compite con ella en el CSS en vez de ganarle. La tarjeta salía BLANCA
    con el texto blanco encima — invisible.
  -->
  <div class="rounded-adm-lg bg-secondary-900 px-7 py-6.5 text-white">
    <div class="mb-4 flex items-center gap-2.5">
      <span
        class="animate-pulse-dot size-2 shrink-0 rounded-pill bg-primary-500"
      />
      <span
        class="font-mono text-adm-xs uppercase tracking-[0.08em] text-white/60"
      >
        Tu próxima clase
      </span>
      <span class="ml-auto font-mono text-adm-xs text-white/55">
        {{ label }}
      </span>
    </div>

    <!-- Curso · grupo · alumnos: de qué clase se está hablando. -->
    <p class="mb-2 font-mono text-adm-sm text-white/65">
      {{ session.course_name }} ·
      {{ session.offer_prefix ?? session.offer_name }} ·
      {{ session.students_count ?? 0 }} alumnos
    </p>

    <p class="font-display text-[1.625rem] font-bold tracking-[-0.02em]">
      {{ session.topic ?? session.name ?? "Sesión" }}
    </p>

    <p class="mt-2.5 text-adm-base text-white/75">
      {{ session.name ?? "Sesión" }} ·
      {{ weekdayLabel(session.session_date) }}
      {{ formatDate(session.session_date)
      }}<template v-if="session.start_time">
        ·
        {{ formatTimeRange(session.start_time, session.end_time) }}
      </template>
    </p>

    <div class="mt-5 flex flex-wrap gap-2.5">
      <!--
        Dos acciones, como el diseño: entrar a la videollamada es lo que
        el docente hace a la hora de clase, y abrir la sesión es lo que
        hace antes para preparar o pasar lista.
      -->
      <a
        v-if="safeWebUrl(session.meet_link)"
        :href="safeWebUrl(session.meet_link) ?? undefined"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex cursor-pointer items-center gap-2 rounded-pill bg-white px-4 py-2.5 text-adm-base font-semibold text-secondary-900"
      >
        <HeroCore :path="mdiVideoOutline" class="size-4" />
        Iniciar videollamada
      </a>
      <button
        type="button"
        class="inline-flex cursor-pointer items-center gap-2 rounded-pill border border-white/30 px-4 py-2.5 text-adm-base font-semibold text-white"
        @click="$emit('go')"
      >
        Ir a la sesión
      </button>
    </div>
  </div>
</template>
