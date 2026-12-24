import apiFractal from "@/shared/helpers/axios/api-fractal";
import type { ApiResponse } from "@/shared/interface/api-response";
import type { Profile, Session } from "../models/profile.model";
import type {
  ProfileDTO,
  SessionDTO,
  ChangePasswordRequestDTO,
  ChangePasswordResponseDTO,
  AulaProfileUpdateBodyDTO,
  ProfileUpdateBodyDTO,
} from "../dto/profile.dto";
import { profileAdapter, sessionAdapter } from "../adapters/profile.adapter";

/** Campos de la ficha que el usuario puede dejar vacíos (`nullable` en la API). */
const NULLABLE_FIELDS = new Set([
  "phone",
  "address",
  "birth_date",
  "education_level",
  "career",
  "other_career",
  "specialty",
  "experience_years",
  "description",
  "academic_degree",
  "other_academic_degree",
]);

/**
 * No extiende BaseRepository: estos endpoints operan sobre el usuario del
 * token, no reciben id y no siguen el patrón CRUD (sin list/bulk-delete).
 */
class ProfileRepository {
  private route = "auth";

  async show(): Promise<ApiResponse<Profile | null>> {
    const response = await apiFractal.get<ProfileDTO>(`${this.route}/profile`);
    return {
      ...response,
      data: response.data ? profileAdapter.one(response.data) : null,
    };
  }

  /**
   * POST y no PUT: la foto viaja como multipart y PHP no parsea
   * multipart/form-data en peticiones PUT.
   */
  async update(
    body: ProfileUpdateBodyDTO | AulaProfileUpdateBodyDTO,
    photo?: File | null,
  ): Promise<ApiResponse<Profile | null>> {
    const payload = new FormData();

    /*
     * `undefined` = el campo no se toca (no se envía). `null` = el usuario lo
     * VACIÓ: FormData no tiene null, así que va como cadena vacía y la API
     * (`ConvertEmptyStringsToNull`) la guarda como null. Omitirlo dejaba el dato
     * viejo mientras la API respondía "actualizado".
     */
    Object.entries(body).forEach(([key, value]) => {
      if (value === undefined) return;
      if (value === null) {
        // Los campos de identidad no admiten vacío en la API: ahí null sigue siendo "no tocar".
        if (!NULLABLE_FIELDS.has(key)) return;
        payload.append(key, "");
        return;
      }
      payload.append(key, String(value));
    });

    if (photo) payload.append("photo_url", photo);

    // El cliente fija Content-Type: application/json por defecto; hay que
    // sobrescribirlo para que el navegador ponga el boundary del multipart.
    const response = await apiFractal.post<ProfileDTO>(
      `${this.route}/profile`,
      payload,
      { headers: { "Content-Type": "multipart/form-data" } },
    );

    return {
      ...response,
      data: response.data ? profileAdapter.one(response.data) : null,
    };
  }

  async changePassword(
    body: ChangePasswordRequestDTO,
  ): Promise<ApiResponse<ChangePasswordResponseDTO | null>> {
    return await apiFractal.post<ChangePasswordResponseDTO>(
      `${this.route}/change-password`,
      body,
      // `background`: un 429 (demasiados intentos) se muestra en el formulario, sin perder lo escrito.
      { background: true },
    );
  }

  async sessions(): Promise<ApiResponse<Session[]>> {
    const response = await apiFractal.get<SessionDTO[]>(
      `${this.route}/sessions`,
    );
    return {
      ...response,
      data: response.data ? sessionAdapter.many(response.data) : [],
    };
  }

  async revokeSession(id: number): Promise<ApiResponse<null>> {
    return await apiFractal.delete(`${this.route}/sessions/${encodeURIComponent(String(id))}`);
  }
}


export default new ProfileRepository();
