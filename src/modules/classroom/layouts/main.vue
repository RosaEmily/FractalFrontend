<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import {
  HeroCore,
  ImageCore,
  ToastCore,
  ConfirmationCore,
} from "@/shared/components";
import AlertComponent from "@/modules/components/alert/index.vue";
import Logo from "@/assets/fractal.png";
import { mdiMenu, mdiMagnify } from "@mdi/js";
import NotificationBell from "../components/notification-bell.vue";
import SearchBox from "../components/search-box.vue";
import ClassroomSidebar from "../components/layout/classroom-sidebar.vue";
import ClassroomDrawer from "../components/layout/classroom-drawer.vue";
import ClassroomUserMenu from "../components/layout/classroom-user-menu.vue";
import { useClassroomRole } from "../composables/useClassroomRole";
import { useClassroomBadges } from "../composables/useClassroomBadges";
import { CLASSROOM_ROLE_LABEL } from "../constants/labels";
import { AulaPill } from "../components/ui";

const route = useRoute();
const router = useRouter();
const { menu, activeRole } = useClassroomRole();
const { badges } = useClassroomBadges();

/** En móvil el sidebar es un cajón que se superpone, no una columna. */
const drawerOpen = ref(false);

const roleLabel = computed(() =>
  activeRole.value ? (CLASSROOM_ROLE_LABEL[activeRole.value] ?? "") : "",
);

/**
 * La topbar muestra dónde está el usuario, no la marca: el logo vive en el
 * sidebar. El título sale del ítem de menú activo, y si es una pantalla de
 * detalle, del `title` que declara la ruta.
 */
const currentTitle = computed(() => {
  const name = String(route.name ?? "");
  const item = menu.value.find((i) => i.route === name);

  if (item) return item.label;

  const page = route.meta.page as { base?: { title?: string } } | undefined;
  return page?.base?.title ?? "Aula";
});
</script>

<template>
  <div class="h-dvh flex bg-surface-page">
    <ClassroomSidebar :menu="menu" :badges="badges" />

    <ClassroomDrawer
      :open="drawerOpen"
      :menu="menu"
      :badges="badges"
      @close="drawerOpen = false"
    />

    <div class="flex-1 min-w-0 flex flex-col">
      <!--
        ⚠️ `relative z-50` en el HEADER, no en el panel que cuelga de él.

        `backdrop-blur-md` crea un CONTEXTO DE APILAMIENTO: el `z-9999` de la
        campana y del menú de usuario solo compite DENTRO del header, así que
        por alto que sea nunca pasa por encima del `<main>`, que es su hermano
        posterior. Los paneles se veían por debajo de las tarjetas.

        Quien tiene que ganarle a `<main>` es el header entero.
      -->
      <header
        class="relative z-50 shrink-0 h-16 px-4 sm:px-7 flex items-center gap-3.5 bg-surface-paper/85 backdrop-blur-md border-b border-line"
      >
        <button
          type="button"
          class="adm-icon-btn inline-flex size-11 items-center justify-center lg:hidden"
          aria-label="Abrir menú"
          @click="drawerOpen = true"
        >
          <HeroCore :path="mdiMenu" class="size-5 text-secondary-900" />
        </button>

        <RouterLink :to="{ name: 'home' }" class="lg:hidden">
          <ImageCore image-class="h-7" :src="Logo" />
        </RouterLink>

        <div class="hidden lg:flex items-center gap-2.5 min-w-0">
          <span
            class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight truncate"
          >
            {{ currentTitle }}
          </span>
          <AulaPill v-if="roleLabel" tone="accent" size="sm">
            {{ roleLabel }}
          </AulaPill>
        </div>

        <div class="flex-1" />

        <!--
          El buscador va en los TRES roles, cada uno con su índice (el alumno
          busca en lo suyo, el docente en sus cursos y clases, coordinación en
          las cohortes abiertas).

          La campana se muestra en los TRES roles, como el diseño. Solo el
          alumno tiene avisos (`/me/notifications` es `authorize:STUDENT`), así
          que a los demás no se les pide nada y el panel dice por qué está
          vacío: el propio componente lo resuelve.
        -->
        <SearchBox class="hidden md:block" />
        <!--
          En móvil no entra el campo: la lupa NAVEGA a la página de búsqueda,
          como en el diseño (shell.jsx:512).
        -->
        <button
          type="button"
          class="adm-icon-btn inline-flex size-11 items-center justify-center md:hidden"
          aria-label="Buscar"
          @click="router.push({ name: 'classroom-search' })"
        >
          <HeroCore :path="mdiMagnify" class="size-4.5 text-secondary-500" />
        </button>
        <NotificationBell />

        <ClassroomUserMenu />
      </header>

      <main class="flex-1 min-w-0 overflow-y-auto px-4 sm:px-7 py-6">
        <!--
          Cada pantalla muestra su propio esqueleto mientras pide su servicio,
          así que acá no hace falta uno de ruta: sería una espera fingida
          encima de una real. Lo que sí se conserva del diseño es el fade de
          entrada, para que el contenido no aparezca de golpe.
        -->
        <!--
          ⚠️ La key es el PATH, no el `fullPath`: este último incluye la query
          string, así que cambiar de pestaña (`?tab=sessions`) destruía y
          recreaba la página entera — el nombre del encabezado desaparecía
          hasta que `auth/profile` volvía a responder.

          Lo que la key tiene que distinguir es una pantalla de OTRA (pasar de
          `/curso/1` a `/curso/2` sí debe recargar, y eso ya está en el path);
          la query es estado DENTRO de la misma pantalla.
        -->
        <RouterView v-slot="{ Component, route: current }">
          <component :is="Component" :key="current.path" class="aula-fade" />
        </RouterView>
      </main>
    </div>
  </div>

  <!-- Avisos de éxito/error y confirmaciones: sin esto ningún toast del aula se ve. -->
  <ToastCore />
  <ConfirmationCore />
  <AlertComponent />
</template>
