import { ErrorCode } from "@/shared/constants/error-code";
import type { SafeRequestError } from "@/shared/interface/request";

/**
 * El resultado de la operación es incierto: no hubo respuesta (red, timeout),
 * fue un 5xx o un fallo desconocido. Para operaciones sensibles (un pago) NO
 * equivale a "fue rechazada": pudo haberse ejecutado en el servidor.
 */
export const isUncertainFailure = (error: SafeRequestError | null): boolean =>
  !error ||
  error.code === "UNKNOWN_ERROR" ||
  error.code === ErrorCode.NETWORK_ERROR ||
  (error.httpCode ?? 0) >= 500;
