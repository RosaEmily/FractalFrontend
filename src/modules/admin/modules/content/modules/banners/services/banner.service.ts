import { BaseService } from "@/modules/admin/services/base.service";
import BannerRepository from "../repositories/banner.repository";
import type { BannerRepositoryTypes } from "../models/banner.model";

class BannerService extends BaseService<
  typeof BannerRepository,
  BannerRepositoryTypes
> {
  constructor() {
    super(BannerRepository);
  }

  async reorder(ids: (number | string)[]): Promise<void> {
    await BannerRepository.reorder(ids);
  }
}

export default new BannerService();
