import Cookies from "js-cookie";
import { COOKIE_NAME_EXPIRES, COOKIE_NAME_USER } from "@/shared/config/env.config";
import { cookieOptions } from "@/shared/config/cookie.config";
import { safeJsonParse } from "@/shared/utils/safe-json";
import { permissionNames } from "@/shared/utils/permissions";
import { wipeCartStorage } from "@/shared/utils/cart-storage";
import { GRID_STATE_KEY } from "@/shared/constants/grid";

/**
 * Sesión del lado del cliente, SEPARADA POR ZONA.
 *
 * ⚠️ El TOKEN no se toca desde acá: vive en una cookie HttpOnly que emite y
 * borra el backend, una por zona (`fractal_admin_session` /
 * `fractal_aula_session`). El JavaScript no puede leerlo ni eliminarlo, que es
 * justamente el punto — un XSS no alcanza para robarlo.
 *
 * Lo que sí maneja el front son dos cookies sin valor secreto, y ambas llevan
 * el sufijo de su zona:
 *  - `app_user_{zona}`       → perfil y roles, para pintar el menú y el guard.
 *  - `app_expires_at_{zona}` → cuándo caduca, para no mostrar una sesión muerta.
 *
 * ⚠️ Antes eran UNA sola cookie en `path=/` que las dos zonas se pisaban. El
 * backend ya emitía dos sesiones independientes, pero el cliente las colapsaba
 * en una: entrar al aula dejaba `app_user` puesta y el guard del panel la leía
 * como "hay sesión", así que un STUDENT abría `/admin/...` y veía el shell del
 * panel entero. Solo la API lo frenaba, pantalla por pantalla.
 *
 * La separación va en el NOMBRE, no en el `path`: el `path` de una cookie se
 * compara contra la URL que se pide, y estas las lee el JS del front en
 * cualquier ruta. Es la misma razón por la que las del backend van en `/`.
 */

export type AppZone = "admin" | "classroom";

/**
 * Header con el que cada petición declara su zona.
 *
 * Las dos cookies de sesión van en `path=/`, así que el navegador las manda
 * juntas y el backend no puede deducir cuál usar: sin esta señal tomaba la del
 * panel y el aula respondía con la identidad del admin. El valor debe coincidir
 * con `AuthZone::ZONE_HEADER` de la API.
 */
export const ZONE_HEADER = "X-Fractal-Zone";

/**
 * Los permisos NO van en la cookie de perfil: un rol con ~100 permisos supera
 * el tope de ~4 KB de una cookie y el navegador la descartaría en silencio,
 * dejando al usuario en un bucle de login. Van aparte, en `localStorage`.
 */
const permissionsKey = (zone: AppZone): string =>
  `${COOKIE_NAME_USER}_permissions_${zone === "admin" ? "admin" : "aula"}`;

/** Nombres reales de las cookies visibles de una zona. */
const userCookie = (zone: AppZone): string =>
  `${COOKIE_NAME_USER}_${zone === "admin" ? "admin" : "aula"}`;

const expiresCookie = (zone: AppZone): string =>
  `${COOKIE_NAME_EXPIRES}_${zone === "admin" ? "admin" : "aula"}`;

/**
 * Rol con el que el usuario está mirando el AULA.
 *
 * ⚠️ No lleva zona porque el panel no tiene equivalente: ahí el menú se filtra
 * por los roles del perfil y no hay nada que elegir. En el aula sí — un usuario
 * puede ser alumno, dictar un curso y coordinar a la vez, y cada rol tiene un
 * menú y una home distintos (no el mismo menú con ítems ocultos).
 *
 * Es una PREFERENCIA, no un permiso: dice con cuál de sus roles quiere entrar,
 * y el guard igual comprueba que lo tenga. Un valor manipulado a mano no abre
 * nada — el perfil manda.
 */
const roleCookie = `${COOKIE_NAME_USER}_role_aula`;

/** Base del router, la misma que `base` de Vite (sin barra final). */
const routerBase = (): string => import.meta.env.BASE_URL.replace(/\/$/, "");

/** Quita el base sin distinguir mayúsculas, como vue-router, y conserva el resto tal cual. */
const stripBase = (path: string): string => {
  const base = routerBase();
  return path.toLowerCase().startsWith(base.toLowerCase()) ? path.slice(base.length) : path;
};

