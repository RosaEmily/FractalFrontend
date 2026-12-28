import { useFormFields } from "@/shared/composables/useFormFields";
import authService from "../services/auth.service";
import { useToastStore } from "@/shared/stores/useToastStore";
import { safeRequest } from "@/shared/utils/request";
import {
  clearSession,
  roleNames,
  setActiveRole,
  setSessionUser,
  ZONE_HEADER,
} from "@/shared/utils/session";
import { ErrorCode } from "@/shared/constants/error-code";
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { safeJsonStringify } from "@/shared/utils/safe-json";
import meService from "@/modules/admin/services/auth.service";
import {
  CLASSROOM_ROLE_PRIORITY,
  classroomHomeFor,
} from "@/modules/classroom/constants/menu";
import {
  syncActiveRole,
  syncClassroomUser,
} from "@/modules/classroom/composables/useClassroomRole";
import { loginSchema } from "../constants/loginSchema";
import { AuthFrontError, type AuthFailure } from "../utils/auth-alert";
import type { MfaChallenge } from "../models/mfa.model";
import type { AuthResponse } from "../models/auth.model";
import { useCaptcha } from "@/shared/composables/useCaptcha";
import {
  LOGIN_VARIANTS,
  type LoginVariant,
  type LoginVariantKey,
} from "../constants/login";

