import apiFractal from "@/shared/helpers/axios/api-fractal";
import { BaseRepository } from "@/modules/admin/repositories/base.repository";
import type { TeacherRepositoryTypes } from "../models/teacher.model";
import { teacherAdapter } from "../adapters/teacher.adapter";

/** Las rutas usan `public_id` (token cifrado), no el DNI ni un id numérico. */
class TeacherRepository extends BaseRepository<TeacherRepositoryTypes> {
  constructor() {
    super("academic/teachers", teacherAdapter);
  }

  /** Destaca (o no) varios docentes a la vez en la portada. */
  async favorite(ids: (number | string)[], isFavorite: boolean): Promise<void> {
    await apiFractal.patch(`${this.route}/actions/update-favorite`, {
      ids,
      is_favorite: isFavorite ? 1 : 0,
    });
  }
}

export default new TeacherRepository();
