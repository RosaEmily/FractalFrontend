import type { CartLineDTO, CartValidationDTO, PaymentMethodDTO } from "../dto/checkout.dto";
import type { CartLine, CartValidation, PaymentMethod } from "../models/checkout.model";

export const PaymentMethodAdapter = {
  one: (dto: PaymentMethodDTO): PaymentMethod => ({
    id: dto.id,
    name: dto.name,
    description: dto.description ?? "",
    type: dto.type,
    sort_order: dto.sort_order,
  }),

  many: (dtos: PaymentMethodDTO[]): PaymentMethod[] =>
    dtos.map(PaymentMethodAdapter.one),
};

/** Línea ya calculada por el backend: solo se renombran las claves. */
export const CartLineAdapter = {
  one: (dto: CartLineDTO): CartLine => ({
    offerId: dto.offer_id,
    name: dto.name,
    prefix: dto.prefix,
    imageUrl: dto.image_url,
    type: dto.type,
    isPath: dto.is_path,
    kind: dto.kind,
    meta: dto.meta,
    price: dto.price,
    currencyId: dto.currency_id,
    currency: {
      id: dto.currency.id,
      code: dto.currency.code,
      symbol: dto.currency.symbol,
      decimalPlaces: dto.currency.decimal_places,
    },
  }),

  many: (dtos: CartLineDTO[]): CartLine[] => dtos.map(CartLineAdapter.one),
};

export const CartValidationAdapter = {
  one: (dto: CartValidationDTO): CartValidation => ({
    ...dto,
    lines: CartLineAdapter.many(dto.lines ?? []),
  }),
};
