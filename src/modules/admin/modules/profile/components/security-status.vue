<script setup lang="ts">
import { computed } from "vue";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/es";
import { mdiShieldCheckOutline, mdiShieldAlertOutline } from "@mdi/js";

import { CardCore, HeroCore } from "@/shared/components";

dayjs.extend(relativeTime);
dayjs.locale("es");

/** Pasado este tiempo sin cambiarla se sugiere renovar la contraseña. */
const STALE_AFTER_DAYS = 180;

const props = defineProps<{
  lastChange?: string | null;
  sessionsCount: number;
}>();

const changedAgo = computed(() =>
  props.lastChange ? dayjs(props.lastChange).fromNow() : null,
);

const stale = computed(
  () =>
    !props.lastChange ||
    dayjs().diff(dayjs(props.lastChange), "day") > STALE_AFTER_DAYS,
);

const TIPS = [
  "Usa una frase larga en lugar de una palabra.",
  "No repitas contraseñas entre servicios.",
  "Revisa tus sesiones activas y cierra las que no reconozcas.",
];
</script>

<template>
  <div class="flex flex-col gap-3.5">
    <CardCore>
      <div class="flex items-start gap-3.5">
        <span
          class="inline-flex size-11 shrink-0 items-center justify-center rounded-adm-md"
          :class="stale ? 'bg-amber-soft text-amber-deep' : 'bg-success-soft text-success-DEFAULT'"
        >
          <HeroCore
            :path="stale ? mdiShieldAlertOutline : mdiShieldCheckOutline"
            class="size-6"
          />
        </span>
        <div class="min-w-0">
          <p class="font-display text-adm-lg font-bold text-secondary-900">
            {{ stale ? "Conviene renovarla" : "Tu cuenta está al día" }}
          </p>
          <p class="mt-0.5 text-adm-sm text-secondary-500">
            {{
              changedAgo
                ? `Última actualización ${changedAgo}.`
                : "Aún no registramos un cambio de contraseña."
            }}
          </p>
        </div>
      </div>
      <dl class="mt-4 grid grid-cols-2 gap-3 border-t border-line-soft pt-4">
        <div>
          <dt class="font-mono text-adm-xs uppercase tracking-wider text-secondary-400">
            Sesiones activas
          </dt>
          <dd class="mt-1 text-adm-lg font-bold text-secondary-900">{{ sessionsCount }}</dd>
        </div>
        <div>
          <dt class="font-mono text-adm-xs uppercase tracking-wider text-secondary-400">
            Al cambiarla
          </dt>
          <dd class="mt-1 text-adm-sm text-secondary-500">Se cierran las demás sesiones</dd>
        </div>
      </dl>
    </CardCore>

    <CardCore>
      <p class="mb-3 font-mono text-adm-xs uppercase tracking-wider text-secondary-400">
        Consejos
      </p>
      <ul class="space-y-2.5">
        <li
          v-for="tip in TIPS"
          :key="tip"
          class="flex gap-2 text-adm-sm leading-relaxed text-secondary-500"
        >
          <span class="mt-2 size-1.5 shrink-0 rounded-full bg-primary-500" />
          {{ tip }}
        </li>
      </ul>
    </CardCore>
  </div>
</template>
