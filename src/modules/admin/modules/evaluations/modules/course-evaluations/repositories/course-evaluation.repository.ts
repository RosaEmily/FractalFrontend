import apiFractal from "@/shared/helpers/axios/api-fractal";
import { BaseRepository } from "@/modules/admin/repositories/base.repository";
import type { CourseEvaluationRepositoryTypes } from "../models/course-evaluation.model";
import { CourseEvaluationAdapter } from "../adapters/course-evaluation.adapter";
import type {
  CourseEvaluationBulkBodyDTO,
  WeightsSummaryDTO,
} from "../dto/course-evaluation.dto";

class CourseEvaluationRepository extends BaseRepository<CourseEvaluationRepositoryTypes> {
  constructor() {
    super("evaluations/courses", CourseEvaluationAdapter);
  }

  /** Pesos asignados y restantes del curso (+ proyección con `weight`). */
  async weightsSummary(
    offerCourseId: number,
    weight?: number | null,
  ): Promise<WeightsSummaryDTO | null> {
    const response = await apiFractal.get<WeightsSummaryDTO>(
      `${this.route}/actions/weights-summary`,
      { params: { offer_course_id: offerCourseId, weight: weight ?? undefined } },
    );
    return response.data;
  }

  /** Upsert masivo del cuadro de evaluación. Ver el DTO: manda el cuadro completo. */
  async bulkSync(body: CourseEvaluationBulkBodyDTO): Promise<void> {
    await apiFractal.post(`${this.route}/actions/bulk-sync`, body);
  }
}

export default new CourseEvaluationRepository();
