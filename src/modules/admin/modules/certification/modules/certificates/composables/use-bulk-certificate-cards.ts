import { onMounted, ref } from "vue";
import { FilterMatchMode } from "@primevue/core/api";
import { safeRequest } from "@/shared/utils/request";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import offerService from "@/modules/admin/modules/catalog/modules/offers/services/offer.service";
import finalGradeService from "@/modules/admin/modules/evaluations/modules/final-grades/services/final-grade.service";
import templateService from "../../templates/services/template.service";

/**
 * Emisión MASIVA de certificados: se elige una cohorte y se listan todos sus
 * cursos, cada uno con SU plantilla y SU fecha de emisión.
 *
 * Plantilla y fecha son por curso, no globales: un curso puede certificarse
 * "con Mención" y otro con la estándar, y las fechas de cierre no coinciden.
 *
 * Solo se listan alumnos con nota final APROBATORIA. El servidor lo revalida:
 * este filtro es comodidad, no la regla.
 */
export interface StudentRow {
  enrollmentCourseId: number;
  studentName: string;
  score: number | null;
  include: boolean;
}

export interface CourseCard {
  courseName: string;
  templateId: number | null;
  issuedDate: string | null;
  students: StudentRow[];
}

/** Carga de cursos, aprobados y plantillas para la emisión masiva. */
export function useBulkCertificateCards() {
  const offerId = ref<number | null>(null);
  const offerName = ref<string>("");
  const cards = ref<CourseCard[]>([]);
  const loading = ref(false);
  const loadError = ref(false);
  const latest = useLatestRequest();

  /*
   * Las plantillas se piden una sola vez para todas las tarjetas: un `service`
   * por tarjeta lanzaba N peticiones idénticas y cada una abortaba a la anterior.
   */
  const templates = ref<Awaited<ReturnType<typeof templateService.all>>>([]);
  onMounted(async () => {
    const { data } = await safeRequest(
      () => templateService.all({ status: 1 }),
      {
        showAlert: false,
      },
    );
    templates.value = data ?? [];
  });

  const onOfferChange = async () => {
    const isCurrent = latest.begin();
    cards.value = [];
    loadError.value = false;
    loading.value = false;
    offerName.value = "";
    if (!offerId.value) return;

    loading.value = true;
    const [offerRes, gradesRes] = await Promise.all([
      safeRequest(() => offerService.edit(offerId.value as number), {
        showAlert: false,
      }),
      // Las notas finales aprobadas de toda la cohorte, en una sola petición.
      safeRequest(
        () =>
          finalGradeService.all({
            filters: {
              approved: { value: 1, matchMode: FilterMatchMode.EQUALS },
              status: { value: 1, matchMode: FilterMatchMode.EQUALS },
            },
          }),
        { showAlert: false },
      ),
    ]);
    if (!isCurrent()) return;
    loading.value = false;

    if (!offerRes.status || !gradesRes.status) {
      loadError.value = true;
      return;
    }

    offerName.value = offerRes.data?.name ?? "";
    const grades = gradesRes.data ?? [];

    cards.value = (offerRes.data?.courseItems ?? []).map((item) => ({
      courseName: item.name,
      templateId: null,
      issuedDate: null,
      /*
       * `final_grades` no expone `offer_course_id`, así que el cruce se hace por
       * nombre de curso + nombre del programa, que es lo que el Resource sí
       * resuelve. Si algún día expone el id, cambiar por él.
       */
      students: grades
        .filter(
          (g) =>
            g.courseName === item.name && g.offerName === offerRes.data?.name,
        )
        .map((g) => ({
          enrollmentCourseId: g.enrollmentCourseId,
          studentName: g.studentName ?? "—",
          score: g.finalScore,
          include: true,
        })),
    }));
  };

  const selectedOf = (card: CourseCard) =>
    card.students.filter((s) => s.include);

  return {
    offerId,
    offerName,
    cards,
    loading,
    loadError,
    templates,
    onOfferChange,
    selectedOf,
  };
}
