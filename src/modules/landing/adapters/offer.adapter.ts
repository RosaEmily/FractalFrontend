import { safeWebUrl } from "@/shared/utils/safe-url";
import { localizeSchedules } from "./schedule.adapter";
import type { OfferDTO, OfferListDTO } from "../dto/offer.dto";
import type { Offer, OfferList, OfferStatus } from "../models/offer.model";

/*
 * Tonos del sistema V3, no la paleta cruda de Tailwind: `bg-green-100` no
 * existe en el @theme del proyecto y desentonaba con el resto de la landing.
 */
const STATUS_CLASS: Record<OfferStatus, string> = {
  open: "bg-success-soft text-success-DEFAULT",
  upcoming: "bg-amber-soft text-amber-DEFAULT",
  ongoing: "bg-info-soft text-info-DEFAULT",
  ended: "bg-secondary-100 text-secondary-500",
};

export const OfferAdapter = {
  one: (dto: OfferDTO): Offer => {
    return {
      ...dto,
      image_alt: `Imagen representativa de ${dto.name}`,
      href: `/programs/${dto.id}`,
      courses: dto.courses.map((c) => ({
        ...c,
        schedules: localizeSchedules(c.schedules ?? []),
        image_alt: `Imagen representativa de ${c.name}`,
        teacher_detail: c.teacher_detail ? {
          ...c.teacher_detail,
          cv: safeWebUrl(c.teacher_detail.cv),
          social_networks: {
            linkedin: safeWebUrl(c.teacher_detail.social_networks?.linkedin),
            other: safeWebUrl(c.teacher_detail.social_networks?.other),
            instagram: safeWebUrl(c.teacher_detail.social_networks?.instagram),
          },
        } : null,
      })),
      // `status` y `status_label` los calcula el backend; solo el tono es de la UI.
      status_class: STATUS_CLASS[dto.status],
    };
  },

  many: (dto: OfferDTO[], meta: OfferListDTO["meta"]): OfferList => ({
    offers: dto.map((o) => OfferAdapter.one(o)),
    meta,
  }),
};
