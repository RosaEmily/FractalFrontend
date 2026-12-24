import { BusinessError } from "@/shared/errors/business.error";
import { RequestError } from "@/shared/errors/request.error";
import {
  handleHttpError,
  handleSessionExpired,
  zoneFromPath,
  ZONE_HEADER,
  type AppZone,
} from "@/shared/utils/session";
import { ErrorCode } from "@/shared/constants/error-code";
import type { ApiResponse } from "@/shared/interface/api-response";
import { reportServiceFailure, reportServiceSuccess } from "@/shared/composables/useServiceStatus";
import { bodyFingerprint } from "@/shared/utils/body-fingerprint";
import { REAUTH_HEADER, requestReauth } from "./reauth";
import axios, {
  isAxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type Method,
} from "axios";

export interface ApiRequestConfig extends AxiosRequestConfig {
  background?: boolean;
  /** Quien llama resuelve el 401 (el guard): no se cierra la sesión por su cuenta. */
  keepSessionOn401?: boolean;
}

/** Reemplaza el cuerpo Blob de un error HTTP por el JSON que contiene, si lo es. */
const readBlobError = async (error: unknown): Promise<void> => {
  if (!isAxiosError(error) || !(error.response?.data instanceof Blob)) return;

  try {
    error.response.data = JSON.parse(await error.response.data.text());
  } catch {
    // No era JSON: queda como estaba y se informa el error genérico.
  }
};

/** Un nombre con `%` suelto haría fallar la descarga que ya llegó: se usa tal cual. */
const safeDecode = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/** Valor de un parámetro como texto estable: los objetos (`filters`) no pueden ser `[object Object]`. */
const stableValue = (value: unknown): string => {
  if (value === null || typeof value !== "object") return String(value);
  if (Array.isArray(value)) return `[${value.map(stableValue).join(",")}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort()
    .map((key) => `${key}:${stableValue(record[key])}`)
    .join(",")}}`;
};

export class ApiRequest {
  private readonly axios: AxiosInstance;
  private controllers = new Map<string, AbortController>();

  constructor(axiosInstance?: AxiosInstance) {
    this.axios =
      axiosInstance ??
      axios.create({
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          "Content-Type": "application/json",
        },
      });

