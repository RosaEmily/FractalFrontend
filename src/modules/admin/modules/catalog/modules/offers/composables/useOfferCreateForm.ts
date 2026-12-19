/**
 * Crear programa (diseño `admin/crear-programa.jsx`, ronda 2).
 *
 * Cuatro pasos —Origen, Datos de la cohorte, Calendario y Cursos— y un
 * resumen fijo a la derecha. El admin decide lo mínimo y el formulario deduce
 * el resto:
 * - el ORIGEN (curso o línea) precarga nombre, precio, moneda, imagen y cursos;
 * - el INICIO DE CLASES es el ancla: la API calcula de él las fechas de cada
 *   curso en cascada (en secuencia si es línea), la matrícula y el resumen
 *   (`useOfferPlan`); el front solo pinta; cohorte y prefijo son texto;
 * - todo lo deducido lleva CALCULADO y, si se edita a mano, EDITADO con
 *   "volver a calcular".
 *
 * El body a la API es el mismo de siempre (`toCourseItems`): duraciones y
 * demás son datos de pantalla. Las reglas de negocio (solapes, pasado,
 * matrícula) las valida la API y sus 422 se muestran en el resumen.
 */
import type { OfferFormFields } from "../utils/offer-form-schema";
import { computed, onMounted, ref } from "vue";

import { useOfferLookups } from "./useOfferLookups";
import { useOfferPlan } from "./useOfferPlan";
import offerService, { toCourseItems } from "../services/offer.service";
import { buildCohortCourse, programName, suggestPrefix } from "../utils/offer-form";
import {
  classStartProblemOf,
  courseProblemsOf,
  serverErrorsOf,
  type ServerErrors,
} from "../utils/server-problems";

import type { OfferCourseItem } from "../models/offer.model";

