<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/es";
import { HeroCore } from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import profileService from "@/modules/admin/modules/profile/services/profile.service";
import type { Session } from "@/modules/admin/modules/profile/models/profile.model";
import {
  mdiClockOutline,
  mdiMapMarkerOutline,
  mdiShieldCheckOutline,
} from "@mdi/js";
import { AulaBar, AulaCard, AulaPill, AulaSkeleton } from "./ui";

dayjs.extend(relativeTime);

/** Sesiones activas del aula: cupo en segmentos y una tarjeta por equipo. */
const props = defineProps<{ maxSessions?: number }>();
const emit = defineEmits<{ loaded: [Session[]] }>();

const toastStore = useToastStore();

const sessions = ref<Session[]>([]);
const loading = ref(true);
const revoking = ref<number | null>(null);

const load = async () => {
  loading.value = true;
  const { data } = await safeRequest(() => profileService.sessions(), {
    showAlert: false,
  });
  sessions.value = data ?? [];
  loading.value = false;
  emit("loaded", sessions.value);
};

const revoke = async (session: Session) => {
  revoking.value = session.id;
  const { error } = await safeRequest(() =>
    profileService.revokeSession(session.id),
  );
  revoking.value = null;

  if (error) return;

  toastStore.showToastSuccess({ detail: "Sesión cerrada" });
  await load();
};

/** «Chrome en Linux»: legible, en vez del user-agent crudo («Mozilla/5.0 (X11…»). */
const deviceName = (session: Session) =>
  session.browser && session.os
    ? `${session.browser} en ${session.os}`
    : (session.browser ?? session.device_info ?? "Equipo desconocido");

/** «hace 5 minutos»; la fecha exacta queda en el tooltip. */
const lastSeen = (session: Session) =>
  dayjs(session.last_activity).locale("es").fromNow();

const full = computed(() => sessions.value.length >= (props.maxSessions ?? 1));

/** `3 de 4 sesiones en uso` — el aviso que encabeza la tabla. */
const usage = computed(
  () => `${sessions.value.length} de ${props.maxSessions ?? 1} sesiones en uso`,
);

onMounted(load);

defineExpose({ load });
</script>

