import { computed, ref } from "vue";

/**
 * Consentimiento de cookies. La elección vive en una cookie propia, con versión y
 * caducidad. Al añadir analítica o marketing: subir VERSION y cargar la
 * herramienta solo si `choice` lo permite.
 */
export interface CookieChoice {
  analytics: boolean;
  marketing: boolean;
}

export const CONSENT_COOKIE = "fractal_consent";
const VERSION = 1;
const DAYS = 180;

function read(): CookieChoice | null {
  const prefix = `${CONSENT_COOKIE}=`;
  const raw = document.cookie.split("; ").find((c) => c.startsWith(prefix))?.slice(prefix.length);
  const match = /^(\d+)\.([01])\.([01])$/.exec(raw ?? "");
  return match && Number(match[1]) === VERSION
    ? { analytics: match[2] === "1", marketing: match[3] === "1" }
    : null;
}

/* De módulo: el pie muestra el estado y debe enterarse al cambiarlo. */
const choice = ref(read());

const summary = computed(() => {
  const c = choice.value;
  if (!c) return "sin elegir";
  if (c.analytics && c.marketing) return "todas";
  if (c.analytics) return "con analíticas";
  return c.marketing ? "con marketing" : "solo necesarias";
});

function save(next: CookieChoice) {
  const value = `${VERSION}.${Number(next.analytics)}.${Number(next.marketing)}`;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${DAYS * 86400}; Path=/; SameSite=Lax${secure}`;
  choice.value = { ...next };
}

export const useCookieConsent = () => ({ choice, summary, save });
