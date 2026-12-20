import authRepository from "../repositories/auth.repository";
import type { LoginResult } from "../models/mfa.model";
import type { AuthRequestDTO } from "../dto/auth.dto";

class AuthService {
  async login(data: AuthRequestDTO): Promise<LoginResult | null> {
    const resp = await authRepository.login(data);
    return resp.data;
  }
}
export default new AuthService();
