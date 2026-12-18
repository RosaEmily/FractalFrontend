export type ProgressBarCoreTone = "accent" | "info" | "success";

export interface ProgressBarCoreProps {
  /** `null` = sin dato: barra vacía. */
  value: number | null;
  tone?: ProgressBarCoreTone;
  showLabel?: boolean;
}
