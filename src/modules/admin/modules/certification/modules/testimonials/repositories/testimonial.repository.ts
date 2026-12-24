import apiFractal from "@/shared/helpers/axios/api-fractal";
import { BaseRepository } from "@/modules/admin/repositories/base.repository";
import type { Testimonial, TestimonialRepositoryTypes } from "../models/testimonial.model";
import { TestimonialAdapter } from "../adapters/testimonial.adapter";

class TestimonialRepository extends BaseRepository<TestimonialRepositoryTypes> {
  constructor() {
    super("testimonials", TestimonialAdapter);
  }

  /**
   * Curación editorial: alterna `is_featured`, separado de `status`. Mismo
   * patrón que `status()` de `BaseRepository`, pero contra su propia acción.
   * Envía la huella del texto que se vio: si cambió, la API responde 409.
   */
  async featured(
    testimonials: Pick<Testimonial, "id" | "bodyHash">[],
    isFeatured: boolean,
  ): Promise<void> {
    await apiFractal.patch(`${this.route}/actions/featured`, {
      ids: testimonials.map(({ id }) => id),
      is_featured: isFeatured ? 1 : 0,
      body_hashes: Object.fromEntries(testimonials.map(({ id, bodyHash }) => [id, bodyHash])),
    });
  }
}

export default new TestimonialRepository();
