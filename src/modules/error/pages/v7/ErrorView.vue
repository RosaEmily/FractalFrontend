<script setup lang="ts">
/**
 * Pantalla de estado v7, a pantalla completa. Misma lógica que la pantalla
 * anterior (../index.vue); cambian la plantilla y la escena de cada código.
 */
import { computed, onBeforeUnmount, onMounted, ref, type Component } from "vue";
import { useRoute, useRouter, RouterLink } from "vue-router";
import { useSiteContact } from "@/modules/landing/composables/useSiteContact";
import { hasSession } from "@/shared/utils/session";
import Logo from "@/assets/fractal.png";
import "@/modules/landing/components/home/base.css";
import "./errores.css";
import { ERROR_CODES, SERVER_CODES } from "../../constants/codes";
import { ERROR_BADGE, ERROR_DETAIL } from "../../constants/v7";
import Scene400 from "../../components/v7/scenes/Scene400.vue";
import Scene401 from "../../components/v7/scenes/Scene401.vue";
import Scene403 from "../../components/v7/scenes/Scene403.vue";
import Scene404 from "../../components/v7/scenes/Scene404.vue";
import Scene405 from "../../components/v7/scenes/Scene405.vue";
import Scene408 from "../../components/v7/scenes/Scene408.vue";
import Scene409 from "../../components/v7/scenes/Scene409.vue";
import Scene410 from "../../components/v7/scenes/Scene410.vue";
import Scene422 from "../../components/v7/scenes/Scene422.vue";
import Scene429 from "../../components/v7/scenes/Scene429.vue";
import Scene500 from "../../components/v7/scenes/Scene500.vue";
import Scene502 from "../../components/v7/scenes/Scene502.vue";
import Scene503 from "../../components/v7/scenes/Scene503.vue";
import Scene504 from "../../components/v7/scenes/Scene504.vue";

const SCENES: Record<number, Component> = {
  400: Scene400,
  401: Scene401,
  403: Scene403,
  404: Scene404,
  405: Scene405,
  408: Scene408,
  409: Scene409,
  410: Scene410,
  422: Scene422,
  429: Scene429,
  500: Scene500,
  502: Scene502,
  503: Scene503,
  504: Scene504,
};

const props = defineProps<{ status?: number }>();

const route = useRoute();
const router = useRouter();
const { advisorHref } = useSiteContact();

const state = computed(
  () => ERROR_CODES[props.status ?? 404] ?? ERROR_CODES[404]!,
);

const code = computed(() => Number(state.value.code));
const detail = computed(() => ERROR_DETAIL[code.value]!);

const isServer = computed(() => SERVER_CODES.includes(props.status ?? 404));

/*
 * La ruta que falló, para que el usuario vea si se equivocó al escribirla. Solo
 * tiene sentido en el 404 y el 410: en los demás la URL es correcta y lo que
 * falló es otra cosa.
 */
const failedPath = computed(() =>
  // Siempre la URL real de la pantalla.
  [404, 410].includes(props.status ?? 404) ? route.fullPath : null,
);

/*
 * Referencia para soporte: identifica ESTE fallo concreto en los logs. Se
 * genera una vez al montar — regenerarla en cada render daría un id distinto
 * al que el usuario ya copió.
 */
const reference = ref("");
const stamp = ref("");

/** Cuenta atrás del 429: el único código que reintenta solo. */
const secondsLeft = ref(state.value.autoRedirect ?? 0);
let timer: ReturnType<typeof setInterval> | undefined;

const onPrimary = () => {
  const code = props.status ?? 404;

  /*
   * Cada código vuelve a donde tiene sentido, no todos "al inicio".
   *
   * ⚠️ El 401 vuelve a la puerta de SU zona. Mandar siempre al panel dejaba al
   * alumno y al docente en el login equivocado, donde sus credenciales fallan
   * con "permisos insuficientes" y parece que la contraseña está mal.
   *
   * La zona NO sale del path: acá ya es `/error/401` y perdió el origen. Sale
   * de qué cookie de perfil sobrevive.
   */
  if (code === 401) {
    return router.push({
      name: hasSession("classroom") ? "classroom-login" : "login",
    });
  }
  if ([400, 422].includes(code)) return router.back();
  if ([408, 409, 429, 500, 502, 503, 504].includes(code)) {
    /*
     * Reintentar = volver a donde falló (el interceptor deja la ruta en `from`).
     * Recargar ESTA pantalla solo la repintaba: el 429 quedaba en bucle.
     * Se valida que sea una ruta interna y que no sea otra pantalla de error.
     */
    const from = route.query.from;
    if (typeof from === "string" && /^\/(?![/\\])/.test(from) && !/^\/\d{3}(\?|$)/.test(from)) {
      return router.replace(from);
    }
  }

  return router.push({ name: "home" });
};

const onSecondary = () => {
  if (props.status === 403) {
    window.open(advisorHref(), "_blank", "noopener");
    return;
  }
  router.push({ name: "home" });
};

onMounted(() => {
  reference.value = `FRA-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  stamp.value = `${new Date().toISOString().replace("T", " ").slice(0, 19)} UTC`;

  if (!state.value.autoRedirect) return;

  timer = setInterval(() => {
    secondsLeft.value -= 1;
    if (secondsLeft.value <= 0) {
      clearInterval(timer);
      onPrimary();
    }
  }, 1000);
});

onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <main class="hv7 er" :data-tone="state.tone" :data-code="state.code">
    <header class="er-top">
      <RouterLink class="er-logo" :to="{ name: 'home' }"><img :src="Logo" alt="Fractal Studio"></RouterLink>
      <RouterLink class="er-back" :to="{ name: 'home' }">Volver al inicio →</RouterLink>
    </header>

    <div class="er-body">
      <figure class="er-art" aria-hidden="true">
        <svg viewBox="0 0 480 340"><component :is="SCENES[code]" /></svg>
        <figcaption><i /><b>{{ state.code }}</b><span>Fractal Studio</span></figcaption>
      </figure>

      <div class="er-text">
        <p class="er-code">
          <span class="er-badge" aria-hidden="true"><svg viewBox="0 0 24 24"><path :d="ERROR_BADGE[state.icon]" /></svg></span>
          <span>ERROR {{ state.code }}</span>
        </p>
        <h1>{{ state.title }}</h1>
        <dl class="er-sub">
          <div><dt>Qué pasó</dt><dd>{{ detail.what }}</dd></div>
          <div><dt>Qué hacer</dt><dd>{{ detail.todo }}</dd></div>
        </dl>
        <p v-if="failedPath" class="er-path">{{ failedPath }}</p>
        <div class="er-act">
          <button type="button" class="btn solid" @click="onPrimary">{{ state.cta }}</button>
          <button v-if="state.secondary" type="button" class="btn er-ghost" @click="onSecondary">{{ state.secondary }}</button>
        </div>
        <div v-if="secondsLeft > 0" class="er-count">
          <p>Reintentamos en <b>{{ secondsLeft }}</b>s…</p>
          <i><i :style="{ scale: `${secondsLeft / (state.autoRedirect || 1)} 1` }" /></i>
        </div>
        <!-- En un fallo del servidor lo único útil es algo concreto que pasar a soporte. -->
        <div v-if="isServer" class="er-support">
          <span>Si el problema sigue, comparte esto con soporte:</span>
          <b>ID {{ reference }} · {{ stamp }}</b>
        </div>
      </div>
    </div>
  </main>
</template>
