import apiClient from "@/shared/helpers/axios/api-fractal";
import type { CertificateVerifyDTO } from "../dto/certificate-verify.dto";

class CertificateVerifyService {
  /** Certificado por su código. 404 si no existe. */
  async get(code: string): Promise<CertificateVerifyDTO | null> {
    const resp = await apiClient.get<CertificateVerifyDTO>(
      `certification/verify/${encodeURIComponent(code)}`,
    );
    return resp.data;
  }
}

export const certificateVerifyService = new CertificateVerifyService();