<template>
  <div class="grid items-start gap-5 xl:grid-cols-[18.5rem_minmax(0,1fr)]">
    <!-- Cupo: cifra grande + medidor; sin tono de alarma salvo que importe -->
    <aside class="flex flex-col gap-4 lg:sticky lg:top-24">
      <AulaCard pad="lg">
        <div class="flex items-center justify-between gap-2">
          <span
            class="font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
          >
            Cupo de sesiones
          </span>
          <AulaPill
            v-if="!loading"
            :tone="full ? 'warning' : 'success'"
            size="sm"
          >
            {{ full ? "Completo" : "Disponible" }}
          </AulaPill>
        </div>

        <p class="mt-3 font-display text-secondary-900">
          <AulaBar v-if="loading" :w="88" :h="44" />
          <template v-else>
            <span class="text-5xl font-bold leading-none">{{
              sessions.length
            }}</span>
            <span class="ml-1 text-adm-lg font-semibold text-secondary-400">
              / {{ maxSessions ?? 1 }}
            </span>
          </template>
        </p>
        <p v-if="loading" class="mt-3"><AulaBar w="60%" :h="10" /></p>
        <p v-else class="mt-1 text-adm-sm text-secondary-500">
          {{
            (maxSessions ?? 1) === 1
              ? "equipo con sesión abierta"
              : "equipos con sesión abierta"
          }}
        </p>

        <div class="mt-4 flex gap-1.5" role="img" :aria-label="usage">
          <span
            v-for="n in maxSessions ?? 1"
            :key="n"
            class="h-2 min-w-0 flex-1 rounded-pill"
            :class="
              loading
                ? 'bg-line'
                : n <= sessions.length
                  ? full
                    ? 'bg-amber-DEFAULT'
                    : 'bg-primary-500'
                  : 'bg-line'
            "
          />
        </div>

        <p v-if="loading" class="mt-4"><AulaBar w="85%" :h="10" /></p>
        <p v-else class="mt-4 text-adm-sm leading-relaxed text-secondary-500">
          <template v-if="full">
            Para entrar desde otro equipo, primero cierra uno de los activos.
          </template>
          <template v-else>
            Puedes abrir sesión en
            {{ (maxSessions ?? 1) - sessions.length }} equipo{{
              (maxSessions ?? 1) - sessions.length === 1 ? "" : "s"
            }}
            más.
          </template>
        </p>
      </AulaCard>

      <div
        class="flex gap-3 rounded-adm-lg border border-line bg-surface-sand p-4"
      >
        <HeroCore
          :path="mdiShieldCheckOutline"
          class="mt-0.5 size-5 shrink-0 text-secondary-500"
        />
        <p class="text-adm-sm leading-relaxed text-secondary-500">
          Si no reconoces un equipo, ciérralo y cambia tu contraseña desde tu
          perfil.
        </p>
      </div>
    </aside>

    <section class="min-w-0">
      <h2 class="mb-3 font-display text-adm-md font-bold text-secondary-900">
        Equipos conectados
      </h2>

      <AulaSkeleton v-if="loading" kind="table" :rows="3" />

      <ul v-else class="flex flex-col gap-3">
        <li
          v-for="session in sessions"
          :key="session.id"
          class="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-adm-lg border bg-surface-paper p-4 shadow-sm"
          :class="
            session.is_current ? 'border-success-DEFAULT/40' : 'border-line'
          "
        >
          <span
            class="inline-flex size-12 shrink-0 items-center justify-center rounded-adm-md"
            :class="
              session.is_current
                ? 'bg-success-soft text-success-DEFAULT'
                : 'bg-surface-sand text-secondary-500'
            "
          >
            <HeroCore :path="session.icon" class="size-6" />
          </span>

          <div class="min-w-0 flex-1 basis-56">
            <div class="flex flex-wrap items-center gap-2">
              <p
                class="truncate text-adm-md font-semibold text-secondary-900"
                v-tooltip.top="session.device_info ?? undefined"
              >
                {{ deviceName(session) }}
              </p>
              <AulaPill v-if="session.is_current" tone="success" size="sm"
                >Este equipo</AulaPill
              >
            </div>
            <dl
              class="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-adm-sm text-secondary-500"
            >
              <div class="flex items-center gap-1.5">
                <dt class="sr-only">Ubicación</dt>
                <HeroCore
                  :path="mdiMapMarkerOutline"
                  class="size-4 text-secondary-400"
                />
                <dd>
                  {{ session.location || "Ubicación desconocida" }}
                  <span class="ml-1 font-mono text-adm-xs text-secondary-400">{{
                    session.ip_address ?? ""
                  }}</span>
                </dd>
              </div>
              <div
                class="flex items-center gap-1.5"
                v-tooltip.top="
                  dayjs(session.last_activity).format('DD/MM/YYYY HH:mm')
                "
              >
                <dt class="sr-only">Última actividad</dt>
                <HeroCore
                  :path="mdiClockOutline"
                  class="size-4 text-secondary-400"
                />
                <dd>
                  {{
                    session.is_current
                      ? "Activa ahora"
                      : "Hace " + lastSeen(session).replace(/^hace /, "")
                  }}
                </dd>
              </div>
            </dl>
          </div>

          <button
            v-if="!session.is_current"
            type="button"
            class="cursor-pointer rounded-pill border border-line px-3.5 py-1.5 text-adm-sm font-semibold text-primary-600 transition-colors hover:border-primary-500/40 hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="revoking === session.id"
            :aria-label="`Cerrar la sesión de ${deviceName(session)}`"
            @click="revoke(session)"
          >
            {{ revoking === session.id ? "Cerrando…" : "Cerrar sesión" }}
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
