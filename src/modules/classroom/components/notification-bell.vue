<script setup lang="ts">
import { ref } from "vue";
import { HeroCore } from "@/shared/components";
import { mdiBellOutline } from "@mdi/js";
import { useNotificationGroups } from "../composables/useNotificationGroups";
import { useNotificationBell } from "../composables/useNotificationBell";
import { AulaBar, AulaPill } from "./ui";
import NotificationGroupHeader from "./notification/notification-group-header.vue";
import NotificationItem from "./notification/notification-item.vue";

const bellRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);

const {
  open,
  items,
  loading,
  unread,
  marking,
  toggleRead,
  markAll,
  goTo,
  goToAll,
} = useNotificationBell(bellRef, panelRef);

const groups = useNotificationGroups(items);
</script>

<template>
  <div class="relative">
    <button
      ref="bellRef"
      type="button"
      class="relative size-9.5 rounded-pill inline-flex items-center justify-center border cursor-pointer transition-colors"
      :class="
        open
          ? 'border-primary-500 bg-accent-soft'
          : 'border-line bg-surface-paper'
      "
      aria-label="Notificaciones"
      @click="open = !open"
    >
      <HeroCore
        :path="mdiBellOutline"
        class="size-4.5"
        :class="open ? 'text-primary-500' : 'text-secondary-500'"
      />
      <!-- El borde blanco separa el contador del icono -->
      <span
        v-if="unread"
        class="absolute -top-1 -right-1 min-w-4.5 h-4.5 px-1 rounded-pill bg-primary-500 text-white font-mono text-adm-xs font-bold inline-flex items-center justify-center border-2 border-surface-paper"
      >
        {{ unread }}
      </span>
    </button>

    <transition name="fade-scale">
      <div
        v-if="open"
        ref="panelRef"
        class="absolute right-0 top-12 w-100 max-w-[calc(100vw-2rem)] max-md:fixed max-md:inset-x-4 max-md:top-16 max-md:w-auto max-md:max-w-none bg-surface-paper border border-line rounded-adm-lg shadow-lg z-9999 overflow-hidden"
      >
        <div class="flex items-center gap-2.5 px-4 py-3.5">
          <span
            class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight"
          >
            Notificaciones
          </span>
          <AulaPill v-if="unread" tone="accent" size="sm">
            {{ unread }} sin leer
          </AulaPill>
          <button
            v-if="unread"
            type="button"
            class="ml-auto text-adm-sm font-semibold text-primary-600 cursor-pointer"
            @click="markAll"
          >
            Marcar todas
          </button>
        </div>

        <div class="max-h-105 overflow-y-auto border-t border-line-soft">
          <div v-if="loading" class="px-4 py-3 space-y-3">
            <div v-for="n in 3" :key="n" class="flex items-start gap-3">
              <AulaBar :w="32" :h="32" :r="8" />
              <span class="flex-1 min-w-0">
                <AulaBar w="70%" :h="12" />
                <AulaBar w="45%" :h="9" class="mt-2" />
              </span>
            </div>
          </div>

          <section v-for="group in groups" :key="group.label">
            <NotificationGroupHeader
              class="sticky top-0 z-10 border-y border-line-soft bg-surface-cream px-4 py-1.5"
              :label="group.label"
              :total="group.items.length"
              :unread="group.unread"
            />
            <NotificationItem
              v-for="notification in group.items"
              :key="`${notification.entity_type}-${notification.entity_id}`"
              :notification="notification"
              :marking="marking"
              @open="goTo"
              @toggle-read="toggleRead"
            />
          </section>

          <p
            v-if="!loading && !items.length"
            class="text-adm-base text-secondary-500 px-4 py-6 text-center"
          >
            No tienes avisos por ahora.
          </p>
        </div>

        <!--
          Pie del panel: el panel solo muestra los últimos avisos, la página
          completa tiene los tabs Todas / Sin leer.
        -->
        <button
          type="button"
          class="w-full cursor-pointer border-t border-line bg-surface-cream py-3.5 text-center text-adm-sm font-semibold text-primary-600"
          @click="goToAll"
        >
          Ver todas las notificaciones
        </button>
      </div>
    </transition>
  </div>
</template>

<style scoped src="./notification-bell.css"></style>
