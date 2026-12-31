import type { OfferCourse } from "../../../models/offer.model";

/** "9 ene 2027". Solo la fecha: la API puede mandar `Y-m-d H:i:s`. */
export const courseDay = (value: string | null | undefined): string =>
  value
    ? new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" })
    : "";

export const clockTime = (value: string | null | undefined): string => String(value ?? "").slice(0, 5);

export const teacherName = (course: OfferCourse): string => (course.teacher ?? "").trim();
