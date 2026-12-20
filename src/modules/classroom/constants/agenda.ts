/**
 * Colores del cronograma: cada curso toma uno estable según su nombre, así la
 * misma clase se ve igual en semana, mes y lista. Las clases van completas
 * (Tailwind no ve clases armadas en runtime).
 */
export const AGENDA_TONES = [
  {
    event: "border-primary-500 bg-primary-500/10 hover:bg-primary-500/20",
    dot: "bg-primary-500",
  },
  {
    event: "border-info-DEFAULT bg-info-DEFAULT/10 hover:bg-info-DEFAULT/20",
    dot: "bg-info-DEFAULT",
  },
  {
    event:
      "border-success-DEFAULT bg-success-DEFAULT/10 hover:bg-success-DEFAULT/20",
    dot: "bg-success-DEFAULT",
  },
  {
    event: "border-accent-violet bg-accent-violet/10 hover:bg-accent-violet/20",
    dot: "bg-accent-violet",
  },
  {
    event: "border-amber-DEFAULT bg-amber-DEFAULT/15 hover:bg-amber-DEFAULT/25",
    dot: "bg-amber-DEFAULT",
  },
  {
    event: "border-accent-rose bg-accent-rose/10 hover:bg-accent-rose/20",
    dot: "bg-accent-rose",
  },
] as const;

/** Tono estable de un curso: mismo nombre, mismo color. */
export const agendaTone = (key: string | null | undefined) => {
  const text = key ?? "";
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) % 997;
  }

  return AGENDA_TONES[hash % AGENDA_TONES.length]!;
};
