<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import NavbarTopStrip from "./navbar/NavbarTopStrip.vue";
import NavbarMobileMenu from "./navbar/NavbarMobileMenu.vue";
import NavbarCartLink from "./navbar/NavbarCartLink.vue";
import "./navbar/header.css";
import { hasSession } from "@/shared/utils/session";
import {
  syncClassroomUser,
  useClassroomRole,
} from "@/modules/classroom/composables/useClassroomRole";
import { CLASSROOM_ROLE_HOME } from "@/modules/classroom/constants/menu";

const route = useRoute();

const mobileOpen = ref(false);

/**
 * ⚠️ La landing es la primera pantalla que se monta, ANTES de que el aula
 * exista: el `ref` compartido de `useClassroomRole` se siembra al cargar SU
 * módulo, que en la landing puede quedar desactualizado si la cookie cambió
 * después (volver atrás, cerrar sesión en otra pestaña). Por eso se relee al
 * montar, igual que hace el guard tras recuperar una sesión.
 *
 * ⚠️ El PANEL usaría "app_user_admin" y `hasSession("admin")` — la landing es
 * pública para ambos, pero "Mi aula" solo tiene sentido para quien entra como
 * alumno o docente, así que se mira específicamente la zona `classroom`.
 */
onMounted(syncClassroomUser);

const isLoggedIn = computed(() => hasSession("classroom"));
const { firstName, initials, activeRole } = useClassroomRole();

/**
 * A qué pantalla del aula entra "Mi aula".
 *
 * ⚠️ NO es `{ name: "classroom-home" }` a secas: esa ruta es la home del
 * ALUMNO (`roles: ["STUDENT"]"), y el guard la protege por rol. Un docente que
 * hiciera clic ahí no entraría al aula — el guard le vería `hasAccess: false`,
 * le BORRARÍA la sesión (`clearSession`) y lo mandaría al login, con las
 * credenciales correctas y todo. Se resuelve la home real del rol activo, el
 * mismo cálculo que hace el guard para un login sin `redirect`.
 */
const classroomHomeRoute = computed(
  () => CLASSROOM_ROLE_HOME[activeRole.value ?? ""] ?? "classroom-home",
);

const navItems = [
  { key: "home", label: "Inicio", to: "/" },
  { key: "programs", label: "Programas", to: "/programs" },
  { key: "instructors", label: "Instructores", to: "/instructors" },
  { key: "contact", label: "Contacto", to: "/contact" },
];

function isActive(to: string) {
  return to === "/" ? route.path === "/" : route.path.startsWith(to);
}
</script>

<template>
  <NavbarTopStrip />

  <header class="hdr">
    <div class="hdr-row">
      <RouterLink to="/" class="hdr-brand">
        <img src="@/assets/fractal.png" alt="Fractal Studio" />
      </RouterLink>

      <nav class="hdr-nav">
        <RouterLink
          v-for="item in navItems"
          :key="item.key"
          :to="item.to"
          :class="{ on: isActive(item.to) }"
          :aria-current="isActive(item.to) ? 'page' : undefined"
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="hdr-acc">
        <NavbarCartLink />
        <template v-if="isLoggedIn">
          <!--
            Con sesión de aula: "Mi aula" + chip de avatar y nombre, en vez de
            "Iniciar sesión" e "Inscríbete" — ya está matriculado o dictando.
          -->
          <!--
            El chip es un atajo al PERFIL, no un segundo link al home: "Mi aula"
            ya cubre entrar al aula.
          -->
          <RouterLink :to="{ name: 'classroom-account' }" class="hdr-login hdr-user">
            <span class="hdr-avatar">{{ initials }}</span>
            <span class="hdr-label">{{ firstName }}</span>
          </RouterLink>
          <RouterLink :to="{ name: classroomHomeRoute }" class="hdr-join">Mi aula</RouterLink>
        </template>
        <template v-else>
          <!--
            Al AULA, no al panel: quien entra desde la web pública es alumno o
            docente. `/login` es la puerta del backoffice.
          -->
          <RouterLink :to="{ name: 'classroom-login' }" class="hdr-login">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5" />
            </svg>
            <span class="hdr-label">Iniciar sesión</span>
          </RouterLink>
          <RouterLink to="/programs" class="hdr-join">Inscríbete</RouterLink>
        </template>
      </div>

      <button type="button" class="hdr-menu" aria-label="Abrir menú" @click="mobileOpen = true">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h12" /></svg>
      </button>
    </div>
  </header>

  <NavbarMobileMenu
    v-model="mobileOpen"
    :nav-items="navItems"
    :is-active="isActive"
    :is-logged-in="isLoggedIn"
    :classroom-home-route="classroomHomeRoute"
    :initials="initials"
    :first-name="firstName"
  />
</template>
