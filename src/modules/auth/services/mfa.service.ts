import mfaRepository from "../repositories/mfa.repository";
import type {
  ForgotPasswordBodyDTO,
  MfaVerifyBodyDTO,
  ResetPasswordBodyDTO,
} from "../dto/mfa.dto";

class MfaService {
  async verify(body: MfaVerifyBodyDTO) {
    return (await mfaRepository.verify(body)).data;
  }

  async resend(challengeId: string) {
    return (await mfaRepository.resend(challengeId)).data;
  }

  async forgotPassword(body: ForgotPasswordBodyDTO) {
    return mfaRepository.forgotPassword(body);
  }

  async resetPassword(body: ResetPasswordBodyDTO) {
    return mfaRepository.resetPassword(body);
  }

  async factors() {
    return (await mfaRepository.factors()).data;
  }

  async enableOtpEmail(password: string) {
    return (await mfaRepository.enableOtpEmail(password)).data;
  }

  async confirmOtpEmail(body: { password: string; code: string }) {
    return (await mfaRepository.confirmOtpEmail(body)).data;
  }

  async disableOtpEmail() {
    return mfaRepository.disableOtpEmail();
  }

  async regenerateRecovery() {
    return (await mfaRepository.regenerateRecovery()).data;
  }

  async reauth(password: string) {
    return (await mfaRepository.reauth(password)).data;
  }

  async reauthVerify(code: string) {
    return (await mfaRepository.reauthVerify(code)).data;
  }
}

export default new MfaService();
