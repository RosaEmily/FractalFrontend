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
