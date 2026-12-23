export type ComplaintType = "claim" | "complaint";
export type ContractedType = "product" | "service";

export interface ComplaintBodyDTO {
  type: ComplaintType;
  first_name: string;
  last_name: string;
  document_type: string;
  document_number: string;
  email: string;
  phone: string | null;
  address: string;
  is_minor: boolean;
  guardian_name: string | null;
  guardian_document_type: string | null;
  guardian_document: string | null;
  contracted_type: ContractedType;
  offer_id: number | null;
  good_description: string;
  amount_claimed: number | null;
  currency_id: number | null;
  detail: string;
  consumer_request: string;
  consent: boolean;
  /** Señuelo anti-bots: siempre vacío en un envío real. */
  website: string;
  /** Captcha propio: la imagen sirve para un solo intento. */
  captcha_token?: string;
  captcha_answer?: string;
}

/** Constancia que devuelve la API al registrar la hoja. */
export interface ComplaintReceiptDTO {
  code: string;
  due_at: string;
  /** `false` si la copia por correo no salió (fallo de envío o tope diario del destinatario). */
  mail_sent: boolean;
}
