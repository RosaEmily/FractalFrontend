<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiCheck } from "@mdi/js";
import type { NotificationDTO } from "../../dto/classroom.dto";
import { AulaSpinner } from "../ui";
import { notificationIcon } from "../../utils/notification-route";
import { formatDate } from "../../utils/format";

defineProps<{
  notification: NotificationDTO;
  marking: string | null;
  /** Variante de la página completa: más aire y cuerpo en tamaño base. */
  roomy?: boolean;
}>();

defineEmits<{
  (e: "open", notification: NotificationDTO): void;
  (e: "toggle-read", notification: NotificationDTO): void;
}>();

const TONES: Record<string, string> = {
  accent: "bg-accent-soft text-primary-500",
  success: "bg-success-soft text-success-DEFAULT",
  warning: "bg-amber-soft text-amber-DEFAULT",
  danger: "bg-danger-soft text-danger-DEFAULT",
  info: "bg-info-soft text-info-DEFAULT",
};
</script>

<template>
  <!--
    ⚠️ La fila NO es un botón: lleva DOS acciones —abrir el aviso y
    marcarlo leído— y un `<button>` no puede anidar otro. Era lo que
    dejaba el círculo sin poder clicarse en la campana.
  -->
  <div
    class="flex w-full items-start gap-3 border-b border-line-soft last:border-0"
    :class="[
      roomy ? 'px-4.5 py-4' : 'px-4 py-3',
      notification.read ? '' : roomy ? 'bg-accent-soft/30' : 'bg-accent-soft/40',
    ]"
  >
    <button
      type="button"
      class="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
      @click="$emit('open', notification)"
    >
      <span
        class="size-8.5 shrink-0 rounded-adm-sm inline-flex items-center justify-center"
        :class="TONES[notification.tone] ?? (roomy ? TONES.accent : TONES.info)"
      >
        <HeroCore :path="notificationIcon(notification)" :class="roomy ? 'size-4.5' : 'size-4'" />
      </span>
      <div class="min-w-0 flex-1">
        <!-- Título y hora en la MISMA línea, como el diseño (jsx:65). -->
        <div class="flex items-baseline gap-2">
          <p
            class="min-w-0 flex-1 text-adm-md text-secondary-900"
            :class="notification.read ? 'font-semibold' : 'font-bold'"
          >
            {{ notification.title }}
          </p>
          <span
            class="shrink-0 font-mono text-adm-xs whitespace-nowrap text-secondary-400"
          >
            {{ formatDate(notification.at, true) }}
          </span>
        </div>
        <p
          v-if="notification.body"
          class="mt-1 leading-relaxed text-secondary-500"
          :class="roomy ? 'text-adm-base' : 'text-adm-sm'"
        >
          {{ notification.body }}
        </p>
        <!-- Categoría legible que manda el backend; sin ella no se pinta nada. -->
        <span
          v-if="notification.category"
          class="mt-1.5 inline-block font-mono text-adm-xs tracking-[0.04em] text-secondary-400 uppercase"
        >
          {{ notification.category }}
        </span>
      </div>
    </button>

    <!--
      El círculo se queda SIEMPRE, con check verde al leerse: es lo que
      distingue un aviso despachado de uno pendiente. Desapareciendo,
      la fila leída se veía idéntica a una sin tocar.
    -->
    <button
      type="button"
      class="relative mt-1.5 grid size-5 shrink-0 place-items-center rounded-pill border-[1.5px] transition-colors before:absolute before:-inset-2.5"
      :class="
        notification.read
          ? 'border-success-DEFAULT bg-success-DEFAULT'
          : 'cursor-pointer border-primary-500'
      "
      :disabled="notification.read"
      v-tooltip.top="notification.read ? 'Leída' : 'Marcar como leída'"
      :aria-label="notification.read ? 'Leída' : 'Marcar como leída'"
      @click="$emit('toggle-read', notification)"
    >
      <AulaSpinner
        v-if="marking === `${notification.entity_type}-${notification.entity_id}`"
        :size="11"
      />
      <HeroCore
        v-else-if="notification.read"
        :path="mdiCheck"
        class="size-3 text-white"
      />
    </button>
  </div>
</template>
