<script setup lang="ts">
/**
 * Contenido único de todos los diálogos de confirmación.
 *
 * El tono sale del botón de aceptar: `acceptProps.severity === "danger"` es una
 * acción destructiva (ícono rojo); cualquier otro caso es una advertencia
 * (ámbar). Rechazar va a la izquierda con contorno; aceptar a la derecha, llena
 * y roja si destruye. El foco inicial queda en rechazar (ver `useConfirmStore`).
 */
import { computed } from "vue";
import type { ConfirmationOptions } from "primevue/confirmationoptions";
import { mdiAlertOutline, mdiDeleteOutline } from "@mdi/js";
import HeroCore from "../hero/index.vue";
import ButtonCore from "../buttons/index.vue";

const props = defineProps<{
  message: ConfirmationOptions;
  accept: () => void;
  reject: () => void;
}>();

const danger = computed(
  () =>
    (props.message.acceptProps as { severity?: string } | undefined)
      ?.severity === "danger",
);
const acceptLabel = computed(() => props.message.acceptLabel ?? "Sí");
const rejectLabel = computed(() => props.message.rejectLabel ?? "No");
</script>

<template>
  <div class="flex flex-col gap-5 p-6">
    <div class="flex items-start gap-4">
      <span
        class="grid size-11 shrink-0 place-items-center rounded-full"
        :class="
          danger
            ? 'bg-danger-soft text-danger-DEFAULT'
            : 'bg-amber-soft text-amber-deep'
        "
      >
        <HeroCore
          :path="danger ? mdiDeleteOutline : mdiAlertOutline"
          size="22"
        />
      </span>
      <div class="min-w-0 space-y-1 pt-0.5">
        <h2
          class="font-display text-lg font-bold leading-snug text-secondary-900"
        >
          {{ message.header }}
        </h2>
        <p class="text-adm-base text-secondary-600">{{ message.message }}</p>
      </div>
    </div>

    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <ButtonCore
        class="sm:!w-auto"
        :label="rejectLabel"
        severity="secondary"
        variant="outlined"
        rounded
        @click="reject()"
      />
      <ButtonCore
        class="sm:!w-auto"
        :label="acceptLabel"
        :severity="danger ? 'danger' : undefined"
        rounded
        @click="accept()"
      />
    </div>
  </div>
</template>