/**
 * A qué zona pertenece una ruta.
 *
 * Es lo único que decide qué sesión se consulta, y sale del PATH — no de la
 * cookie ni del rol. Así, pedir `/admin/...` pregunta siempre por la sesión
 * del panel, exista o no la del aula.
 *
 * ⚠️ Acepta tanto la ruta del router (`/aula/cursos`) como la del navegador
 * (`/FractalFrontend/aula/cursos`): `window.location.pathname` incluye el base
 * y `route.path` no. Sin quitar el prefijo, todo el aula se leería como panel.
 * No distingue mayúsculas, igual que vue-router: `/AULA` es la misma pantalla.
 *
 * `/aula/login` cuenta como aula: el login pide `auth/me` ANTES de navegar a la
 * zona, así que resolverlo como panel haría que el aula cargara el perfil de la
 * sesión de admin abierta.
 *
 * `/checkout` también es zona de aula aunque no cuelgue de `/aula`: quien compra
 * es el alumno, la matrícula se crea contra su ficha de estudiante y los
 * endpoints piden `authorize:STUDENT`. Resolverlo como panel mandaría la cookie
 * del admin y toda la compra respondería 401.
 */
const CLASSROOM_PREFIXES = ["/aula", "/checkout"];

export const zoneFromPath = (path: string): AppZone => {
  const normalized = stripBase(path).toLowerCase();

  return CLASSROOM_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))
    ? "classroom"
    : "admin";
};

/**
 * Nombres de rol de un perfil, venga como venga.
 *
 * ⚠️ **`auth/me` devuelve los roles como OBJETOS** (`[{name, description}]`),
 * porque la UI muestra la descripción y no el nombre técnico. Varios tipos del
 * front los declaran como `string[]`, así que un `roles.includes("STUDENT")`
 * daba **siempre false** y toda ruta con `meta.roles` respondía 403 — incluso
 * al usuario correcto.
 *
 * Se acepta cualquiera de las dos formas: el tipo declarado no coincide con lo
 * que llega, y normalizar es más barato que perseguir cada consumidor.
 */
export const roleNames = (roles: unknown): string[] => {
  if (!Array.isArray(roles)) return [];

  return roles
    .map((role) =>
      typeof role === "string" ? role : (role as { name?: string })?.name,
    )
    .filter((name): name is string => Boolean(name));
};

/** Perfil crudo guardado para esa zona, o null. */
export const getSessionUserRaw = (zone: AppZone): string | undefined =>
  Cookies.get(userCookie(zone));

/**
 * Permisos guardados de una zona, o `null` si no hay (nunca se guardaron, se
 * borró el almacenamiento o el valor no es una lista). `null` ≠ `[]`: lo
 * primero significa «pregúntale a la API», lo segundo «no tiene ninguno».
 */
export const getSessionPermissions = (zone: AppZone): string[] | null => {
  try {
    const raw = localStorage.getItem(permissionsKey(zone));
    if (raw === null) return null;

    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? permissionNames(parsed) : null;
  } catch {
    return null;
  }
};

export const setSessionPermissions = (zone: AppZone, permissions: string[]) => {
  try {
    localStorage.setItem(permissionsKey(zone), JSON.stringify(permissions));
  } catch {
    // Almacenamiento bloqueado (modo privado, cuota): sin permisos guardados el
    // guard vuelve a preguntar a la API, que es lo correcto.
  }
};

const clearSessionPermissions = (zone: AppZone) => {
  try {
    localStorage.removeItem(permissionsKey(zone));
  } catch {
    // Nada que borrar si el almacenamiento no está disponible.
  }
};

/**
 * Separa los permisos del perfil: la cookie guarda el perfil SIN ellos y los
 * permisos van a su propio almacenamiento. Si el perfil no trae el campo (p. ej.
 * el aula reescribe su perfil con lo que ya tenía) se deja lo guardado como está.
 */
/**
 * Datos personales que la cookie NO debe guardar: una cookie la lee cualquier
 * script de la página (un XSS, una extensión). El layout solo pinta nombre,
 * foto, correo y roles; el documento, teléfono, domicilio y nacimiento los piden
 * a `auth/profile` las pantallas que los muestran.
 */
const SENSITIVE_PROFILE_KEYS = ["profile", "document_number", "phone", "address", "birth_date"] as const;

export const stripSensitiveProfile = (profile: Record<string, unknown>): Record<string, unknown> => {
  const safe = { ...profile };
  for (const key of SENSITIVE_PROFILE_KEYS) delete safe[key];
  return safe;
};