    this.setUpInterceptors();
  }

  private setUpInterceptors() {
    this.axios.interceptors.response.use(
      (response: AxiosResponse) => {
        reportServiceSuccess();
        return response;
      },

      async (error: unknown) => {
        /*
         * Con `responseType: "blob"` el cuerpo del error también llega como Blob:
         * sin leerlo, el mensaje de la API (p. ej. "supera el máximo de filas")
         * se perdía y el usuario veía "Unknown error".
         */
        await readBlobError(error);

        // ⛔ cancelaciones → ignorar
        if (
          axios.isCancel(error) ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return Promise.reject(null);
        }

        if (isAxiosError(error) && !error.response) {
          /*
           * 📡 Sin respuesta del servidor (sin red, CORS, timeout): no es un 500
           * y no hay nada que la pantalla de error completa pueda resolver.
           * Se devuelve un error propio, con mensaje en español, para que cada
           * pantalla lo muestre en su sitio y conserve lo que el usuario
           * escribió. `httpCode` 0 = "no hubo respuesta".
           */
          if ((error.config?.method ?? "get") === "get") reportServiceFailure();
          const timedOut = error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
          return Promise.reject(
            new RequestError(
              timedOut
                ? "La solicitud tardó demasiado. Revisa tu conexión e inténtalo de nuevo."
                : "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
              ErrorCode.NETWORK_ERROR,
              0,
            ),
          );
        }

        if (isAxiosError(error)) {
          const response = error.response;
          const httpCode = response?.status ?? 500;
          const data = response?.data?.error ?? {};

          /*
           * 🔒 El token ya no sirve → limpiar cookies y mandar al login.
           *
           * Se decide por el HTTP 401 y no por `code: "UNAUTHORIZED"` porque
           * el código viaja en el body, y ante una caída de la API, un HTML
           * de error o un 401 emitido por un proxy/WAF no hay body que leer:
           * el usuario quedaría atrapado con la cookie muerta. El 401 siempre
           * está.
           *
           * Los permisos insuficientes son 403 + INSUFFICIENT_PERMISSIONS
           * (AuthorizationMiddleware), así que no se cierra la sesión de
           * alguien que sí está autenticado. Aun así se respeta ese código si
           * llegara con un 401.
           */
          if (
            httpCode === 401 &&
            data.code !== ErrorCode.INSUFFICIENT_PERMISSIONS &&
            !(error.config as ApiRequestConfig | undefined)?.keepSessionOn401
          ) {
            handleSessionExpired(error.config?.headers?.[ZONE_HEADER] as AppZone | undefined);
          }

          /*
           * 🛑 Errores que la pantalla actual no puede resolver (429 y 5xx):
           * van a la pantalla de estado completa. Un 422 o un 409 NO entran
           * aquí: esos los muestra el propio formulario junto al campo que
           * falló, y sacar al usuario de donde está sería peor.
           */
          if (!(error.config as ApiRequestConfig | undefined)?.background) handleHttpError(httpCode);

          // ⛔ Otros errores → flujo normal
          return Promise.reject(
            new RequestError(
              data.message ?? "No pudimos completar la solicitud.",
              data.code ?? httpCode,
              httpCode,
              data.details ?? null
            )
          );
        }

        return Promise.reject(error);
      }
    );
  }

  /**
   * Identidad de una petición para deduplicarla.
   *
   * ⚠️ Incluye los PARÁMETROS, no solo método y ruta. Sin ellos, dos consultas
   * distintas al mismo endpoint comparten clave y la segunda **aborta** a la
   * primera: `teacher/sessions` (todas, del buscador) y
   * `teacher/sessions?offer_course_id=N` (las de un curso) se cancelaban entre
   * sí, y el aula del docente se llenaba de `Error: null` en consola con
   * secciones que quedaban vacías.
   *
   * El orden de las claves se normaliza para que `{a,b}` y `{b,a}` sean la
   * misma petición y sigan deduplicándose.
   */
  private requestKey(
    method: Method,
    url: string,
    config?: AxiosRequestConfig
  ): string {
    const params = config?.params as Record<string, unknown> | undefined;
    // La misma ruta en otra zona es otra petición: no deben cancelarse entre sí.
    const zone = config?.headers?.[ZONE_HEADER] ?? zoneFromPath(window.location.pathname);
    const base = `${method}:${zone}:${url}`;

    if (!params) return base;

    const query = Object.keys(params)
      .filter((name) => params[name] !== undefined && params[name] !== null)
      .sort()
      .map((name) => `${name}=${stableValue(params[name])}`)
      .join("&");

    return query ? `${base}?${query}` : base;
  }

  private writes = new Map<string, Promise<unknown>>();

  private getController(key: string): AbortController {
    // Si existe una request previa → cancelar
    if (this.controllers.has(key)) {
      this.controllers.get(key)!.abort();
    }

    const controller = new AbortController();
    this.controllers.set(key, controller);

    return controller;
  }

  /**
   * Suelta el controlador SOLO si sigue siendo el de esta petición.
   *
   * ⚠️ Una petición abortada termina DESPUÉS de que la nueva registró el suyo
   * (el `catch` corre en un tick posterior al `abort()`), así que un
   * `delete(key)` a ciegas borraba el controlador de la que la reemplazó: la
   * siguiente petición ya no encontraba a quién cancelar y la deduplicación se
   * saltaba una de cada dos.
   */
  private releaseController(key: string, controller: AbortController): void {
    if (this.controllers.get(key) === controller) {
      this.controllers.delete(key);
    }
  }

  // =======================================================
  // 🔥 MÉTODO BASE — Centraliza errores y respuesta tipada
  // =======================================================
  private async handleRequest<T>(
    method: Method,
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> {
    /*
     * Escrituras (POST/PUT/PATCH/DELETE): si la MISMA ya está en curso (doble
     * clic, Enter repetido) no se envía otra; la copia comparte el resultado de
     * la primera. Abortar la primera no sirve: el servidor ya pudo recibirla y
     * procesaría las dos. Compartir el resultado evita además que la copia
     * llegue a quien llama como un fallo vacío.
     */
    const isWrite = method !== "GET";
    if (isWrite) {
      const writeKey = this.writeKey(method, url, data, config);
      const running = this.writes.get(writeKey);
      if (running) return running as Promise<ApiResponse<T>>;

      const request = this.send<T>(method, url, data, config, true).finally(
        () => this.writes.delete(writeKey),
      );
      this.writes.set(writeKey, request);
      return request;
    }

    return this.send<T>(method, url, data, config, false);
  }

  private async send<T>(
    method: Method,
    url: string,
    data: unknown,
    config: AxiosRequestConfig | undefined,
    isWrite: boolean,
    reauthenticated = false
  ): Promise<ApiResponse<T>> {
    const key = this.requestKey(method, url, config);
    const controller = isWrite ? new AbortController() : this.getController(key);
    try {
      const response = await this.axios.request<ApiResponse<T>>({
        method,
        url,
        data,
        ...config,
        signal: controller.signal,
      });
      // Una API caída puede contestar 200 con la página de error de PHP o del proxy.
      const body: unknown = response.data;
      if (typeof body === "string" && body.trimStart().startsWith("<") && !config?.responseType) {
        reportServiceFailure();
        throw new RequestError(
          "No pudimos conectar con el servidor. Inténtalo de nuevo en unos segundos.",
          ErrorCode.NETWORK_ERROR,
          0,
        );
      }
      return response.data;
    } catch (error: unknown) {
      if (error === null) {
        return Promise.reject(null);
      }

      if (error instanceof RequestError) {
        const business = new BusinessError(error.message, error.code, error.errors, error.httpCode);

        /*
         * 🔐 Acción sensible: la API pide reconfirmar la identidad. Se abre el
         * diálogo global y, con el token que entrega, se reintenta UNA vez la
         * misma petición. Si la persona cancela no se hizo ningún cambio.
         */
        if (isWrite && !reauthenticated && business.code === ErrorCode.REAUTH_REQUIRED) {
          const details = business.errors as Record<string, unknown>;
          const token = await requestReauth({ mfa: details?.mfa === true });

          if (!token) {
            throw new BusinessError(
              "No confirmaste tu identidad, así que no se hizo ningún cambio.",
              ErrorCode.REAUTH_CANCELLED,
              [],
              428
            );
          }

          return this.send<T>(
            method,
            url,
            data,
            { ...config, headers: { ...config?.headers, [REAUTH_HEADER]: token } },
            isWrite,
            true
          );
        }

        throw business;
      }

      throw error;
    } finally {
      if (!isWrite) this.releaseController(key, controller);
    }
  }

  /** Identidad de una escritura: método, ruta, parámetros y contenido. */
  private writeKey(
    method: Method,
    url: string,
    data: unknown,
    config?: AxiosRequestConfig
  ): string {
    return `${this.requestKey(method, url, config)}#${bodyFingerprint(data)}`;
  }

  // =======================================================
  // Métodos públicos — TIPADOS y limpios
  // =======================================================

  get<T>(url: string, config?: ApiRequestConfig): Promise<ApiResponse<T>> {
    return this.handleRequest<T>("GET", url, undefined, config);
  }

  delete<T>(url: string, config?: ApiRequestConfig): Promise<ApiResponse<T>> {
    return this.handleRequest<T>("DELETE", url, undefined, config);
  }

  post<T>(
    url: string,
    data: unknown,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.handleRequest<T>("POST", url, data, config);
  }

  put<T>(
    url: string,
    data: unknown,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.handleRequest<T>("PUT", url, data, config);
  }

  patch<T>(
    url: string,
    data: unknown,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.handleRequest<T>("PATCH", url, data, config);
  }

  // =======================================================
  // Descargar archivo
  // =======================================================
  async getFileBlob(url: string, config?: ApiRequestConfig): Promise<Blob> {
    try {
      const response = await this.axios.get(url, {
        ...config,
        responseType: "blob",
      });
      return response.data;
    } catch (error) {
      if (error instanceof RequestError) {
        throw new BusinessError(error.message, error.code, error.errors, error.httpCode);
      }
      throw error;
    }
  }

  /**
   * Descarga un archivo y devuelve también el nombre que propone la API
   * (`Content-Disposition`), o `null` si no lo expone.
   */
  async getFile(
    url: string,
    config?: ApiRequestConfig,
  ): Promise<{ blob: Blob; filename: string | null }> {
    try {
      const response = await this.axios.get(url, {
        ...config,
        responseType: "blob",
      });
      const disposition: string = response.headers["content-disposition"] ?? "";
      const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);

      return {
        blob: response.data,
        filename: match?.[1] ? safeDecode(match[1]) : null,
      };
    } catch (error) {
      if (error instanceof RequestError) {
        throw new BusinessError(error.message, error.code, error.errors, error.httpCode);
      }
      throw error;
    }
  }

  /** POST que devuelve un archivo (p. ej. una vista previa en PDF). */
  async postFile(
    url: string,
    data?: unknown,
    config?: ApiRequestConfig,
  ): Promise<Blob> {
    try {
      const response = await this.axios.post(url, data, {
        ...config,
        responseType: "blob",
      });
      return response.data;
    } catch (error) {
      if (error instanceof RequestError) {
        throw new BusinessError(error.message, error.code, error.errors, error.httpCode);
      }
      throw error;
    }
  }

  // =======================================================
  // Upload archivo
  // =======================================================
  uploadFile<T>(
    url: string,
    file: File,
    config?: AxiosRequestConfig
  ): Promise<ApiResponse<T>> {
    const formData = new FormData();
    formData.append("file", file);
    return this.handleRequest<T>("POST", url, formData, {
      ...config,
      headers: {
        ...config?.headers,
        "Content-Type": "multipart/form-data",
      },
    });
  }
}
