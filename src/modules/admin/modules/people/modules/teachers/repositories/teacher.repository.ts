import { BaseRepository } from "@/modules/admin/repositories/base.repository";
import type { TeacherRepositoryTypes } from "../models/teacher.model";
import { teacherAdapter } from "../adapters/teacher.adapter";

/** Las rutas usan `public_id` (token cifrado), no el DNI ni un id numérico. */
class TeacherRepository extends BaseRepository<TeacherRepositoryTypes> {
  constructor() {
    super("academic/teachers", teacherAdapter);
  }
}

export default new TeacherRepository();
