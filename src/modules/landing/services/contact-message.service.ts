import apiClient from "@/shared/helpers/axios/api-fractal";
import type { ContactMessageBodyDTO } from "../dto/contact-message.dto";

class ContactMessageService {
  /** Envía el formulario de Contacto. Los errores se propagan (los muestra la página). */
  async send(body: ContactMessageBodyDTO): Promise<null> {
    // `background`: un 429/5xx no debe expulsar al usuario y perder lo escrito.
    await apiClient.post("landing/contact-messages", body, { background: true });
    return null;
  }
}

export const contactMessageService = new ContactMessageService();
