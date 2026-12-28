import apiFractal from "@/shared/helpers/axios/api-fractal";
import type { ApiResponse } from "@/shared/interface/api-response";

export interface CaptchaDTO {
  captcha_token: string;
  /** Data URI PNG. */
  image: string;
  expires_in: number;
}

/** Captcha propio del API (`auth/captcha`): imagen + token cifrado de un solo uso. */
class CaptchaService {
  async get(): Promise<CaptchaDTO | null> {
    const response: ApiResponse<CaptchaDTO> =
      // `background`: un 429 o 5xx se avisa en el campo, sin salir a la pantalla de error.
      await apiFractal.get<CaptchaDTO>("auth/captcha", { background: true });
    return response.data;
  }
}

export default new CaptchaService();
