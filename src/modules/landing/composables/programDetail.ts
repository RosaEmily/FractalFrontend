import type { OfferCourse } from "../models/offer.model";

const initials = (name: string) =>
  name
    .split(" ")
    .slice(-2)
    .map((n) => n[0])
    .join("");

export function teacherInitials(course: OfferCourse) {
  return initials(course.teacher);
}

export function statusVariant(status: string): "open" | "upcoming" | "soft" | "ink" {
  const map: Record<string, "open" | "upcoming" | "soft" | "ink"> = {
    open: "open",
    upcoming: "upcoming",
    ongoing: "soft",
    ended: "ink",
  };
  return map[status] ?? "soft";
}
