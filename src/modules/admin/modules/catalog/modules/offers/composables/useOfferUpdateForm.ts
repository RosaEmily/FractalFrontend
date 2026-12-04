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
 * - "el inicio debe ser futuro" solo aplica si se CAMBIA el inicio: un programa
 *   en curso tiene su inicio en el pasado y debe poder editarse;
 * - la imagen viaja solo si se elige una nueva: mandar `null` la borraba.
 */
import { CLASS_START_PAST } from "../utils/offer-form-schema";
import type { OfferFormFields } from "../utils/offer-form-schema";
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";

import { useOfferLookups } from "./useOfferLookups";
import offerService, { toCourseItems } from "../services/offer.service";
import {
  addDays,
  cascadeCourseDates,
  dayOf,
  firstClassDay,
  firstClassMoment,
  lastClassDay,
  parseDay,
  validateCourseItems,
  weeksSpan,
  withTime,
} from "../utils/offer-form";

import type { OfferCourseItem } from "../models/offer.model";

export function useOfferUpdateForm() {
  type Fields = OfferFormFields;

  const route = useRoute();
  const identifier = String(route.params.id);

  const { teachers, learningPaths, currencies, load, currencySymbol } = useOfferLookups();
  const courseItems = ref<OfferCourseItem[]>([]);

  const loadingData = ref(true);
  const isLearningPath = ref(false);
  const learningPathId = ref<number | null>(null);

  /** Imagen guardada; `image` solo si el admin elige una nueva. */
  const currentImage = ref<string | null>(null);
  const image = ref<File | null>(null);
  const advancedOpen = ref(false);

  /** Avisos visibles solo tras intentar guardar, igual que al crear. */
  const submitted = ref(false);

  /* ─── Calendario ────────────────────────────────────────────────────────── */

  const classStart = ref<string | null>(null);
  /** Inicio con el que se abrió: si no cambia, no se valida que sea futuro. */
  const savedClassStart = ref<string | null>(null);

  const enrollmentDaysBefore = ref(21);
  const enrollmentDaysOpen = ref(false);
  /** Se tocó algo que redefine la matrícula: desde ahí se calcula como al crear. */
  const enrollmentDirty = ref(false);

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

  const recalc = (fields: Fields) => {
    cascadeCourseDates(courseItems.value, classStart.value, isLearningPath.value);
    if (!enrollmentDirty.value || !classStart.value) return;
    fields.enrollment_start_date!.value = withTime(
      addDays(classStart.value, -(enrollmentDaysBefore.value || 0)),
      "00:00:00",
    );
    fields.enrollment_end_date!.value = withTime(addDays(classStart.value, -1), "23:59:59");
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

  /* ─── Validación y resumen ──────────────────────────────────────────────── */

  const classStartInPast = () => {
    if (classStart.value === savedClassStart.value) return false;
    const first = firstClassMoment(courseItems.value);
    return !!first && first.getTime() <= Date.now();
  };
  const classStartError = computed(() =>
    classStart.value && classStartInPast() ? CLASS_START_PAST : null,
  );
  const today = new Date(new Date().setHours(0, 0, 0, 0));

  const courseProblems = (fields: Fields): string[] =>
    submitted.value
      ? validateCourseItems(courseItems.value, dayOf(fields.enrollment_start_date?.value as string), {
          sequential: isLearningPath.value,
          enrollmentEnd: dayOf(fields.enrollment_end_date?.value as string),
        })
      : [];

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

    return offerService.update(identifier, {
      ...body,
      ...(image.value ? { image_url: image.value } : {}),
      courses: toCourseItems(courseItems.value),
    } as never);
  };

  onMounted(async () => {
    await load({ withCourses: false, allPaths: true });

    const offer = await offerService.edit(identifier);
    loadingData.value = false;
    if (!offer) return;

    isLearningPath.value = offer.type === "learning_path";
    learningPathId.value = offer.learningPathId;
    currentImage.value = offer.imageUrl;

    /*
     * En su orden de dictado, con la duración deducida de sus fechas: así la
     * cascada, si se dispara, reproduce lo guardado en vez de moverlo.
     */
    courseItems.value = [...(offer.courseItems ?? [])]
      .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))
      .map((item) => ({
        ...item,
        durationValue: weeksSpan(item.startDate, item.endDate) ?? 4,
        durationUnit: "weeks" as const,
      }));

    classStart.value = firstClassDay(courseItems.value);
    savedClassStart.value = classStart.value;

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
  });

  return {
    loadingData,
    isLearningPath,
    currentImage,
    image,
    advancedOpen,
    enrollmentDaysOpen,
    enrollmentDaysBefore,
    classStart,
    classStartError,
    today,
    initialValues,
    originName,
    courseItems,
    teachers,
    currencies,
    courseProblems,
    currencySymbol,
    programWeeks,
    onSubmit,
    onField,
    onClassStart,
    onDaysBefore,
    recalc,
  };
}