export const useLogin = () => {
  const toastStore = useToastStore();
  const route = useRoute();
  const router = useRouter();

  const loading = ref<boolean>(false);
  const messageError = ref<string | null>(null);
  /** Código y estado HTTP del último fallo, para elegir el aviso. */
  const failure = ref<AuthFailure | null>(null);
  /** Acceso completado, mientras se navega al destino. */
  const done = ref(false);

  /** Paso 2: con verificación en más de un paso activa el login no abre sesión todavía. */
  const challenge = ref<MfaChallenge | null>(null);

  /** Captcha propio: el login es un flujo crítico, siempre se pide. */
  const captcha = useCaptcha();

  /**
   * Qué puerta es esta. La ruta lo declara en `meta.loginVariant`; sin el dato
   * se asume el panel, que es la ruta histórica.
   */
  const variant = computed(
    () =>
      LOGIN_VARIANTS[(route.meta.loginVariant as LoginVariantKey) ?? "admin"],
  );

  /*
   * Al llegar al login no debe quedar rastro de la sesión anterior DE ESTA ZONA:
   * si se entró por un token vencido, la cookie de perfil podría sobrevivir y el
   * layout la tomaría como válida sin volver a consultar `auth/me`.
   *
   * Se limpia solo la de esta puerta: quien abre el login del panel puede tener
   * el aula abierta en otra pestaña, y borrársela lo dejaría fuera de una sesión
   * que el backend mantiene perfectamente viva.
   */
  onMounted(() => {
    clearSession(variant.value.zone);
    void captcha.load();
  });

  const isClassroom = computed(() => variant.value.zone === "classroom");

  /** `me()` y `logout()` declaran la zona de la sesión, no la que se deduzca de la URL. */
  const zoneConfig = (zone: LoginVariantKey) => ({
    headers: { [ZONE_HEADER]: zone },
  });

  /** Rol que entró por la puerta equivocada; corta el acceso y ofrece la otra. */
  const wrongDoor = ref(false);

  /**
   * Roles del aula entre los que el usuario tiene que elegir. Mientras tenga
   * contenido se muestra "¿Cómo quieres entrar?" en vez del formulario: la sesión
   * YA está abierta, solo falta saber con qué vista entrar.
   */
  const pendingRoles = ref<string[]>([]);

  /** Los roles del usuario que el aula sabe dibujar, en el orden en que se ofrecen. */
  const classroomRolesOf = (roles: string[]): string[] =>
    CLASSROOM_ROLE_PRIORITY.filter((role) => roles.includes(role));

  /**
   * Entra al aula (o al panel) ya con la sesión creada. `chosen` es el rol que el
   * usuario eligió, cuando hubo que preguntárselo.
   */
  const enterClassroom = (
    door: LoginVariant,
    userRoles: string[],
    redirect?: string,
    chosen?: string,
  ) => {
    /*
     * La cookie de perfil acaba de escribirse, pero el ref del composable se
     * sembró al cargar el módulo: sin releerla, un segundo login en la misma
     * carga de página (logout y entrada de otro usuario) mostraría el nombre y
     * la foto del anterior.
     */
    syncClassroomUser();

    if (chosen) setActiveRole(chosen);
    // El ref del composable se siembra al cargar el módulo: sin sincronizarlo
    // (incluso sin elección), el shell heredaría la vista de la sesión anterior.
    syncActiveRole();

    if (redirect) {
      router.replace(redirect);
      return;
    }

    router.replace({
      name:
        door.zone === "classroom"
          ? classroomHomeFor(userRoles, chosen)
          : door.redirectTo,
    });
  };

  /** El usuario eligió vista en "¿Cómo quieres entrar?". */
  const chooseRole = (role: string) => {
    // La elección de rol solo existe para una sesión del aula.
    enterClassroom(
      LOGIN_VARIANTS.classroom,
      pendingRoles.value,
      undefined,
      role,
    );
    pendingRoles.value = [];
  };

  /**
   * Si el usuario llega desde la otra puerta (`LoginFormPanel` lo manda en el
   * estado de navegación, no en la URL, para no dejar el correo en el historial
   * ni en los logs), el correo ya viene escrito. La contraseña nunca viaja.
   */
  function emailFromOtherDoor(): string {
    const value = (history.state as { loginEmail?: unknown } | null)
      ?.loginEmail;
    return typeof value === "string" && value.length <= 254 ? value.trim() : "";
  }

  const { fields, handleSubmit, errors, resetForm } = useFormFields<{
    email: string;
    password: string;
  }>({
    initialValues: {
      email: emailFromOtherDoor(),
      password: "",
    },
    schema: loginSchema,
  });

  /**
   * Panel y aula comparten esta pantalla: al saltar de una puerta a la otra
   * Vue reutiliza el componente y el formulario conservaría lo escrito. Se
   * descarta la contraseña (no debe seguir en memoria en otra zona), se
   * arrastra solo el correo y se apaga el aviso de "puerta equivocada".
   */
  watch(
    () => route.name,
    () => {
      // `resetForm` vacía la contraseña sin dejar el error "Ingresa tu contraseña".
      resetForm({
        values: {
          email: emailFromOtherDoor() || fields.email.value,
          password: "",
        },
      });
      messageError.value = null;
      wrongDoor.value = false;
      done.value = false;
      // Esos pasos ya gastaron el captcha: el formulario que vuelve necesita otro.
      if (challenge.value || pendingRoles.value.length) void captcha.load();
      // Elegir rol ya tiene la sesión del aula abierta: abandonarlo la cierra.
      if (pendingRoles.value.length) void discardSession("classroom");
      challenge.value = null;
      pendingRoles.value = [];
    },
  );

  /**
   * Descarta una sesión que se creó pero no se pudo completar.
   *
   * ⚠️ `clearSession()` solo borra las cookies VISIBLES; la de sesión es HttpOnly
   * y la controla el backend. Si el login autentica pero falla después (no llega
   * el perfil, el rol no corresponde), borrar solo las visibles deja un token
   * vivo que el guard no puede ver: el usuario queda con media sesión y rebota al
   * login una y otra vez sin entender por qué.
   *
   * El logout lo cierra de verdad. Si esa llamada falla, al menos las visibles se
   * limpian igual.
   */
  const discardSession = async (zone: LoginVariantKey) => {
    await safeRequest(() => meService.logout(zoneConfig(zone)), {
      showAlert: false,
    });
    clearSession(zone);
  };

  /**
   * Con la sesión ya abierta por el backend (cookie HttpOnly): carga el perfil,
   * comprueba que corresponde a la zona de esa sesión y entra. Lo comparten el
   * login sin verificación extra y el paso 2.
   *
   * La zona sale de la respuesta y no de la ruta: la pantalla puede haber
   * cambiado de puerta mientras tanto.
   */
  const finishLogin = async (session: AuthResponse) => {
    const door =
      LOGIN_VARIANTS[session.zone as LoginVariantKey] ?? variant.value;

    /*
     * El perfil se carga acá, antes de navegar: el guard del router lee los
     * roles de esta cookie, así que si se dejara para el layout de destino
     * la primera navegación correría sin roles y caería en 403.
     */
    const { data: user } = await safeRequest(
      () => meService.me(zoneConfig(door.zone)),
      {
        showAlert: false,
      },
    );

    /*
     * Sin perfil no se puede decidir el destino ni comprobar el rol, así que
     * la sesión se descarta: dejar el token puesto llevaría al usuario a una
     * zona donde cada petición respondería 401.
     */
    if (!user) {
      await discardSession(door.zone);
      failure.value = { code: AuthFrontError.PROFILE_UNAVAILABLE };
      messageError.value =
        "No pudimos cargar tu perfil. Vuelve a intentarlo en unos segundos.";
      return;
    }

    /*
     * El perfil que llega tiene que corresponder a la zona de la sesión. La API ya
     * rechaza la zona equivocada al autenticar, así que esto solo se cumple
     * si `auth/me` resolvió una sesión distinta de la recién creada.
     *
     * Pasó de verdad: mientras el backend elegía mal entre las dos cookies
     * (ver `X-Fractal-Zone`), entrar al aula guardaba el perfil del ADMIN
     * bajo la cookie del aula, y el guard rebotaba cada pantalla del alumno.
     *
     * Guardar un perfil ajeno deja al usuario encerrado, así que se descarta
     * la sesión en vez de persistirla.
     */
    const userRoles = roleNames(user.roles);

    /*
     * Al panel entra quien tenga alguno de los roles del panel O permisos
     * concedidos: un rol propio (p. ej. «OPERADOR») no está en la lista de
     * nombres, pero sus permisos lo acreditan.
     */
    const belongsHere =
      userRoles.some((role) => door.roles.includes(role)) ||
      (door.zone === "admin" && (user.permissions ?? []).length > 0);

    if (!belongsHere) {
      await discardSession(door.zone);
      failure.value = { code: AuthFrontError.ACCESS_UNCONFIRMED };
      messageError.value =
        "No pudimos confirmar tu acceso a esta zona. Vuelve a intentarlo.";
      return;
    }

    /*
     * El TOKEN no se guarda: viaja en una cookie HttpOnly que puso el
     * backend y que este código no puede leer. Acá solo van el perfil y la
     * caducidad, bajo el nombre de SU zona — así el panel y el aula pueden
     * estar abiertos a la vez sin pisarse el perfil, igual que ya ocurre con
     * las dos cookies de sesión del backend.
     */
    setSessionUser(door.zone, safeJsonStringify(user), session.expires_at);
    done.value = true;

    toastStore.showToastSuccess({
      detail: "Se ha iniciado sesión correctamente.",
    });

    /*
     * Con más de un rol del aula se pregunta con cuál entrar, en vez de
     * decidirlo por precedencia: el menú y la home cambian por completo según
     * el rol, y quien es alumno y docente a la vez no tiene por qué caer
     * siempre en el mismo lado (`aula/login.jsx`).
     *
     * Un `redirect` pendiente gana: si venía de una pantalla concreta, ahí es
     * donde quiere volver, y el guard ya ajusta la vista al rol de esa ruta.
     */
    // El `redirect` de la URL pertenece a la puerta que se está mostrando.
    const raw =
      door.zone === variant.value.zone ? route.query.redirect : undefined;
    // Solo rutas internas: un valor repetido (array) o con "//" o "\" se ignora.
    const redirect =
      typeof raw === "string" && /^\/(?![/\\])/.test(raw) ? raw : undefined;
    const mine = classroomRolesOf(userRoles);

    if (door.zone === "classroom" && mine.length > 1 && !redirect) {
      pendingRoles.value = mine;
      return;
    }

    enterClassroom(door, userRoles, redirect);
  };

  const onSubmit = handleSubmit(async (values) => {
    // Doble clic o Enter repetido: una sola petición (el captcha sirve una vez).
    if (loading.value) return;
    try {
      messageError.value = null;
      wrongDoor.value = false;
      if (!captcha.filled.value) {
        failure.value = { code: ErrorCode.CAPTCHA_REQUIRED };
        messageError.value = "Por seguridad, escribe el código de la imagen.";
        return;
      }
      loading.value = true;
      const submittedZone = variant.value.zone;
      /*
       * La zona decide qué cookie emite el backend y qué roles admite. El rechazo
       * por puerta equivocada lo resuelve la API con un 403: acá ya no se
       * comprueba el rol después de tener sesión abierta.
       */
      const { data, status, error } = await safeRequest(
        () =>
          authService.login({
            ...values,
            zone: submittedZone,
            ...captcha.payload(),
          }),
        { showAlert: false },
      );

      if (!status && error) {
        // Cada captcha sirve una sola vez: tras cualquier intento fallido se carga otro.
        void captcha.load();
        failure.value = { code: error.code, httpCode: error.httpCode };
        if (
          error.code === ErrorCode.CAPTCHA_REQUIRED ||
          error.code === ErrorCode.CAPTCHA_INVALID
        ) {
          messageError.value =
            error.code === ErrorCode.CAPTCHA_REQUIRED
              ? "Por seguridad, escribe el código de la imagen."
              : error.message;
          return;
        }

        /*
         * ⚠️ Dos errores distintos viajan como 403, y tratarlos igual confundía:
         * quedarse sin cupo de sesiones mostraba el cartel de "puerta
         * equivocada", que le dice al usuario que entre por la otra zona —
         * justo lo que NO resuelve su problema.
         */
        if (error.code === ErrorCode.INSUFFICIENT_PERMISSIONS) {
          wrongDoor.value = true;
          return;
        }

        /*
         * El cupo de sesiones es lo único que el usuario puede resolver por su
         * cuenta, así que el mensaje dice cómo: el propio backend lo explica, y
         * acá se agrega dónde hacerlo dentro de la app.
         */
        if (error.code === ErrorCode.MAX_SESSIONS_EXCEEDED) {
          messageError.value = `${error.message} También puedes cerrarlas desde Mi cuenta → Sesiones activas.`;
          return;
        }

        messageError.value = error.message;
        return;
      }

      if (data?.kind === "mfa") {
        // Contraseña correcta, falta el segundo paso: todavía no hay sesión.
        // Un desafío de la puerta anterior ya no aplica a la que se muestra.
        if (submittedZone === variant.value.zone) {
          challenge.value = data.challenge;
        } else {
          void captcha.load();
        }
        return;
      }

      if (data?.kind === "session") {
        await finishLogin(data.session);
        // El captcha ya se gastó: si el acceso no se completó hace falta otra imagen.
        if (messageError.value) void captcha.load();
      }
    } catch {
      failure.value = { code: "UNKNOWN_ERROR" };
      messageError.value =
        "No pudimos iniciar sesión. Vuelve a intentarlo en unos segundos.";
      void captcha.load();
    } finally {
      loading.value = false;
    }
  });

  /** Paso 2 resuelto: el backend ya abrió la sesión, falta cargar el perfil y entrar. */
  const onMfaSession = async (session: AuthResponse) => {
    messageError.value = null;
    try {
      await finishLogin(session);
    } catch {
      failure.value = { code: "UNKNOWN_ERROR" };
      messageError.value =
        "No pudimos iniciar sesión. Vuelve a intentarlo en unos segundos.";
    }
    // Sin acceso (perfil que no carga, zona equivocada): el panel del código ya
    // no sirve y el mensaje solo se ve en el formulario.
    if (messageError.value) backToPassword(messageError.value);
  };

  /** El desafío venció o el usuario quiere cambiar de cuenta: vuelve a la contraseña. */
  const backToPassword = (message?: string, cause?: AuthFailure) => {
    challenge.value = null;
    if (cause) failure.value = cause;
    messageError.value = message ?? null;
    void captcha.load();
    resetForm({ values: { email: fields.email.value, password: "" } });
  };

  return {
    challenge,
    captcha,
    onMfaSession,
    backToPassword,
    fields,
    errors,
    loading,
    messageError,
    failure,
    done,
    variant,
    isClassroom,
    wrongDoor,
    pendingRoles,
    chooseRole,
    onSubmit,
  };
};
