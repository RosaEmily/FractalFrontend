import type { ErrorIcon } from "./codes";

/** Textos de la pantalla v7: el mismo mensaje de `codes.ts`, separado en qué pasó y qué hacer. */
export const ERROR_DETAIL: Record<number, { what: string; todo: string }> = {
  400: { what: "Los datos enviados no tienen el formato esperado.", todo: "Revisa el formulario e inténtalo de nuevo." },
  401: { what: "Por seguridad cerramos tu sesión después de un tiempo de inactividad.", todo: "Vuelve a iniciar sesión para continuar." },
  403: { what: "Tu cuenta no tiene el permiso necesario para ver este contenido.", todo: "Si crees que es un error, escribe a soporte." },
  404: { what: "La ruta que buscas no existe o cambió de lugar.", todo: "Revisa la dirección o vuelve al inicio." },
  405: { what: "Esta acción no está disponible desde aquí.", todo: "Si llegaste con un enlace guardado, puede estar desactualizado. Vuelve al inicio." },
  408: { what: "Tu conexión o el servidor no respondieron a tiempo.", todo: "Revisa tu internet e inténtalo de nuevo." },
  409: { what: "Alguien más modificó esta información mientras la editabas.", todo: "Recarga para ver la versión más reciente." },
  410: { what: "Se eliminó de forma permanente y no va a volver a estar disponible en esta dirección.", todo: "Vuelve al inicio." },
  422: { what: "Algunos campos no pasan las validaciones del servidor.", todo: "Revisa los mensajes marcados en el formulario." },
  429: { what: "Hiciste varios intentos en poco tiempo.", todo: "Espera un momento antes de volver a intentarlo." },
  500: { what: "Tuvimos un error inesperado en el servidor.", todo: "Ya quedó registrado; intenta de nuevo en unos minutos." },
  502: { what: "Uno de nuestros servicios no respondió correctamente.", todo: "Es momentáneo; prueba de nuevo en un rato." },
  503: { what: "Estamos en mantenimiento o con alta demanda en este momento.", todo: "Vuelve a intentarlo en unos minutos." },
  504: { what: "La solicitud tardó más de lo esperado. Puede ser tu conexión o carga en nuestros servidores.", todo: "Prueba de nuevo." },
};

/** Trazo del icono del distintivo (viewBox 24). */
export const ERROR_BADGE: Record<ErrorIcon, string> = {
  warning: "M12 3L4 20H20ZM12 9v4.5M12 16.3v.1",
  lock: "M6.5 10h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM7.500 10V7a4.500 4.500 0 0 1 9 0v3M12 14v2",
  search: "M10.500 4a6.500 6.500 0 1 0 .01 0zM20 20l-4.800-4.800",
  method: "M4 6h16M4 12h16M4 18h8M17 15l3 3-3 3",
  clock: "M12 3.500a8.500 8.500 0 1 0 .01 0zM12 7.500V12l3.500 2",
  conflict: "M8 4v9a4 4 0 0 0 4 4h4M16 17l-3-3M16 17l-3 3M16 7H8",
  trash: "M5 7h14M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M7 7v12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V7M10 11v6M14 11v6",
  server: "M4 4h16v6.500H4zM4 13.500h16V20H4zM8 7.200v.1M8 16.700v.1",
};
