import { ref, watch } from "vue";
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

  /**
   * Carga los contadores del rol activo.
   *
   * ⚠️ Se vuelve a llamar al CAMBIAR DE VISTA, no solo al montar: cada rol tiene
   * los suyos y el shell no se desmonta al cambiar, así que sin esto el badge del
   * rol anterior se quedaría pegado en el menú del nuevo.
   */
  const loadBadges = async () => {
    badges.value = {};

    if (activeRole.value === "COORDINATOR") {
      const { data } = await safeRequest(() => coordinatorService.attention(), {
        showAlert: false,
      });
      badges.value = { attention: (data ?? []).length };
      return;
    }

    if (activeRole.value === "TEACHER") {
      /*
       * Notas por registrar: celdas vacías en los cursos en marcha. Solo se
       * consultan esos — un curso cerrado ya no tiene nada que cargar.
       */
      const { data: courses } = await safeRequest(
        () => teacherService.courses(),
        { showAlert: false },
      );

      const active = (courses ?? []).filter((c) => c.state === "in_progress");
      const books = await Promise.all(
        active.map((c) =>
          safeRequest(() => teacherService.gradebook(c.id), {
            showAlert: false,
          }),
        ),
      );

      badges.value = {
        grading: books.reduce(
          (total, { data }) =>
            total +
            (data?.students ?? []).reduce(
              (sum, student) =>
                sum + student.scores.filter((x) => x.score === null).length,
              0,
            ),
          0,
        ),
      };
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
