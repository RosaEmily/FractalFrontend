import apiFractal from "@/shared/helpers/axios/api-fractal";
import { BaseRepository } from "@/modules/admin/repositories/base.repository";
import type { OfferRepositoryTypes } from "../models/offer.model";
import { OfferAdapter } from "../adapters/offer.adapter";
import { OfferPlanAdapter } from "../adapters/offer-plan.adapter";
import type {
  OfferPlanBodyDTO,
  OfferPlanDTO,
  SessionsOverviewDTO,
  SuggestedSessionsDTO,
} from "../dto/offer-plan.dto";
import type {
  OfferPlan,
  SessionsOverviewGroup,
  SuggestedSessions,
} from "../models/offer-plan.model";

class OfferRepository extends BaseRepository<OfferRepositoryTypes> {
  constructor() {
    super("offers/offers", OfferAdapter);
  }

  /** Calendario del programa (fechas, matrícula y resumen). No guarda nada. */
  async planDates(body: OfferPlanBodyDTO): Promise<OfferPlan | null> {
    const response = await apiFractal.post<OfferPlanDTO>(
      `${this.route}/actions/plan-dates`,
      body,
    );
    return response.data ? OfferPlanAdapter.one(response.data) : null;
  }

  async suggestedSessions(offerId: number): Promise<SuggestedSessions[]> {
    const response = await apiFractal.get<SuggestedSessionsDTO[]>(
      `${this.route}/actions/sessions/${encodeURIComponent(String(offerId))}/suggested`,
    );
    return OfferPlanAdapter.suggested(response.data ?? []);
  }

  async sessionsOverview(offerId: number): Promise<SessionsOverviewGroup[]> {
    const response = await apiFractal.get<SessionsOverviewDTO[]>(
      `${this.route}/actions/sessions/${encodeURIComponent(String(offerId))}/overview`,
    );
    return OfferPlanAdapter.overview(response.data ?? []);
  }
}

export default new OfferRepository();
