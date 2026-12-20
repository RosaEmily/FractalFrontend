import type { AuthResponse } from "./auth.model";
import type { FactorsOverviewDTO, MfaChallengeDTO } from "../dto/mfa.dto";

export type MfaChallenge = MfaChallengeDTO;
export type FactorsOverview = FactorsOverviewDTO;

/** Resultado de `login` / `verify`: sesión abierta o un paso más por resolver. */
export type LoginResult =
  | { kind: "session"; session: AuthResponse }
  | { kind: "mfa"; challenge: MfaChallenge };

/** Tipo de factor que el front sabe pintar hoy. */
export const FACTOR_OTP_EMAIL = "otp_email";
export const FACTOR_RECOVERY = "recovery";
