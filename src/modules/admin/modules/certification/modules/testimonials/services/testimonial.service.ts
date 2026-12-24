import { BaseService } from "@/modules/admin/services/base.service";
import TestimonialRepository from "../repositories/testimonial.repository";
import type { Testimonial, TestimonialRepositoryTypes } from "../models/testimonial.model";

class TestimonialService extends BaseService<
  typeof TestimonialRepository,
  TestimonialRepositoryTypes
> {
  constructor() {
    super(TestimonialRepository);
  }

  /** Ver el repositorio: alterna la curación editorial. */
  featured(testimonials: Pick<Testimonial, "id" | "bodyHash">[], isFeatured: boolean): Promise<void> {
    return TestimonialRepository.featured(testimonials, isFeatured);
  }
}

export default new TestimonialService();
