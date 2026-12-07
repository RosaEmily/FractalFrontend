import type { CertificateTemplate } from "../models/template.model";
import type { CertificateTemplateDTO } from "../dto/template.dto";

const setting = (dto: CertificateTemplateDTO, key: string): string | null => {
  const value = dto.layout_config?.[key];
  return typeof value === "string" ? value : null;
};

export const CertificateTemplateAdapter = {
  one: (dto: CertificateTemplateDTO): CertificateTemplate => ({
    id: dto.id,
    name: dto.name,
    backgroundImage: dto.background_image,
    fontFamily: dto.font_family,
    design: setting(dto, "design"),
    kicker: setting(dto, "kicker"),
    signerName: setting(dto, "signer_name"),
    signerRole: setting(dto, "signer_role"),
    city: setting(dto, "city"),
    accent: setting(dto, "accent"),
    signatureImage: dto.signature_image,
    isDefault: !!dto.is_default,
    status: dto.status,
    updated_at: dto.updated_at,
  }),

  many: (dtos: CertificateTemplateDTO[]): CertificateTemplate[] =>
    dtos.map((dto) => CertificateTemplateAdapter.one(dto)),
};
