<script setup lang="ts">
import { safeWebUrl } from "@/shared/utils/safe-url";
import { HeroCore } from "@/shared/components";
import { mdiLinkVariant, mdiVideoOutline } from "@mdi/js";
import { SESSION_ATTENDANCE_STATE } from "../../services/teacher.service";
import type { TeacherSessionDTO } from "../../dto/teacher.dto";
import { AulaCard, AulaPill } from "../ui";

defineProps<{
  session: TeacherSessionDTO;
  sessionMeta: string;
  editable: boolean;
}>();
</script>

<template>
  <AulaCard>
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <span
          class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em]"
        >
          {{ sessionMeta }}
        </span>
        <p
          class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mt-1"
        >
          {{ session.topic ?? "Sin tema definido" }}
        </p>
        <!--
          El enlace visible, no solo como href del botón: el docente lo
          copia para pegarlo en un correo o comprobar que es el correcto.
        -->
        <span
          v-if="session.meet_link"
          class="mt-2 inline-flex max-w-full items-center gap-2 rounded-adm-sm border border-line bg-surface-page px-3 py-1.5 font-mono text-adm-sm text-secondary-500"
        >
          <HeroCore
            :path="mdiLinkVariant"
            class="size-3.5 shrink-0 text-secondary-400"
          />
          <span class="break-all">{{ session.meet_link }}</span>
        </span>
      </div>
      <!--
        Acción y estado van JUNTOS a la derecha (`gap: 10` del diseño).
        Sueltos, el `justify-between` del contenedor repartía los tres
        hijos y dejaba el botón flotando en mitad de la tarjeta.
      -->
      <div class="flex shrink-0 items-center gap-2.5">
        <a
          v-if="safeWebUrl(session.meet_link) && editable"
          :href="safeWebUrl(session.meet_link) ?? undefined"
          target="_blank"
          rel="noopener noreferrer"
          class="v3-btn inline-flex items-center gap-2 px-3.5 py-2 rounded-pill bg-primary-500 text-white text-adm-sm font-semibold"
        >
          <HeroCore :path="mdiVideoOutline" class="size-4" />
          Iniciar clase
        </a>
        <AulaPill
          :tone="
            (SESSION_ATTENDANCE_STATE[session.attendance_state]?.tone ??
              'neutral') as never
          "
        >
          {{ SESSION_ATTENDANCE_STATE[session.attendance_state]?.label }}
        </AulaPill>
      </div>
    </div>
  </AulaCard>
</template>
