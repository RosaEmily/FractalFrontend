/**
 * Crear programa (diseño `admin/crear-programa.jsx`, ronda 2).
 *
 * Cuatro pasos —Origen, Datos de la cohorte, Calendario y Cursos— y un
 * resumen fijo a la derecha. El admin decide lo mínimo y el formulario deduce
 * el resto:
 * - el ORIGEN (curso o línea) precarga nombre, precio, moneda, imagen y cursos;
 * - el INICIO DE CLASES es el ancla: de él salen las fechas de cada curso en
 *   cascada (en secuencia si es línea), la matrícula, la cohorte y el prefijo;
 * - todo lo deducido lleva CALCULADO y, si se edita a mano, EDITADO con
 *   "volver a calcular".
 *
 * El body a la API es el mismo de siempre (`toCourseItems`): duraciones y
 * demás son datos de pantalla.
 */
import { CLASS_START_PAST } from "../utils/offer-form-schema";
import type { OfferFormFields } from "../utils/offer-form-schema";
import { computed, onMounted, ref } from "vue";

import { useOfferLookups } from "./useOfferLookups";
import offerService, { toCourseItems } from "../services/offer.service";
import {
  addDays,
  buildCohortCourse,
  cascadeCourseDates,
  firstClassMoment,
  lastClassDay,
  programName,
  suggestPrefix,
  validateCourseItems,
  weeksSpan,
  withTime,
} from "../utils/offer-form";

import type { OfferCourseItem } from "../models/offer.model";

export function useOfferCreateForm() {
  type Fields = OfferFormFields;
  type OfferType = "course" | "learning_path";

  const { courses, teachers, learningPaths, currencies, load, currencySymbol } = useOfferLookups();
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

  const enrollmentOpen = computed(() =>
    classStart.value ? addDays(classStart.value, -(enrollmentDaysBefore.value || 0)) : null,
  );
  const enrollmentClose = computed(() =>
    classStart.value ? addDays(classStart.value, -1) : null,
  );

  /*
   * Nombre y prefijo se precargan; si el admin los escribe a mano, se respetan
   * y dejan de recalcularse (sin etiquetas: el campo simplemente es editable).
   */
  const nameEdited = ref(false);
  const prefixEdited = ref(false);
  const advancedOpen = ref(false);

  /** Avisos visibles solo tras intentar crear, para no gritar de entrada. */
  const submitted = ref(false);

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
  const recalc = (fields: Fields) => {
    cascadeCourseDates(courseItems.value, classStart.value, isLearningPath.value);

    fields.enrollment_start_date!.value = withTime(enrollmentOpen.value, "00:00:00");
    fields.enrollment_end_date!.value = withTime(enrollmentClose.value, "23:59:59");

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
    submitted.value = false;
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

  /* ─── Validación y resumen ──────────────────────────────────────────────── */

  const courseProblems = computed<string[]>(() =>
    submitted.value
      ? validateCourseItems(courseItems.value, enrollmentOpen.value, {
          sequential: isLearningPath.value,
          enrollmentEnd: enrollmentClose.value,
        })
      : [],
  );

  /*
   * La primera clase (día del horario + su hora) tiene que ser posterior a este
   * momento: con el inicio hoy a las 19:00 y ya pasadas las 19:00, el programa
   * nacería con una clase dictada que nadie dictó.
   */
  const classStartInPast = () => {
    const first = firstClassMoment(courseItems.value);
    return !!first && first.getTime() <= Date.now();
  };
  const classStartError = computed(() =>
    classStart.value && classStartInPast() ? CLASS_START_PAST : null,
  );
  const today = new Date(new Date().setHours(0, 0, 0, 0));

  const programWeeks = computed(() => weeksSpan(classStart.value, lastClassDay(courseItems.value)));

  const onSubmit = (body: Record<string, unknown>) => {
    submitted.value = true;
    if (classStartInPast()) {
      return Promise.reject(new Error(CLASS_START_PAST));
    }
    const problems = validateCourseItems(
      courseItems.value,
      body.enrollment_start_date as string | null,
      {
        sequential: isLearningPath.value,
        enrollmentEnd: body.enrollment_end_date as string | null,
      },
    );

    if (problems.length) {
      return Promise.reject(new Error(problems[0]));
    }

    return offerService.create({
      ...body,
      // El archivo propio manda; si no hay, viaja la URL heredada del origen.
      image_url: image.value ?? originImage.value,
      courses: toCourseItems(courseItems.value),
    } as never);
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
    currencies,
    initialValues,
    courseProblems,
    classStartError,
    today,
    currencySymbol,
    programWeeks,
    onSubmit,
    onTypeChange,
    onOriginPick,
    onField,
    onClassStart,
    onDaysBefore,
    recalc,
  };
}
