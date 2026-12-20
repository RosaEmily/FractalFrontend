import apiFractal from "@/shared/helpers/axios/api-fractal";
import type { ApiResponse } from "@/shared/interface/api-response";

export interface SecurityConfigDTO {
  captcha: { enabled: boolean; ttl: number };
  mfa: {
    enabled: boolean;
    /** Vigencia del código del correo (`MFA_OTP_TTL`), en segundos. */
    otp_ttl: number;
    /** Vigencia del enlace de restablecer contraseña (`MFA_RESET_TTL`), en segundos. */
    reset_ttl: number;
    /** Espera entre enlaces (`MFA_RESET_COOLDOWN`), en segundos. */
    reset_cooldown: number;
  };
}

/** Interruptores de seguridad del entorno (`auth/security-config`). */
class SecurityConfigService {
  async get(): Promise<SecurityConfigDTO | null> {
    const response: ApiResponse<SecurityConfigDTO> =
      await apiFractal.get<SecurityConfigDTO>("auth/security-config");
    return response.data;
  }
}

export default new SecurityConfigService();