const splitPermissions = (zone: AppZone, user: string): string => {
  const parsed = safeJsonParse<Record<string, unknown>>(user);
  if (!parsed || typeof parsed !== "object") return user;

  if (!("permissions" in parsed)) return JSON.stringify(stripSensitiveProfile(parsed));

  const { permissions, ...profile } = parsed;
  setSessionPermissions(zone, permissionNames(permissions));

  return JSON.stringify(stripSensitiveProfile(profile));
};

/** Guarda el perfil y la caducidad de UNA zona, sin tocar la otra. */
export const setSessionUser = (
  zone: AppZone,
  user: string,
  expiresAt: string | Date,
) => {
  let expires = new Date(expiresAt);
  // Una caducidad ausente o inválida lanzaba RangeError en `toISOString` y el login
  // fallaba con la sesión ya abierta en el servidor. Se asume 1 hora; el 401 real
  // cierra la sesión igual.
  if (Number.isNaN(expires.getTime())) expires = new Date(Date.now() + 3_600_000);
  user = splitPermissions(zone, user);

  Cookies.set(expiresCookie(zone), expires.toISOString(), {
    expires,
    ...cookieOptions,
  });
  Cookies.set(userCookie(zone), user, { expires, ...cookieOptions });
};

/** Id del usuario del perfil guardado para esa zona, si lo hay. */
export const getSessionUserId = (zone: AppZone): number | undefined => {
  const user = safeJsonParse<{ id?: number }>(getSessionUserRaw(zone));
  return user && typeof user === "object" ? user.id : undefined;
};

/** Caducidad guardada para esa zona. */
export const getSessionExpires = (zone: AppZone): string | undefined =>
  Cookies.get(expiresCookie(zone));

/** Rol con el que se está mirando el aula, si el usuario ya eligió uno. */
export const getActiveRole = (): string | undefined => Cookies.get(roleCookie);

/**
 * Guarda el rol elegido, con la misma caducidad que el perfil del aula para que
 * los dos mueran juntos: un rol activo sin sesión detrás no significa nada.
 */
export const setActiveRole = (role: string): void => {
  const expires = getSessionExpires("classroom");

  Cookies.set(roleCookie, role, {
    ...cookieOptions,
    ...(expires ? { expires: new Date(expires) } : {}),
  });
};

export const clearActiveRole = (): void =>
  Cookies.remove(roleCookie, cookieOptions);

/** Filtros, orden y página que los listados del panel dejan en la pestaña. */
const clearGridState = () => {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(`${GRID_STATE_KEY}:`)) sessionStorage.removeItem(key);
    }
  } catch {
    // Nada que borrar si el almacenamiento no está disponible.
  }
};

/**
 * Borra las cookies visibles de UNA zona. La de sesión la borra el backend en
 * el logout — y también solo la suya, así que cerrar el aula deja el panel
 * abierto y viceversa.
 */
export const clearSession = (zone: AppZone) => {
  // El borrado usa las mismas opciones con las que se escribieron: js-cookie
  // no encuentra la cookie si el `path` no coincide.
  Cookies.remove(expiresCookie(zone), cookieOptions);
  Cookies.remove(userCookie(zone), cookieOptions);
  clearSessionPermissions(zone);

  // El rol elegido muere con la sesión del aula: al volver a entrar se elige de
  // nuevo, y dejarlo puesto haría que el siguiente usuario heredara la vista.
  if (zone === "classroom") clearActiveRole();

  // El siguiente usuario del panel no hereda lo que el anterior filtró.
  if (zone === "admin") clearGridState();
};

/** Si el cliente cree tener sesión EN ESA ZONA. La palabra final la tiene la API. */
export const hasSession = (zone: AppZone): boolean =>
  Boolean(Cookies.get(userCookie(zone)));

/** Si el perfil guardado de esa zona incluye el rol. */
export const hasRole = (zone: AppZone, role: string): boolean => {
  const user = safeJsonParse<{ roles?: unknown }>(getSessionUserRaw(zone));
  return !!user && typeof user === "object" && roleNames(user.roles).includes(role);
};

/**
 * Duración por defecto del perfil cuando se reconstruye sin saber la caducidad
 * real. `auth/me` no devuelve `expires_at` — solo el login lo hace.
 *
 * 1 h es `API_TOKEN_EXPIRE_MINUTES` (60). Si la sesión real muere antes, la
 * API responde 401 y el interceptor limpia: esta cookie es una señal, no la
 * autoridad.
 */
const DEFAULT_SESSION_HOURS = 1;

