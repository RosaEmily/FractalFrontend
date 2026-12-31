<script setup lang="ts">
import {
  AvatarCore,
  HeroCore,
  ImageCore,
  ModalConfirmationUi,
} from "@/shared/components";
import LayoutStructure from "@/modules/components/structure/index.vue";
import NavVertical from "../components/NavVertical/index.vue";
import AdmBreadcrumb from "../components/ui/adm-breadcrumb.vue";
import Logo from "@/assets/fractal.png";
import authService from "../services/auth.service";
import { useUserStore } from "../stores/useUserStore";
import { onMounted, ref, watch } from "vue";
import { mdiChevronDown, mdiClose, mdiMenu } from "@mdi/js";
import { safeJsonParse, safeJsonStringify } from "@/shared/utils/safe-json";
import {
  clearSession,
  getSessionExpires,
  getSessionPermissions,
  getSessionUserRaw,
  hasSession,
  roleNames,
  setSessionUser,
} from "@/shared/utils/session";
import { safeRequest } from "@/shared/utils/request";
import { warnLogoutFailed } from "@/shared/utils/logout-warning";
import type { MeResponse } from "../models/auth.model";
import { useRoute, useRouter } from "vue-router";
import { MENU_LAYOUT } from "../constants/layout";
import { useClickOutsideMulti } from "@/shared/composables/useClickOutside";
import type { MenuLayout } from "@/shared/interface/layout";

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

const openMenu = ref<boolean>(false);

/**
 * Menú lateral como cajón por debajo de `lg`: a 375px un sidebar fijo de 256px
 * deja ~100px al contenido. En `lg+` el wrapper es `display: contents` y el
 * `<aside>` vuelve a ser hijo directo del flex, igual que antes.
 */
const navOpen = ref<boolean>(false);
watch(() => route.fullPath, () => {
  navOpen.value = false;
});
const menuRef = ref<HTMLElement | null>(null);
const logoutEnable = ref<boolean>(false);
const logoutLoading = ref<boolean>(false);

useClickOutsideMulti(menuRef, () => {
  openMenu.value = false;
});

const onRedirect = async (item: MenuLayout) => {
  openMenu.value = false;
  if (item.redirect) {
    router.push({ name: item.to, query: item.query });
  } else {
    if (item.name == "logout") {
      logoutEnable.value = true;
    }
  }
};

const logout = async () => {
  logoutLoading.value = true;
  // Si el token ya venció, el logout responde 401 y el interceptor se encarga;
  // no debe impedir que se limpie la sesión local.
  const { error } = await safeRequest(() => authService.logout(), { showAlert: false });
  // Solo la del panel: si el usuario tiene el aula abierta en otra pestaña, esa
  // sesión sigue siendo válida y el backend tampoco la cierra.
  clearSession("admin");
  // El store sobrevive a la navegación: sin vaciarlo, el siguiente usuario heredaría los permisos.
  userStore.setUserData({ firstName: "", lastName: "", role: "", roleDescription: "", roles: [], permissions: [], email: "", photo: null });
  router.push({ name: "login" });
  warnLogoutFailed(error);
  logoutLoading.value = false;
  logoutEnable.value = false;
};

