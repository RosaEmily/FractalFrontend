export interface OfferFilterTypeDTO {
  value: string;
  label: string;
  count: number;
}

export interface OfferFilterTagDTO {
  id: number;
  name: string;
  count: number;
}

export interface OfferFilterTeacherDTO {
  public_id: string;
  name: string;
  count: number;
}

export interface OfferFilterCurrencyDTO {
  id: number;
  code: string;
  symbol: string;
  name: string;
  count: number;
  min_price: number | string | null;
  max_price: number | string | null;
}

export interface OfferFilterRangeDTO {
  min: number | string | null;
  max: number | string | null;
}

export interface OfferFiltersDTO {
  types: OfferFilterTypeDTO[];
  tags: OfferFilterTagDTO[];
  teachers: OfferFilterTeacherDTO[];
  currencies: OfferFilterCurrencyDTO[];
  default_currency_id: number | null;
  duration_range: OfferFilterRangeDTO;
  statuses?: OfferFilterTypeDTO[];
  start_months?: OfferFilterTypeDTO[];
  days?: OfferFilterTypeDTO[];
  shifts?: OfferFilterTypeDTO[];
  has_seats?: { count: number };
  programs?: { id: number; name: string }[];
}
