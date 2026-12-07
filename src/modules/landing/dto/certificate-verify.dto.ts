export interface CertificateVerifyDTO {
  /** `false` = anulado: solo llegan `code` e `issuer`, sin datos del alumno. */
  valid: boolean;
  code: string;
  type?: "course" | "learning_path";
  student?: string | null;
  subject?: string | null;
  program?: string | null;
  issued_date?: string | null;
  issuer: string;
}
