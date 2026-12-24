import authRepository from "../repositories/auth.repository";
import type { ApiRequestConfig } from "@/shared/helpers/axios/base";
import type { MeResponse } from "../models/auth.model";

class AuthService {
  async me(config?: ApiRequestConfig): Promise<MeResponse | null> {
    const resp = await authRepository.me(config);
    return resp.data;
  }

  async logout(config?: ApiRequestConfig): Promise<null> {
    const resp = await authRepository.logout(config);
    return resp.data;
  }
}
export default new AuthService();
