<script setup lang="ts">
import { computed } from "vue";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/es";
import { mdiShieldAlertOutline, mdiShieldCheckOutline } from "@mdi/js";
import { HeroCore } from "@/shared/components";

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
</script>

<template>
  <div
    class="flex flex-wrap items-center gap-3.5 rounded-adm-md border px-4 py-3.5"
    :class="
      stale
        ? 'border-amber-line bg-amber-soft'
        : 'border-success-line bg-success-soft'
    "
  >
    <span
      class="inline-flex size-11 shrink-0 items-center justify-center rounded-adm-md bg-surface-paper"
      :class="stale ? 'text-amber-deep' : 'text-success-DEFAULT'"
    >
      <HeroCore
        :path="stale ? mdiShieldAlertOutline : mdiShieldCheckOutline"
        class="size-6"
      />
    </span>
    <div class="min-w-0 flex-1 basis-48">
      <p
        class="text-adm-md font-semibold"
        :class="stale ? 'text-amber-deep' : 'text-success-deep'"
      >
        {{ stale ? "Conviene renovarla" : "Tu contraseña está al día" }}
      </p>
      <p class="mt-0.5 text-adm-sm text-secondary-600">
        {{
          changedAgo
            ? `Última actualización ${changedAgo}.`
            : "Aún no registramos un cambio de contraseña."
        }}
      </p>
    </div>
    <dl class="text-right">
      <dt
        class="font-mono text-adm-xs uppercase tracking-wider text-secondary-500"
      >
        Sesiones activas
      </dt>
      <dd class="text-adm-lg font-bold text-secondary-900">
        {{ sessionsCount }}
      </dd>
    </dl>
  </div>
</template>
