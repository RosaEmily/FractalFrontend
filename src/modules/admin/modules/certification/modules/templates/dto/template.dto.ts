export interface CertificateTemplateDTO {
  id: number;
  name: string;
  background_image: string | null;
  font_family: string | null;
  signature_image: string | null;
  layout_config: Record<string, unknown> | null;
  is_default: boolean;
  status: number;
  created_at: string;
  updated_at: string;
}

export interface CertificateTemplateBodyDTO {
  name: string | null;
  font_family: string | null;
  design?: string | null;
  kicker?: string | null;
  signer_name?: string | null;
  signer_role?: string | null;
  city?: string | null;
  accent?: string | null;
  /** Plantilla de los certificados que se emiten solos. Solo una a la vez. */
  is_default?: boolean | null;
  /** Archivos nuevos; al editar pueden omitirse para conservar los actuales. */
  background_image?: File | null;
  signature_image?: File | null;
}
