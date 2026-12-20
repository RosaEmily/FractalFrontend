<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiCheck } from "@mdi/js";
import type { NotificationDTO } from "../../dto/classroom.dto";
import { AulaSpinner } from "../ui";
import { notificationIcon } from "../../utils/notification-route";
import { todayLima } from "@/shared/utils/lima-date";
import { formatDate, relativeDay } from "../../utils/format";

const today = todayLima();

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
    class="flex w-full items-start gap-3 border-b border-line-soft transition-colors last:border-0 hover:bg-surface-cream/60"
    :class="[
      roomy ? 'px-4.5 py-4' : 'px-4 py-3',
      notification.read
        ? ''
        : roomy
          ? 'bg-accent-soft/30'
          : 'bg-accent-soft/40',
    ]"
  >
    <button
      type="button"
      class="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
      @click="$emit('open', notification)"
    >
      <span
        class="relative size-8.5 shrink-0 rounded-adm-sm inline-flex items-center justify-center"
        :class="TONES[notification.tone] ?? (roomy ? TONES.accent : TONES.info)"
      >
        <HeroCore
          :path="notificationIcon(notification)"
          :class="roomy ? 'size-4.5' : 'size-4'"
        />
        <span
          v-if="!notification.read"
          class="absolute -top-1 -left-1 size-2.5 rounded-pill border-2 border-surface-paper bg-primary-500"
          aria-hidden="true"
        />
      </span>
      <div class="min-w-0 flex-1">
        <!-- Título y fecha relativa en la misma línea. -->
        <div class="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
          <p
            class="min-w-0 flex-1 text-adm-md"
            :class="
              notification.read
                ? 'font-semibold text-secondary-500'
                : 'font-bold text-secondary-900'
            "
          >
            {{ notification.title }}
          </p>
          <time
            class="order-last mt-0.5 shrink-0 text-adm-xs whitespace-nowrap text-secondary-400 sm:order-none sm:mt-0"
            :datetime="notification.at ?? undefined"
            v-tooltip.top="formatDate(notification.at, true)"
          >
            {{ relativeDay(notification.at, today) }}
          </time>
        </div>
        <p
          v-if="notification.body"
          class="mt-1 leading-relaxed text-secondary-500"
          :class="roomy ? 'text-adm-base' : 'text-adm-sm'"
        >
          {{ notification.body }}
        </p>
      </div>
    </button>

    <!--
      Acción explícita: texto "Marcar leída" mientras está pendiente y "Leída"
      (sin acción) después. En el panel compacto va solo el icono.
    -->
    <span
      v-if="notification.read"
      class="mt-0.5 inline-flex shrink-0 items-center gap-1 text-adm-xs font-semibold text-success-DEFAULT"
      :class="{ 'sm:w-28 sm:justify-end sm:pr-2': roomy }"
    >
      <HeroCore :path="mdiCheck" class="size-3.5" />
      <span v-if="roomy" class="hidden sm:inline">Leída</span>
    </span>
    <button
      v-else
      type="button"
      class="mt-0.5 inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-pill border border-line px-2.5 py-1 max-md:min-h-11 text-adm-xs font-semibold text-primary-600 transition-colors hover:border-primary-500 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-primary-500"
      :class="{ 'sm:w-28': roomy }"
      v-tooltip.top="'Marcar como leída'"
      aria-label="Marcar como leída"
      @click="$emit('toggle-read', notification)"
    >
      <AulaSpinner
        v-if="
          marking === `${notification.entity_type}-${notification.entity_id}`
        "
        :size="11"
      />
      <HeroCore v-else :path="mdiCheck" class="size-3.5" />
      <span v-if="roomy" class="hidden sm:inline">Marcar leída</span>
    </button>
  </div>
</template>
