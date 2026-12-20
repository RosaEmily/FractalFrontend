import apiFractal from "@/shared/helpers/axios/api-fractal";
import type { ApiResponse } from "@/shared/interface/api-response";
import type { AuthRequestDTO } from "../dto/auth.dto";
import type { LoginResponseDTO } from "../dto/mfa.dto";
import type { LoginResult } from "../models/mfa.model";
import { authAdapter } from "../adapters/auth.adapter";

class AuthRepository {
  private route: string;

  constructor() {
    this.route = "auth";
  }

  async login(req: AuthRequestDTO): Promise<ApiResponse<LoginResult | null>> {
    const response = await apiFractal.post<LoginResponseDTO>(
      `${this.route}/login`,
      req,
      // `background`: un 429 (demasiados intentos) se muestra junto al formulario, sin perder lo escrito.
      { background: true },
    );
    return {
      ...response,
      data: response.data ? authAdapter.result(response.data) : null,
    };
  }
}

export default new AuthRepository();
