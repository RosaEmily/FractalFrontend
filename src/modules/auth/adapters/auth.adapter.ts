import type { AuthResponse } from "../models/auth.model";
import type { AuthResponseDTO } from "../dto/auth.dto";
import type { LoginResponseDTO } from "../dto/mfa.dto";
import type { LoginResult } from "../models/mfa.model";

export const authAdapter = {
  one: (dto: AuthResponseDTO): AuthResponse => ({
    expires_at: dto.expires_at,
    zone: dto.zone,
    roles: dto.roles ?? [],
  }),

  /** El backend responde con la sesión o con el desafío del paso 2. */
  result: (dto: LoginResponseDTO): LoginResult =>
    dto.mfa_required
      ? { kind: "mfa", challenge: dto }
      : { kind: "session", session: authAdapter.one(dto) },

  many: (dtos: AuthResponseDTO[]): AuthResponse[] =>
    dtos.map((dto) => authAdapter.one(dto)),
};
