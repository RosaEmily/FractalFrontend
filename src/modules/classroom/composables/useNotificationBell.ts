import { ErrorCode } from "@/shared/constants/error-code";
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type Ref,
} from "vue";
import { useRouter } from "vue-router";
import { useClickOutsideMulti } from "@/shared/composables/useClickOutside";
import { safeRequest } from "@/shared/utils/request";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import studentService from "../services/student.service";
import teacherService from "../services/teacher.service";
import coordinatorService from "../services/coordinator.service";
import { useClassroomRole } from "./useClassroomRole";
import type { NotificationDTO } from "../dto/classroom.dto";
import {
  notificationTarget,
  type NotificationAudience,
} from "../utils/notification-route";

/** `bellRef` y `panelRef` son los refs de plantilla del botón y del panel. */
export function useNotificationBell(
  bellRef: Ref<HTMLElement | null>,
  panelRef: Ref<HTMLElement | null>,
) {
  const router = useRouter();

  /**
   * Los TRES roles tienen avisos, cada uno con su endpoint:
   * `classroom/me/*` (alumno), `classroom/teacher/*` y `dashboard/*`
   * (coordinación, porque COORDINATOR no tiene endpoints propios en Classroom).
   *
   * Todos derivan sus avisos de las tablas reales y comparten la tabla
   * `notifications` solo para registrar lo leído, así que el contrato es el
   * mismo y el panel no cambia según quién mire.
   */
  const { isStudent, isTeacher } = useClassroomRole();

  /** Qué mapa de destinos aplica. */
  const audience = computed<NotificationAudience>(() =>
    isStudent.value ? "student" : isTeacher.value ? "teacher" : "coordinator",
  );

  const open = ref(false);
  const items = ref<NotificationDTO[]>([]);
  const loading = ref(false);

  useClickOutsideMulti([bellRef, panelRef], () => (open.value = false));

  /** Conteo de sin leer: lo entrega la API, no se cuenta sobre la lista. */
  const unread = ref(0);

  /** El servicio del rol activo. */
  const fetchNotifications = () => {
    if (isStudent.value) return studentService.notifications();
    if (isTeacher.value) return teacherService.notifications();

    return coordinatorService.notifications();
  };

  const latest = useLatestRequest();

  const load = async () => {
    const isCurrent = latest.begin();
    loading.value = true;
    const { data, error } = await safeRequest(fetchNotifications, {
      showAlert: false,
    });
    if (!isCurrent()) return;

    // Cancelada por una petición idéntica de otra pantalla (esa es la que se
    // pinta): sin soltar el loading, la campana quedaría cargando sin fin.
    if (error?.code === ErrorCode.REQUEST_CANCELLED) {
      loading.value = false;
      return;
    }
    // Si falla se conserva lo último que se mostró en vez de vaciar el panel.
    if (data) {
      items.value = data.items ?? [];
      unread.value = data.unread ?? 0;
    }
    loading.value = false;
  };

  /**
   * Marca UNA como leída sin navegar.
   *
   * Revisar la bandeja y despacharla es una acción distinta de abrir el aviso:
   * obligar a entrar en cada uno para silenciarlo sería peor.
   */
  const marking = ref<string | null>(null);

  const toggleRead = async (notification: NotificationDTO) => {
    if (notification.read) return;

    marking.value = `${notification.entity_type}-${notification.entity_id}`;
    await safeRequest(() => markRead([notification]), { showAlert: false });
    marking.value = null;
    await load();
  };

  const markAll = async () => {
    if (!unread.value) return;

    await safeRequest(() => markRead(), { showAlert: false });
    await load();
  };

  /** Marca leídos contra el endpoint del rol. Los tres lo tienen. */
  const markRead = (list?: NotificationDTO[]) => {
    if (isStudent.value) return studentService.readNotifications(list);
    if (isTeacher.value) return teacherService.readNotifications(list);

    return coordinatorService.readNotifications(list);
  };

  /**
   * Cada aviso lleva la ruta a la que pertenece. Se marca leído solo ese, no
   * todos: abrir uno no significa haber visto el resto.
   */
  const goTo = async (notification: NotificationDTO) => {
    open.value = false;

    if (!notification.read) {
      await safeRequest(() => markRead([notification]), {
        showAlert: false,
      });
      await load();
    }

    const target = notificationTarget(notification, audience.value);

    if (target) router.push(target);
  };

  /** Abre la página completa de avisos y cierra el panel. */
  const goToAll = () => {
    open.value = false;
    router.push({ name: "classroom-notifications" });
  };

  onMounted(load);
  onBeforeUnmount(latest.cancel);

  // El layout no se desmonta al cambiar de vista: los avisos son del rol activo.
  watch(audience, () => {
    items.value = [];
    unread.value = 0;
    load();
  });

  // Sin polling: se refresca al abrir el panel, que es cuando se mira.
  watch(open, (isOpen) => {
    if (isOpen) load();
  });

  return {
    open,
    items,
    loading,
    unread,
    marking,
    toggleRead,
    markAll,
    goTo,
    goToAll,
  };
}
