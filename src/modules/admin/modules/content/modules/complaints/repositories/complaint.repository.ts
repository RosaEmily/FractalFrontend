import apiFractal from "@/shared/helpers/axios/api-fractal";
import { BaseRepository } from "@/modules/admin/repositories/base.repository";
import type { ApiResponse } from "@/shared/interface/api-response";
import type { ComplaintRepositoryTypes } from "../models/complaint.model";
import type { ComplaintPreviewDTO, ComplaintRespondBodyDTO, ComplaintRespondResultDTO } from "../dto/complaint.dto";
import { complaintAdapter } from "../adapters/complaint.adapter";

const ROUTE = "landing/admin/complaints";

class ComplaintRepository extends BaseRepository<ComplaintRepositoryTypes> {
  constructor() {
    super(ROUTE, complaintAdapter);
  }

  /** Pasa la hoja a "en proceso" o la responde (y la API avisa al consumidor por correo). */
  async respond(id: number | string, body: ComplaintRespondBodyDTO): Promise<ApiResponse<ComplaintRespondResultDTO>> {
    return apiFractal.put(`${ROUTE}/${encodeURIComponent(String(id))}/respond`, body);
  }

  /** Correo que recibirá el consumidor con esa respuesta, renderizado por la API. */
  async preview(id: number | string, body: ComplaintRespondBodyDTO): Promise<ApiResponse<ComplaintPreviewDTO>> {
    return apiFractal.post(`${ROUTE}/${encodeURIComponent(String(id))}/preview`, body);
  }
}

export default new ComplaintRepository();
