import { teacherRepository } from "../repositories/teacher.repository";
import type { TeacherDetail, TeacherList, TeacherQuery } from "../models/teacher.model";

class TeacherService {
  async get(favoritesOnly = true, params: TeacherQuery = {}): Promise<TeacherList | null> {
    const resp = await teacherRepository.get(favoritesOnly, params);
    return resp.data;
  }

  async getByPublicId(
    publicId: string,
  ): Promise<TeacherDetail | null> {
    const resp = await teacherRepository.getByPublicId(publicId);
    return resp.data;
  }
}

export const teacherService = new TeacherService();
