<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import NavbarTopStrip from "./navbar/NavbarTopStrip.vue";
import NavbarMobileMenu from "./navbar/NavbarMobileMenu.vue";
import NavbarCartLink from "./navbar/NavbarCartLink.vue";
import LandingButton from "./ui/LandingButton.vue";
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

  <!-- Main nav -->
  <header
    class="bg-surface-page/85 backdrop-blur-md border-b border-line px-6 md:px-8 lg:px-16 py-4 flex justify-between items-center"
  >
    <!-- Logo -->
    <RouterLink to="/" class="flex items-center shrink-0">
      <img
        src="@/assets/fractal.png"
        alt="Fractal Studio"
        class="h-10 w-auto"
      />
    </RouterLink>

    <!-- Desktop nav -->
    <nav class="hidden md:flex gap-5 lg:gap-8 font-body text-[0.9375rem] font-medium">
      <RouterLink
        v-for="item in navItems"
        :key="item.key"
        :to="item.to"
        :class="[
          'relative pb-1 transition-colors duration-150 after:absolute after:left-0 after:bottom-0 after:h-0.5 after:bg-current after:transition-all after:duration-300',
          isActive(item.to)
            ? 'text-primary-500 after:right-0'
            : 'text-secondary-900 hover:text-primary-500 after:right-full hover:after:right-0',
        ]"
      >
        {{ item.label }}
      </RouterLink>
    </nav>

    <!-- Desktop CTA -->
    <div class="hidden md:flex items-center gap-2 lg:gap-3">
      <NavbarCartLink />
      <template v-if="isLoggedIn">
        <!--
          Con sesión de aula: "Mi aula" + chip de avatar y nombre
          (v4/header-footer.jsx:63-65), en vez de "Iniciar sesión" y
          "Postular ahora" — ya está matriculado o dictando, no hay nada que
          postular.
        -->
        <RouterLink :to="{ name: classroomHomeRoute }">
          <LandingButton variant="soft" size="sm" :arrow="false" class="gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M2 9.5 12 5l10 4.5-10 4.5L2 9.5Z" />
              <path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5M22 9.5V15" />
            </svg>
            Mi aula
          </LandingButton>
        </RouterLink>
        <!--
          El chip de avatar es un atajo al PERFIL, no un segundo link al home:
          el diseño (v4/header-footer.jsx:64) los manda a los dos al mismo
          sitio porque es un mockup de una sola pantalla, pero en la app real
          "hacer clic en tu nombre" es el gesto esperado para ver tu cuenta —
          "Mi aula" ya cubre entrar al aula.
        -->
        <RouterLink
          :to="{ name: 'classroom-account' }"
          class="group flex items-center gap-2.5 rounded-full border border-line bg-surface-paper py-1 pl-1 pr-4 shadow-sm transition-all duration-150 hover:border-primary-500/40 hover:shadow-md"
        >
          <span
            class="flex size-8 items-center justify-center rounded-full bg-primary-500 font-display text-small font-bold text-white ring-2 ring-accent-soft transition-transform duration-150 group-hover:scale-105"
          >
            {{ initials }}
          </span>
          <span class="font-body text-[0.84375rem] font-semibold text-secondary-900">
            {{ firstName }}
          </span>
        </RouterLink>
      </template>
      <template v-else>
        <!--
          Al AULA, no al panel: quien entra desde la web pública es alumno o
          docente. `/login` es la puerta del backoffice, y mandarlos ahí los
          dejaba fuera con sus credenciales correctas.
        -->
        <RouterLink
          :to="{ name: 'classroom-login' }"
          class="font-body text-[0.875rem] font-medium text-secondary-900 hover:opacity-70 transition-opacity"
        >
          Iniciar sesión
        </RouterLink>
        <RouterLink to="/programs">
          <LandingButton size="sm">Postular ahora</LandingButton>
        </RouterLink>
      </template>
    </div>

    <!-- Mobile: carrito + hamburguesa (agrupados para no romper el justify-between) -->
    <div class="flex items-center gap-2 md:hidden">
    <NavbarCartLink />
    <button
      class="grid size-10 place-items-center rounded-full border border-line bg-surface-paper text-secondary-900"
      @click="mobileOpen = true"
      aria-label="Abrir menú"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      >
        <path d="M3 6H21M3 12H21M3 18H14" />
      </svg>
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
