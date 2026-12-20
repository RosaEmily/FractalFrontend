import "@/shared/utils/dayjs-date-only";
import { createApp } from "vue";
import App from "./App.vue";
import { createPinia } from "pinia";
import router from "./router";
import PrimeVue from "primevue/config";
import ToastService from "primevue/toastservice";
import ConfirmationService from "primevue/confirmationservice";
import Tooltip from "./shared/plugins/directives/tooltip";
import { DirectiveKeyFilter, DirectiveTrim } from "./shared/plugins/directives";
import "./style.css";
import { z } from "zod";
import { spanishErrorMap } from "@/shared/utils/zod/error-map";
import { CONFIG } from "@/shared/constants/primevue";
import { setReauthHandler } from "@/shared/helpers/axios/reauth";
import { useReauthStore } from "@/shared/stores/useReauthStore";
import {
  setErrorScreenHandler,
  setSessionExpiredHandler,
  zoneFromPath,
} from "@/shared/utils/session";

/*
 * Se inyecta aquí porque el interceptor de axios no puede importar el router
 * sin crear un ciclo. Ante un 401 la sesión ya fue limpiada: solo queda
 * navegar al login guardando la ruta actual para volver luego.
 *
 * El login es el DE LA ZONA donde caducó la sesión, deducida de la ruta que se
 * estaba mirando. Mandar siempre al del panel dejaba al alumno frente al
 * formulario que rechaza su rol, sin forma obvia de volver a su aula.
 */
setSessionExpiredHandler((redirect) => {
  const name =
    zoneFromPath(new URL(redirect, window.location.origin).pathname) ===
    "classroom"
      ? "classroom-login"
      : "login";

  router.replace({ name, query: { redirect } });
}, () => Boolean(router.currentRoute.value.meta.auth));

/*
 * Pantalla de estado ante un error irrecuperable (429, 5xx). Se inyecta igual
 * que la del 401: el interceptor no puede importar el router sin crear un ciclo.
 */
setErrorScreenHandler((status) => {
  // Se recuerda de dónde viene para que "Reintentar" vuelva ahí y no recargue la propia pantalla de error.
  const current = router.currentRoute.value;
  const from = String(current.name ?? "").startsWith("error-") ? current.query.from : current.fullPath;
  router.push({ name: `error-${status}`, query: from ? { from: String(from) } : {} });
});

/*
 * Una petición cancelada (deduplicación) rechaza con `null`: es flujo normal,
 * no un error. Sin esto la consola se llena de "Uncaught (in promise) null".
 */
window.addEventListener("unhandledrejection", (event) => {
  if (event.reason === null) event.preventDefault();
});

const app = createApp(App);

app.use(createPinia());
// Acciones sensibles: la API pide reconfirmar la identidad y el diálogo global lo resuelve.
setReauthHandler((context) => useReauthStore().request(context));
app.use(router);
z.setErrorMap(spanishErrorMap);
app.use(PrimeVue, CONFIG);
app.use(ToastService);
app.use(ConfirmationService);
app.directive("tooltip", Tooltip);
app.use(DirectiveKeyFilter);
app.use(DirectiveTrim);
app.mount("#app");
