import type { AuthResponseDTO } from "./auth.dto";

/** Desafío del paso 2: el login con contraseña correcta no abre sesión todavía. */
export interface MfaChallengeDTO {
  mfa_required: true;
  challenge_id: string;
  /** Factor que toca resolver ahora (`otp_email`). */
  factor: string;
  /** Cuántos factores hay en total en este inicio de sesión. */
  steps: number;
  /** Correo enmascarado donde llegó el código (`a***@gmail.com`). */
  email_hint: string | null;
  expires_in: number;
  resend_in: number;
  recovery_available: boolean;
}

/** `auth/login`: o abre sesión, o devuelve el desafío. */
export type LoginResponseDTO =
  (AuthResponseDTO & { mfa_required?: false }) | MfaChallengeDTO;

export interface MfaVerifyBodyDTO {
  challenge_id: string;
  code: string;
  /** `recovery` canjea un código de recuperación. */
  type?: "otp_email" | "recovery";
}

export interface ForgotPasswordBodyDTO {
  email: string;
  zone: string;
  captcha_token?: string;
  captcha_answer?: string;
}

export interface ResetPasswordBodyDTO {
  token: string;
  password: string;
  password_confirmation: string;
  captcha_token?: string;
  captcha_answer?: string;
}

export interface FactorDTO {
  type: string;
  status: "pending" | "active";
  confirmed_at: string | null;
  last_used_at: string | null;
}

export interface FactorsOverviewDTO {
  factors: FactorDTO[];
  enabled: boolean;
  recovery_codes_left: number;
  available: string[];
}

export interface FactorSendDTO {
  resend_in: number;
  expires_in: number;
}

export interface RecoveryCodesDTO {
  recovery_codes: string[];
}

/** Respuesta de `auth/reauth`: o ya hay token, o se mandó un código al correo. */
export interface ReauthStartDTO {
  requires_code: boolean;
  resend_in: number;
  expires_in: number;
  token?: string;
}

export interface ReauthTokenDTO {
  token: string;
}
