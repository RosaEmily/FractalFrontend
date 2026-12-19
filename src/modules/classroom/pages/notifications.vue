<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";

import { ButtonCore } from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import { useAsyncLoad } from "@/shared/composables/useAsyncLoad";
import studentService from "../services/student.service";
import teacherService from "../services/teacher.service";
import coordinatorService from "../services/coordinator.service";
import { useClassroomRole } from "../composables/useClassroomRole";
import type { NotificationDTO } from "../dto/classroom.dto";
import {
  AulaEmpty,
  AulaNotice,
  AulaPageHeader,
  AulaSkeleton,
} from "../components/ui";
import NotificationList from "../components/notification/notification-list.vue";
import NotificationTabs, {
  type NotificationTab,
} from "../components/notification/notification-tabs.vue";
import {
  notificationTarget,
  type NotificationAudience,
} from "../utils/notification-route";

/**
 * Los tres roles tienen avisos, cada uno con su endpoint. Misma resolución que
 * en la campana (`notification-bell.vue`): el contrato es idéntico, solo
 * cambia de dónde vienen.
 */
const { isStudent, isTeacher } = useClassroomRole();

const fetchNotifications = (onlyUnread = false) => {
  if (isStudent.value) return studentService.notifications(onlyUnread);
  if (isTeacher.value) return teacherService.notifications(onlyUnread);

  return coordinatorService.notifications(onlyUnread);
};

/** Marca leídos contra el endpoint del rol. Los tres lo tienen. */
const markRead = (list?: NotificationDTO[]) => {
  if (isStudent.value) return studentService.readNotifications(list);
  if (isTeacher.value) return teacherService.readNotifications(list);

  return coordinatorService.readNotifications(list);
};

/**
 * Página completa de avisos. Es el "Ver todas" del panel de la campana
 * (`notification-bell.vue`), que solo muestra los últimos.
 */
const router = useRouter();

const tab = ref<NotificationTab>("all");

// Cancelada por una petición idéntica (la campana): llega por esa otra.
const {
  data,
  loading,
  failed: loadFailed,
  run: load,
} = useAsyncLoad(() => fetchNotifications(tab.value === "unread"), {
  showAlert: false,
});

const items = computed(() => data.value?.items ?? []);
/** Conteo de sin leer que entrega la API (sobre el total, no sobre la lista). */
const unread = computed(() => data.value?.unread ?? 0);

/**
 * Marca UNA notificación como leída sin navegar.
 *
 * El diseño pone un círculo por fila (notify.jsx:72): revisar la lista y
 * despacharla es una acción distinta de abrir el aviso, y obligar a entrar en
 * cada uno para silenciarlo sería peor.
 */
const marking = ref<string | null>(null);

const toggleRead = async (notification: NotificationDTO) => {
  if (notification.read) return;

  const key = `${notification.entity_type}-${notification.entity_id}`;
  marking.value = key;
  await safeRequest(() => markRead([notification]), { showAlert: false });
  marking.value = null;
  await load();
};

const markAll = async () => {
  if (!unread.value) return;
  await safeRequest(() => markRead(), {
    showAlert: false,
  });
  await load();
};

/** Qué mapa de destinos aplica. Mismo helper que usa la campana. */
const audience = computed<NotificationAudience>(() =>
  isStudent.value ? "student" : isTeacher.value ? "teacher" : "coordinator",
);

const goTo = async (notification: NotificationDTO) => {
  if (!notification.read) {
    await safeRequest(() => markRead([notification]), {
      showAlert: false,
    });
    await load();
  }

  const target = notificationTarget(notification, audience.value);

  if (target) router.push(target);
};

onMounted(load);
watch(tab, load);
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="AVISOS"
      title="Notificaciones"
      sub="Cada aviso apunta a su registro de origen: una clase creada, una asistencia marcada, una nota registrada, un acta cerrada, un pago confirmado."
    >
      <template #actions>
        <!--
          `soft` del diseño (notify.jsx:130), no `outlined`: relleno tenue del
          acento. La misma variante del botón "Editar" del perfil y de "Marcar
          como dictada" — vive en `styles/buttons.css` como `.v3-btn-soft`.
        -->
        <ButtonCore
          class="!w-auto v3-btn-soft"
          size="small"
          label="Marcar todas como leídas"
          :disabled="!unread"
          @click="markAll"
        />
      </template>
    </AulaPageHeader>

    <NotificationTabs
      v-model="tab"
      :total="loading ? null : items.length"
      :unread="loading ? null : unread"
    />

    <!-- Orden del diseño: carga → vacío → datos. -->
    <AulaSkeleton v-if="loading" kind="table" :rows="6" />

    <!--
      El texto del vacío depende del filtro: "no tienes avisos sin leer" dice
      algo muy distinto de "aún no tienes avisos".
    -->
    <AulaEmpty
      v-else-if="loadFailed"
      title="No pudimos cargar tus avisos"
      sub="Revisa tu conexión e inténtalo de nuevo."
    >
      <button type="button" class="text-adm-base font-semibold text-primary-500 underline cursor-pointer" @click="load()">
        Reintentar
      </button>
    </AulaEmpty>

    <AulaEmpty
      v-else-if="!items.length"
      :title="
        tab === 'unread' ? 'No tienes avisos sin leer' : 'Aún no tienes avisos'
      "
      :sub="
        tab === 'unread'
          ? 'Estás al día con todo.'
          : 'Te avisamos cuando haya una nota nueva, un material o un certificado listo.'
      "
    />

    <NotificationList
      v-else
      :items="items"
      :marking="marking"
      @open="goTo"
      @toggle-read="toggleRead"
    />

    <AulaNotice v-if="!loading && !loadFailed" tone="info" class="mt-4">
      Los avisos se derivan de tus cursos: solo se guarda si los leíste, no el
      aviso en sí. Por eso aparecen y desaparecen con tu avance.
    </AulaNotice>
  </div>
</template>