export function useOfferCreateForm() {
  type Fields = OfferFormFields;
  type OfferType = "course" | "learning_path";

  const { courses, teachers, learningPaths, currencies, loadingLookups, load, currencySymbol } = useOfferLookups();
  const courseItems = ref<OfferCourseItem[]>([]);

  const TYPE_OPTIONS = [
    { value: "course", label: "Curso" },
    { value: "learning_path", label: "Línea de carrera" },
  ];

  const selectedType = ref<OfferType>("learning_path");
  const isLearningPath = computed(() => selectedType.value === "learning_path");

  /** Id del curso o la línea elegidos en el buscador del origen. */
  const originId = ref<number | null>(null);
  /** Nombre del origen, sin cohorte. Vacío = todavía no se eligió. */
  const originName = ref("");
  const originImage = ref<string | null>(null);

  /*
   * Imagen: se hereda la URL del origen (ya está en S3) y solo se sube un
   * archivo si el admin elige uno propio en "Opciones avanzadas".
   */
  const image = ref<File | null>(null);

  /* ─── Calendario ────────────────────────────────────────────────────────── */

  /** Inicio de clases: el ancla de todo el cronograma. */
  const classStart = ref<string | null>(null);

  /*
   * La matrícula NO se pide: abre N días antes del inicio (21 por defecto,
   * ajustable con "Cambiar") y cierra el día anterior a la primera clase.
   */
  const enrollmentDaysBefore = ref(21);
  const enrollmentDaysOpen = ref(false);

  const { plan, recalc: recalcPlan } = useOfferPlan({
    items: courseItems,
    classStart,
    sequential: isLearningPath,
    daysBefore: enrollmentDaysBefore,
  });

  const enrollmentOpen = computed(() => plan.value?.enrollment?.start ?? null);
  const enrollmentClose = computed(() => plan.value?.enrollment?.end ?? null);

  /*
   * Nombre y prefijo se precargan; si el admin los escribe a mano, se respetan
   * y dejan de recalcularse (sin etiquetas: el campo simplemente es editable).
   */
  const nameEdited = ref(false);
  const prefixEdited = ref(false);
  const advancedOpen = ref(false);

  /** Errores 422 del último intento de crear. */
  const serverErrors = ref<ServerErrors>({});

  const initialValues = {
    name: null,
    prefix: null,
    type: "learning_path",
    learning_path_id: null,
    enrollment_start_date: null,
    enrollment_end_date: null,
    min_students: 1,
    max_students: 20,
    price: null,
    currency_id: null,
  };

  /**
   * Recalcula todo lo que depende del origen y del inicio de clases. Lo llaman
   * el origen, el inicio, los días de matrícula, la duración y los horarios de
   * cada curso, y los "volver a calcular".
   */
  const recalc = async (fields: Fields) => {
    serverErrors.value = {};
    const result = await recalcPlan();
    if (!result && courseItems.value.length) return;

    fields.enrollment_start_date!.value = result?.enrollment?.startDate ?? null;
    fields.enrollment_end_date!.value = result?.enrollment?.endDate ?? null;

    if (!nameEdited.value && originName.value) {
      fields.name!.value = programName(originName.value, classStart.value);
    }
    if (!prefixEdited.value) {
      fields.prefix!.value = suggestPrefix(
        String(fields.name!.value ?? originName.value),
        classStart.value,
      );
    }
  };

  const onTypeChange = (type: string, fields: Fields) => {
    selectedType.value = type as OfferType;
    fields.type!.value = type;
    fields.learning_path_id!.value = null;
    originId.value = null;
    originName.value = "";
    originImage.value = null;
    image.value = null;
    courseItems.value = [];
    nameEdited.value = false;
    prefixEdited.value = false;
    serverErrors.value = {};
    plan.value = null;
  };

  /** El origen precarga nombre, precio, moneda, imagen y los cursos en su orden. */
  const onOriginPick = (id: unknown, fields: Fields) => {
    originId.value = id === null || id === undefined ? null : Number(id);

    if (isLearningPath.value) {
      const path = learningPaths.value.find((item) => item.id === originId.value);
      if (!path) return;
      fields.learning_path_id!.value = path.id;
      originName.value = path.name;
      originImage.value = path.imageUrl ?? null;
      fields.price!.value = path.priceRaw;
      fields.currency_id!.value = path.currencyId;
      courseItems.value = path.courseItems.map((course) =>
        buildCohortCourse(course.courseId, course.name, classStart.value),
      );
    } else {
      const course = courses.value.find((item) => item.id === originId.value);
      if (!course) return;
      originName.value = course.name;
      originImage.value = course.imageUrl ?? null;
      fields.price!.value = course.priceRaw;
      fields.currency_id!.value = course.currencyId;
      courseItems.value = [buildCohortCourse(course.id, course.name, classStart.value)];
    }

    nameEdited.value = false;
    prefixEdited.value = false;
    recalc(fields);
  };

  /** Escribe un campo del formulario; nombre y prefijo escritos a mano dejan de recalcularse. */
  const onField = (key: string, value: unknown, fields: Fields) => {
    fields[key]!.value = value;
    if (key === "name") nameEdited.value = true;
    if (key === "prefix") prefixEdited.value = true;
  };

  const onClassStart = (value: unknown, fields: Fields) => {
    classStart.value = typeof value === "string" && value ? value.slice(0, 10) : null;
    recalc(fields);
  };

  const onDaysBefore = (value: unknown, fields: Fields) => {
    enrollmentDaysBefore.value = Number(value) || 0;
    recalc(fields);
  };

  /* ─── Validación (la hace la API) y resumen ─────────────────────────────── */

  const courseProblems = computed<string[]>(() => courseProblemsOf(serverErrors.value));
  const classStartError = computed(() => classStartProblemOf(serverErrors.value));

  const onSubmit = async (body: Record<string, unknown>) => {
    serverErrors.value = {};
    try {
      return await offerService.create({
        ...body,
        // El archivo propio manda; si no hay, viaja la URL heredada del origen.
        image_url: image.value ?? originImage.value,
        courses: toCourseItems(courseItems.value),
      } as never);
    } catch (error) {
      serverErrors.value = serverErrorsOf(error);
      throw error;
    }
  };

  onMounted(() => load({ withCourses: true, allPaths: false }));

  return {
    TYPE_OPTIONS,
    selectedType,
    isLearningPath,
    originId,
    originName,
    originImage,
    image,
    classStart,
    enrollmentDaysBefore,
    enrollmentDaysOpen,
    enrollmentOpen,
    enrollmentClose,
    advancedOpen,
    courseItems,
    courses,
    teachers,
    learningPaths,
    loadingLookups,
    currencies,
    initialValues,
    courseProblems,
    classStartError,
    currencySymbol,
    plan,
    onSubmit,
    onTypeChange,
    onOriginPick,
    onField,
    onClassStart,
    onDaysBefore,
    recalc,
  };
}