onMounted(async () => {
  const expires_at = getSessionExpires("admin");

  /*
   * El token es HttpOnly: no se puede leer desde JS. La cookie de perfil DEL
   * PANEL es la única señal de sesión disponible acá; la verdad la tiene la
   * API. Se consulta explícitamente la del panel: este layout solo se monta
   * bajo `/admin`, y una sesión de aula no debe darle nada por válido.
   */
  if (hasSession("admin")) {
    const parsedUser = safeJsonParse<MeResponse>(getSessionUserRaw("admin"));
    // `safeJsonParse` devuelve el texto crudo si la cookie está corrupta: no es
    // un perfil válido, hay que pedirlo de nuevo.
    let user: MeResponse | null =
      parsedUser !== null && typeof parsedUser === "object" ? parsedUser : null;
    // Los permisos no van en la cookie de perfil: si faltan (almacenamiento
    // borrado, sesión abierta antes de que existieran) se piden de nuevo.
    let permissions = getSessionPermissions("admin");
    // El login solo devuelve los nombres de los roles; las descripciones (lo que
    // muestra el menú de usuario) vienen del perfil, así que se piden una vez.
    const lacksDescriptions = !!user && !user.roleDescriptions?.some(Boolean);
    if (!user || permissions === null || lacksDescriptions) {
      // Si el token está vencido esto responde 401: el interceptor ya limpió
      // la sesión y redirige al login, así que no hay que cachear la falla.
      const { data } = await safeRequest(() => authService.me(), {
        showAlert: false,
      });
      // La sesión pudo cerrarse mientras llegaba la respuesta: no se reescribe.
      if (!data || !hasSession("admin")) return;

      user = data;
      setSessionUser(
        "admin",
        safeJsonStringify(user),
        expires_at ?? new Date(Date.now() + 60 * 60 * 1000),
      );
      permissions = getSessionPermissions("admin");
    }
    if (user) {
      const { first_name, last_name, photo_url, roles, email } =
        user as MeResponse;
      userStore.setUserData({
        firstName: first_name,
        lastName: last_name,
        photo: photo_url,
        email,
        // `roles` llega como objetos {name, description}: sin normalizar, el
        // store guardaría el objeto entero donde espera el nombre del rol.
        role: roleNames(roles)[0] ?? "",
        roleDescription: user.roleDescriptions?.[0] ?? "",
        // La lista completa: el menú se filtra con TODOS los roles, no solo
        // con el principal (un usuario puede ser ADMIN y COORDINATOR).
        roles: roleNames(roles),
        permissions: permissions ?? [],
      });
    }
  }
});
</script>
<template>
  <div class="h-dvh flex flex-col w-full bg-admin-bg">
    <header
      class="w-full sticky top-0 z-50 px-4 lg:px-7 py-3.5 flex items-center justify-between bg-surface-paper border-b border-line"
    >
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="lg:hidden grid size-10 place-items-center rounded-full border border-line bg-surface-paper text-secondary-900"
          :aria-label="navOpen ? 'Cerrar menú' : 'Abrir menú'"
          :aria-expanded="navOpen"
          @click="navOpen = !navOpen"
        >
          <HeroCore :path="navOpen ? mdiClose : mdiMenu" class="size-5" />
        </button>
        <RouterLink :to="{ name: 'home' }" aria-label="Fractal Studio — ir al inicio">
          <ImageCore image-class="h-10" :src="Logo" />
        </RouterLink>
      </div>
      <div>
        <button
          ref="menuRef"
          type="button"
          class="flex items-center gap-1.5 cursor-pointer bg-transparent border-0 p-0"
          aria-haspopup="menu"
          :aria-expanded="openMenu"
          aria-label="Menú de usuario"
          @click="openMenu = !openMenu"
        >
          <AvatarCore
            :text="userStore.photo ?? userStore.fullName"
            :fallback-text="userStore.fullName"
            shape="circle"
          />
          <HeroCore
            :path="mdiChevronDown"
            class="size-4 text-secondary-500 transition-transform duration-200"
            :class="openMenu ? 'rotate-180' : ''"
          />
        </button>
        <transition name="fade-scale">
          <div
            v-if="openMenu"
            class="absolute right-4 lg:right-7 top-16 bg-surface-paper border border-line min-w-64 max-w-[calc(100vw-2rem)] p-1.5 z-[9999] rounded-adm-md shadow-lg"
          >
            <!-- Cabecera con la identidad del usuario -->
            <div
              class="px-3.5 pt-3.5 pb-3 border-b border-line-soft flex items-center gap-3"
            >
              <AvatarCore
                :text="userStore.photo ?? userStore.fullName"
                :fallback-text="userStore.fullName"
                shape="circle"
              />
              <div class="min-w-0 flex-1">
                <div
                  class="font-display text-adm-base font-bold text-secondary-900 tracking-tight truncate"
                >
                  {{ userStore.fullName }}
                </div>
                <div class="text-adm-sm text-secondary-500 truncate mt-0.5">
                  {{ userStore.email }}
                </div>
              </div>
            </div>

            <!-- Rol: la descripción para quien no conoce el nombre técnico -->
            <div
              v-if="userStore.role"
              class="px-3.5 py-2.5 border-b border-line-soft flex items-center justify-between gap-3"
            >
              <span class="text-adm-sm text-secondary-500 min-w-0">
                {{ userStore.roleDescription || "Rol asignado" }}
              </span>
              <span
                class="font-mono text-adm-xs text-primary-500 px-1.5 py-0.5 bg-accent-soft rounded-adm-sm tracking-wider font-bold shrink-0"
              >
                {{ userStore.role }}
              </span>
            </div>

            <div class="py-1.5">
              <template v-for="(item, index) in MENU_LAYOUT" :key="index">
                <template v-if="item.name !== 'logout'">
                  <button
                    type="button"
                    role="menuitem"
                    @click="onRedirect(item)"
                    class="adm-nav-item w-full min-h-11 text-left flex items-center gap-2.5 px-3.5 py-2.5 rounded-adm-sm cursor-pointer text-adm-base text-secondary-900"
                  >
                    <HeroCore
                      :path="item.icon"
                      class="size-4 text-secondary-500"
                    />
                    <span class="flex-1">{{ item.label }}</span>
                    <span
                      v-if="item.hint"
                      class="font-mono text-adm-xs text-secondary-400"
                    >
                      {{ item.hint }}
                    </span>
                  </button>
                </template>
              </template>
            </div>

            <div class="h-px bg-line-soft mx-1.5" />

            <button
              v-for="item in MENU_LAYOUT.filter((i) => i.name === 'logout')"
              :key="item.name"
              type="button"
              role="menuitem"
              @click="onRedirect(item)"
              class="adm-nav-item w-full min-h-11 text-left flex items-center gap-2.5 px-3.5 py-2.5 mt-1.5 rounded-adm-sm cursor-pointer text-adm-base text-danger-DEFAULT font-semibold"
            >
              <HeroCore :path="item.icon" class="size-4" />
              {{ item.label }}
            </button>
          </div>
        </transition>
      </div>
    </header>
    <LayoutStructure
      :show-container-footer="false"
      :show-right="false"
      class-main="!bg-admin-bg"
      class-container="!px-4 sm:!px-6 !py-6 !mr-0 !my-0"
    >
      <template #left>
        <div
          v-if="navOpen"
          class="fixed inset-x-0 bottom-0 top-17 z-30 bg-secondary-900/40 lg:hidden"
          @click="navOpen = false"
        />
        <div
          class="fixed bottom-0 left-0 top-17 z-40 transition-transform duration-200 lg:contents"
          :class="navOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
        >
          <NavVertical
            :avatar="userStore.photo ?? userStore.fullName"
            :avatar-fallback="userStore.fullName"
            :full-name="userStore.fullName"
            :role="userStore.role"
          />
        </div>
      </template>
      <section class="size-full">
        <AdmBreadcrumb />
        <!-- Con `:key` por parámetros, /x/1/edit -> /x/2/edit recarga la página en vez de editar el registro viejo. -->
        <router-view :key="JSON.stringify($route.params)" />
      </section>
    </LayoutStructure>
  </div>
  <ModalConfirmationUi
    v-model="logoutEnable"
    title="Cerrar sesión"
    description="¿Estás seguro de que deseas cerrar tu sesión? Tendrás que volver a iniciar sesión para continuar."
    description-class="text-center"
    :button-cancel="{ label: 'No' }"
    :button-confirm="{ label: 'Sí', loading: logoutLoading }"
    @cancel="logoutEnable = false"
    @confirm="logout"
  />
</template>
