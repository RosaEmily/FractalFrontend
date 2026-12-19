import { ref, watch } from "vue";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { safeRequest } from "@/shared/utils/request";
import coordinatorService from "../services/coordinator.service";
import teacherService from "../services/teacher.service";
import { useClassroomRole } from "./useClassroomRole";

/**
 * Contadores del menú. Se cargan una vez al montar el shell: son un resumen,
 * no necesitan refrescarse en cada navegación.
 */
export function useClassroomBadges() {
  const { activeRole } = useClassroomRole();
  const badges = ref<Record<string, number>>({});
  const latest = useLatestRequest();

  /**
   * Carga los contadores del rol activo.
   *
   * ⚠️ Se vuelve a llamar al CAMBIAR DE VISTA, no solo al montar: cada rol tiene
   * los suyos y el shell no se desmonta al cambiar, así que sin esto el badge del
   * rol anterior se quedaría pegado en el menú del nuevo.
   */
  const loadBadges = async () => {
    const isCurrent = latest.begin();
    badges.value = {};

    if (activeRole.value === "COORDINATOR") {
      const { data } = await safeRequest(
        () => coordinatorService.attention("academic"),
        {
          showAlert: false,
        },
      );
      // Si fue cancelada por la misma consulta de la página, `data` es null y
      // no hay que pintar un 0 falso; la página ya trae el dato.
      if (!isCurrent() || !data) return;
      badges.value = { attention: (data ?? []).length };
      return;
    }

    if (activeRole.value === "TEACHER") {
      // Notas por registrar en los cursos en marcha: la API ya las suma.
      const { data } = await safeRequest(
        () => teacherService.coursesOverview(),
        { showAlert: false },
      );

      if (!isCurrent() || !data) return;
      badges.value = { grading: data?.summary.pending_scores ?? 0 };
    }
  };

  /*
   * Se observa el rol activo en vez de llamar a mano en cada punto: el cambio de
   * vista puede venir del menú, pero TAMBIÉN del guard cuando se abre un enlace
   * directo a una pantalla del otro rol. `immediate` cubre el montaje.
   */
  watch(activeRole, loadBadges, { immediate: true });

  return { badges };
}