/**
 * Rehace la cookie de perfil a partir de un `auth/me`, cuando el token sigue
 * vivo pero el perfil se perdió.
 *
 * ⚠️ Pasa de verdad: la sesión son DOS cookies —la HttpOnly del backend y esta,
 * que escribe el JS— y el login las crea en dos pasos. Si el segundo falla (o
 * se borra solo esta a mano), queda un token válido que el guard no puede ver,
 * y el usuario rebota al login para siempre aunque esté autenticado.
 */
export const restoreSessionUser = (zone: AppZone, user: unknown): void => {
  const expires = getSessionExpires(zone);
  const expiresAt = expires
    ? new Date(expires)
    : new Date(Date.now() + DEFAULT_SESSION_HOURS * 60 * 60 * 1000);

  setSessionUser(zone, JSON.stringify(user), expiresAt);
};

/**
 * Cierra la sesión cuando la API responde 401 (token inválido o expirado) y
 * manda al login conservando la ruta actual para volver tras reingresar.
 *
 * Vive aquí y no en el interceptor de axios porque el interceptor no puede
 * importar el router sin crear un ciclo (router → páginas → servicios →
 * axios). `redirectToLogin` lo inyecta main.ts una vez creado el router.
 */
let redirectToLogin: ((redirect: string) => void) | null = null;

/**
 * Lleva a la pantalla de estado del código dado.
 *
 * Vive aquí por el mismo motivo que `redirectToLogin`: el interceptor de axios
 * no puede importar el router sin crear un ciclo. `main.ts` lo inyecta.
 */
let showErrorScreen: ((status: number) => void) | null = null;

export const setErrorScreenHandler = (handler: (status: number) => void) => {
  showErrorScreen = handler;
};

/**
 * Códigos que la pantalla de destino no puede resolver por su cuenta.
 *
 * Un 422 o un 409 los muestra el formulario junto al campo que falló, que es
 * más útil que sacar al usuario de donde está. Estos otros no dejan nada que
 * hacer en la pantalla actual: o el servidor no responde, o hay que esperar.
 */
const FULL_SCREEN_ERRORS = [429, 500, 502, 503, 504];

/** Evita que N peticiones fallidas en paralelo naveguen N veces. */
let showingError = false;

export const handleHttpError = (status: number) => {
  if (!FULL_SCREEN_ERRORS.includes(status) || showingError) return false;

  showingError = true;
  showErrorScreen?.(status);
  setTimeout(() => {
    showingError = false;
  }, 0);

  return true;
};

/** Si la pantalla actual exige sesión (la inyecta main.ts: aquí no hay router). */
let isOnProtectedRoute: (() => boolean) | null = null;

export const setSessionExpiredHandler = (
  handler: (redirect: string) => void,
  isProtectedRoute?: () => boolean,
) => {
  redirectToLogin = handler;
  isOnProtectedRoute = isProtectedRoute ?? null;
};

/** Evita que N peticiones en paralelo disparen N redirecciones. */
let expiring = false;

export const handleSessionExpired = (failedZone?: AppZone) => {
  if (expiring) return;

  /*
   * El 401 se atribuye a la zona de la petición que falló. Limpiar ambas cerraría
   * de paso la otra, que puede estar perfectamente viva — el backend las
   * mantiene independientes.
   */
  const current = zoneFromPath(window.location.pathname);
  const zone = failedZone ?? current;

  /*
   * Sin rastro de sesión el 401 viene de una pantalla pública o de un login
   * fallido, que muestra su propio error. Excepción: en una pantalla privada la
   * cookie de perfil caduca a la vez que el token, así que su ausencia también
   * significa "sesión vencida" y hay que mandar al login.
   */
  if (!hasSession(zone) && !(zone === current && isOnProtectedRoute?.())) return;

  expiring = true;
  clearSession(zone);
  // El pedido en curso era de esa persona: no lo hereda quien use el equipo después.
  if (zone === "classroom") wipeCartStorage();

  // Falló la otra zona (p. ej. el carrito desde la web): no se saca a nadie de su pantalla.
  if (zone !== current) {
    expiring = false;
    return;
  }

  /*
   * ⚠️ El `redirect` es una ruta del ROUTER: `window.location.pathname` trae el
   * base (`/FractalFrontend/aula`) y, al volver tras el login, `router.push`
   * lo anteponía otra vez (`/FractalFrontend/FractalFrontend/aula` → 404).
   */
  const { pathname, search } = window.location;
  redirectToLogin?.((stripBase(pathname) || "/") + search);

  // Se libera en el siguiente tick: para entonces la navegación ya ocurrió y
  // las peticiones en vuelo que fallen después no vuelven a redirigir.
  setTimeout(() => {
    expiring = false;
  }, 0);
};
