import { BaseService } from "@/modules/admin/services/base.service";
import ComplaintRepository from "../repositories/complaint.repository";
import type { ComplaintRepositoryTypes } from "../models/complaint.model";
import type { ComplaintPreviewDTO, ComplaintRespondBodyDTO } from "../dto/complaint.dto";

class ComplaintService extends BaseService<typeof ComplaintRepository, ComplaintRepositoryTypes> {
  constructor() {
    super(ComplaintRepository);
  }

  /** `mailSent` es false cuando el estado se guardó pero el correo al consumidor no salió. */
  async respond(id: number | string, body: ComplaintRespondBodyDTO): Promise<{ mailSent: boolean }> {
    const response = await ComplaintRepository.respond(id, body);
    return { mailSent: response.data?.mail_sent !== false };
  }

  async preview(id: number | string, body: ComplaintRespondBodyDTO): Promise<ComplaintPreviewDTO | null> {
    const response = await ComplaintRepository.preview(id, body);
    return response.data;
  }
}

export default new ComplaintService();
