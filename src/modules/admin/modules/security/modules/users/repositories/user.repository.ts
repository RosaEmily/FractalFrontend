import { BaseRepository } from "@/modules/admin/repositories/base.repository";
import apiFractal from "@/shared/helpers/axios/api-fractal";
import type { ApiResponse } from "@/shared/interface/api-response";
import type { UserRepositoryTypes } from "../models/user.model";
import { userAdapter } from "../adapters/user.adapter";

class UserRepository extends BaseRepository<UserRepositoryTypes> {
  constructor() {
    super("security/users", userAdapter);
  }

  /** Quita el doble factor de OTRO usuario. La reconfirmación la pide el interceptor. */
  resetFactors(id: number | string): Promise<ApiResponse<null>> {
    return apiFractal.post<null>(`${this.route}/${encodeURIComponent(String(id))}/reset-factors`, {});
  }
}

export default new UserRepository();
