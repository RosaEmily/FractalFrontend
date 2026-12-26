import { BaseService } from "@/modules/admin/services/base.service";
import TeacherRepository from "../repositories/teacher.repository";
import type { TeacherRepositoryTypes } from "../models/teacher.model";

class TeacherService extends BaseService<
  typeof TeacherRepository,
  TeacherRepositoryTypes
> {
  constructor() {
    super(TeacherRepository);
  }

  favorite(ids: (number | string)[], isFavorite: boolean): Promise<void> {
    return TeacherRepository.favorite(ids, isFavorite);
  }
}

export default new TeacherService();
