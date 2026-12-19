/**
 * Editar programa: mismo diseño que el alta (`create.vue`) — pasos Origen,
 * Datos de la cohorte, Calendario y Cursos, con el resumen fijo a la derecha.
 *
 * Diferencias con el alta, todas para no pisar lo que ya está guardado:
 * - el ORIGEN no se cambia: cambiarlo reemplazaría los cursos con su trabajo;
 * - nombre y prefijo NO se recalculan solos;
 * - la matrícula guardada se respeta hasta que se toque el inicio de clases o
 *   los días de anticipación;
 * - las fechas de los cursos se recalculan en cascada solo cuando se edita algo
 *   que las mueve (inicio, duración, horarios, orden), no al abrir;
 * - las reglas de negocio (solapes, pasado, matrícula) las valida la API, que no
 *   exige "futuro" a los cursos cuyo inicio no cambia: un programa en curso
 *   debe poder editarse;
 * - fechas, matrícula sugerida y resumen los calcula la API (`useOfferPlan`);
 * - la imagen viaja solo si se elige una nueva: mandar `null` la borraba.
 */
import type { OfferFormFields } from "../utils/offer-form-schema";
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";

import { useOfferLookups } from "./useOfferLookups";
import { useOfferPlan } from "./useOfferPlan";
import offerService, { toCourseItems } from "../services/offer.service";
import { parseDay } from "../utils/offer-form";
import {
  classStartProblemOf,
  courseProblemsOf,
  serverErrorsOf,
  type ServerErrors,
} from "../utils/server-problems";

import type { OfferCourseItem } from "../models/offer.model";

export function useOfferUpdateForm() {
  type Fields = OfferFormFields;

  const route = useRoute();
  const identifier = String(route.params.id);

  const { teachers, learningPaths, currencies, load, currencySymbol } = useOfferLookups();
  const courseItems = ref<OfferCourseItem[]>([]);

  const loadingData = ref(true);
  const loadFailed = ref(false);
  const isLearningPath = ref(false);
  const learningPathId = ref<number | null>(null);

  /** Imagen guardada; `image` solo si el admin elige una nueva. */
  const currentImage = ref<string | null>(null);
  const image = ref<File | null>(null);
  const advancedOpen = ref(false);

  /** Errores 422 del último intento de guardar. */
  const serverErrors = ref<ServerErrors>({});

  /* ─── Calendario ────────────────────────────────────────────────────────── */

  const classStart = ref<string | null>(null);

  const enrollmentDaysBefore = ref(21);
  const enrollmentDaysOpen = ref(false);
  /** Se tocó algo que redefine la matrícula: desde ahí se calcula como al crear. */
  const enrollmentDirty = ref(false);

  const { plan, recalc: recalcPlan, refreshSummary } = useOfferPlan({
    items: courseItems,
    classStart,
    sequential: isLearningPath,
    daysBefore: enrollmentDaysBefore,
  });

  const initialValues = ref({
    name: null as string | null,
    prefix: null as string | null,
    type: null as string | null,
    learning_path_id: null as number | null,
    enrollment_start_date: null as string | null,
    enrollment_end_date: null as string | null,
    min_students: null as number | null,
    max_students: null as number | null,
    price: null as number | null,
    currency_id: null as number | null,
  });

  /** Nombre del origen (línea o curso), solo para la tarjeta del paso 1. */
  const originName = computed(() => {
    if (!isLearningPath.value) return courseItems.value[0]?.name ?? "";
    return learningPaths.value.find((path) => path.id === learningPathId.value)?.name ?? "";
  });

  const recalc = async (fields: Fields) => {
    serverErrors.value = {};
    const result = await recalcPlan();
    if (!result || !enrollmentDirty.value || !classStart.value) return;
    fields.enrollment_start_date!.value = result.enrollment?.startDate ?? null;
    fields.enrollment_end_date!.value = result.enrollment?.endDate ?? null;
  };

  const onField = (key: string, value: unknown, fields: Fields) => {
    fields[key]!.value = value;
  };

  const onClassStart = (value: unknown, fields: Fields) => {
    classStart.value = typeof value === "string" && value ? value.slice(0, 10) : null;
    enrollmentDirty.value = true;
    recalc(fields);
  };

  const onDaysBefore = (value: unknown, fields: Fields) => {
    enrollmentDaysBefore.value = Number(value) || 0;
    enrollmentDirty.value = true;
    recalc(fields);
  };

  /* ─── Validación (la hace la API) ───────────────────────────────────────── */

  const courseProblems = computed<string[]>(() => courseProblemsOf(serverErrors.value));
  const classStartError = computed(() => classStartProblemOf(serverErrors.value));

  const onSubmit = async (body: Record<string, unknown>) => {
    serverErrors.value = {};
    try {
      return await offerService.update(identifier, {
        ...body,
        ...(image.value ? { image_url: image.value } : {}),
        courses: toCourseItems(courseItems.value),
      } as never);
    } catch (error) {
      serverErrors.value = serverErrorsOf(error);
      throw error;
    }
  };

  const loadAll = async () => {
    loadingData.value = true;
    loadFailed.value = false;
    await load({ withCourses: false, allPaths: true });

    const offer = await offerService.edit(identifier);
    loadingData.value = false;
    if (!offer) {
      // Sin el registro el formulario no puede abrirse: error con "Reintentar".
      loadFailed.value = true;
      return;
    }

    isLearningPath.value = offer.type === "learning_path";
    learningPathId.value = offer.learningPathId;
    currentImage.value = offer.imageUrl;

    /*
     * En su orden de dictado (por inicio). La duración y el inicio de
     * clases se toman del plan calculado sobre las fechas guardadas, así la
     * cascada, si se dispara, reproduce lo guardado en vez de moverlo.
     */
    courseItems.value = [...(offer.courseItems ?? [])]
      .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))
      .map((item) => ({
        ...item,
        durationValue: 4,
        durationUnit: "weeks" as const,
      }));

    await refreshSummary();
    classStart.value = plan.value?.firstClass ?? null;
    plan.value?.courses.forEach((course, index) => {
      const item = courseItems.value[index];
      if (item && course.weeks) item.durationValue = course.weeks;
    });

    const opens = parseDay(offer.enrollmentStartDate);
    const starts = parseDay(classStart.value);
    if (opens && starts) {
      enrollmentDaysBefore.value = Math.max(
        0,
        Math.round((starts.getTime() - opens.getTime()) / 86_400_000),
      );
    }

    initialValues.value = {
      name: offer.name,
      prefix: offer.prefix,
      type: offer.type,
      learning_path_id: offer.learningPathId,
      enrollment_start_date: offer.enrollmentStartDate,
      enrollment_end_date: offer.enrollmentEndDate,
      min_students: offer.minStudents,
      max_students: offer.maxStudents,
      price: offer.priceRaw,
      currency_id: offer.currencyId,
    };
  };

  onMounted(loadAll);

  return {
    loadingData,
    loadFailed,
    loadAll,
    isLearningPath,
    currentImage,
    image,
    advancedOpen,
    enrollmentDaysOpen,
    enrollmentDaysBefore,
    classStart,
    classStartError,
    initialValues,
    originName,
    courseItems,
    teachers,
    currencies,
    courseProblems,
    currencySymbol,
    plan,
    onSubmit,
    onField,
    onClassStart,
    onDaysBefore,
    recalc,
  };
}
