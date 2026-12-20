import apiFractal from "@/shared/helpers/axios/api-fractal";
import type { ApiResponse } from "@/shared/interface/api-response";
import type {
  FactorSendDTO,
  FactorsOverviewDTO,
  ForgotPasswordBodyDTO,
  LoginResponseDTO,
  MfaChallengeDTO,
  MfaVerifyBodyDTO,
  RecoveryCodesDTO,
  ReauthStartDTO,
  ReauthTokenDTO,
  ResetPasswordBodyDTO,
} from "../dto/mfa.dto";
import type { LoginResult } from "../models/mfa.model";
import { authAdapter } from "../adapters/auth.adapter";

/**
 * Verificación en más de un paso, captcha y recuperación de contraseña.
 * Todo vive bajo `auth/` y opera sobre el usuario del token (o del desafío).
 */
class MfaRepository {
  private route = "auth";

  /** Paso 2: abre la sesión (cookie) o devuelve el siguiente paso. */
  async verify(
    body: MfaVerifyBodyDTO,
  ): Promise<ApiResponse<LoginResult | null>> {
    const response = await apiFractal.post<LoginResponseDTO>(
      `${this.route}/mfa/verify`,
      body,
      { background: true },
    );
    return {
      ...response,
      data: response.data ? authAdapter.result(response.data) : null,
    };
  }

  resend(challengeId: string): Promise<ApiResponse<MfaChallengeDTO>> {
    return apiFractal.post<MfaChallengeDTO>(
      `${this.route}/mfa/resend`,
      { challenge_id: challengeId },
      { background: true },
    );
  }

  forgotPassword(body: ForgotPasswordBodyDTO): Promise<ApiResponse<null>> {
    return apiFractal.post<null>(`${this.route}/forgot-password`, body, {
      background: true,
    });
  }

  resetPassword(body: ResetPasswordBodyDTO): Promise<ApiResponse<null>> {
    return apiFractal.post<null>(`${this.route}/reset-password`, body, {
      background: true,
    });
  }

  // ── Perfil: factores del usuario autenticado ───────────────────────────
  factors(): Promise<ApiResponse<FactorsOverviewDTO>> {
    return apiFractal.get<FactorsOverviewDTO>(`${this.route}/factors`);
  }

  enableOtpEmail(password: string): Promise<ApiResponse<FactorSendDTO>> {
    return apiFractal.post<FactorSendDTO>(
      `${this.route}/factors/otp-email/enable`,
      { password },
      // `background`: un 429 (límite de envíos) se muestra en el asistente,
      // no debe llevar a la pantalla de error ni perder lo escrito.
      { background: true },
    );
  }

  confirmOtpEmail(body: { password: string; code: string }): Promise<ApiResponse<RecoveryCodesDTO>> {
    return apiFractal.post<RecoveryCodesDTO>(
      `${this.route}/factors/otp-email/confirm`,
      body,
      { background: true },
    );
  }

  /** Sin cuerpo: la reconfirmación la pide el interceptor (`X-Reauth-Token`). */
  disableOtpEmail(): Promise<ApiResponse<null>> {
    return apiFractal.post<null>(`${this.route}/factors/otp-email/disable`, {});
  }

  regenerateRecovery(): Promise<ApiResponse<RecoveryCodesDTO>> {
    return apiFractal.post<RecoveryCodesDTO>(
      `${this.route}/factors/recovery-codes/regenerate`,
      {},
    );
  }

  // ── Reconfirmación de identidad (acciones sensibles) ───────────────────
  /** Verifica la contraseña; con doble factor activo manda un código al correo. */
  reauth(password: string): Promise<ApiResponse<ReauthStartDTO>> {
    return apiFractal.post<ReauthStartDTO>(`${this.route}/reauth`,
      { password },
      { background: true },
    );
  }

  reauthVerify(code: string): Promise<ApiResponse<ReauthTokenDTO>> {
    return apiFractal.post<ReauthTokenDTO>(
      `${this.route}/reauth/verify`,
      { code },
      { background: true },
    );
  }
}

export default new MfaRepository();
