import apiFractal from "@/shared/helpers/axios/api-fractal";
import type { ApiRequestConfig } from "@/shared/helpers/axios/base";
import type { ApiResponse } from "@/shared/interface/api-response";
import type { MeResponse } from "../models/auth.model";
import type { MeResponseDTO } from "../dto/auth.dto";
import { meAdapter } from "../adapters/auth.adapter";

class AuthRepository {
  private route: string;

  constructor() {
    this.route = "auth";
  }

  async me(config?: ApiRequestConfig): Promise<ApiResponse<MeResponse | null>> {
    const response = await apiFractal.get<MeResponseDTO>(`${this.route}/me`, config);
    let data: MeResponse | null = null;
    if (response.data) {
      data = meAdapter.one(response.data);
    }
    return { ...response, data };
  }

  async logout(config?: ApiRequestConfig): Promise<ApiResponse<null>> {
    return await apiFractal.delete(`${this.route}/logout`, config);
  }
}

export default new AuthRepository();
