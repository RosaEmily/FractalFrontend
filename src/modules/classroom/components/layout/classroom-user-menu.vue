<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { HeroCore, ModalConfirmationUi } from "@/shared/components";
import { useClickOutsideMulti } from "@/shared/composables/useClickOutside";
import { safeRequest } from "@/shared/utils/request";
import { warnLogoutFailed } from "@/shared/utils/logout-warning";
import { clearSession } from "@/shared/utils/session";
import { wipeCartStorage } from "@/shared/utils/cart-storage";
import authService from "@/modules/admin/services/auth.service";
import {
  mdiAccountCircleOutline,
  mdiCheck,
  mdiLogoutVariant,
  mdiChevronDown,
} from "@mdi/js";
import { useClassroomRole } from "../../composables/useClassroomRole";
import {
  CLASSROOM_ROLE_ICON,
  CLASSROOM_ROLE_LABEL,
} from "../../constants/labels";
import { classroomHomeFor } from "../../constants/menu";
import { AulaAvatar } from "../ui";

const router = useRouter();
const {
  fullName,
  firstName,
  user,
  activeRole,
  classroomRoles,
  hasMultipleRoles,
  switchRole,
} = useClassroomRole();

const openMenu = ref(false);
const menuRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
useClickOutsideMulti([menuRef, panelRef], () => (openMenu.value = false));

const roleLabel = computed(() =>
  activeRole.value ? (CLASSROOM_ROLE_LABEL[activeRole.value] ?? "") : "",
);

const goAccount = () => {
  openMenu.value = false;
  router.push({ name: "classroom-account" });
};

/**
 * Cambia la vista activa sin tocar la sesión: el token y el perfil son los
 * mismos, solo cambia con qué cara del perfil se dibuja el aula.
 *
 * Se navega a la home del rol nuevo y no se conserva la pantalla actual: el
 * menú cambia por completo, y la ruta en la que se estaba pertenece al rol que
 * se acaba de dejar — el guard la rebotaría de todos modos.
 */
const changeRole = (role: string) => {
  openMenu.value = false;

  if (!switchRole(role)) return;

  router.push({ name: classroomHomeFor(classroomRoles.value, role) });
};

/** El menú solo pide confirmación; `logout` cierra de verdad. */
const confirmLogout = ref(false);
const loggingOut = ref(false);

const askLogout = () => {
  openMenu.value = false;
  confirmLogout.value = true;
};

const logout = async () => {
  loggingOut.value = true;
  // Si el token ya venció el logout responde 401 y el interceptor se encarga;
  // no debe impedir que se limpie la sesión local.
  const { error } = await safeRequest(() => authService.logout(), { showAlert: false });
  // Solo la del aula: la sesión del panel, si está abierta, sigue viva — el
  // backend borra únicamente la cookie de la zona en la que se hizo logout.
  clearSession("classroom");
  // El pedido en curso es de esa persona: no lo hereda quien use el equipo después.
  wipeCartStorage();
  await router.push({ name: "classroom-login" });
  warnLogoutFailed(error);
  loggingOut.value = false;
  confirmLogout.value = false;
};
</script>

<template>
  <div class="relative">
    <!--
      Nombre y rol al lado del avatar, como el diseño (shell.jsx:474):
      el aula es multi-rol y el mismo usuario entra como docente o como
      coordinación, así que sin el rol a la vista no se sabe con cuál se
      está operando. Se ocultan en móvil, donde queda solo el avatar.
    -->
    <div
      ref="menuRef"
      class="flex cursor-pointer items-center gap-2.5"
      @click="openMenu = !openMenu"
    >
      <AulaAvatar :name="fullName" :photo="user?.photo_url" :size="38" />
      <div class="hidden leading-tight md:block">
        <div class="text-adm-base font-semibold text-secondary-900">
          {{ firstName || fullName }}
        </div>
        <div class="font-mono text-adm-xs text-secondary-400">
          {{ roleLabel }}
        </div>
      </div>
      <HeroCore
        :path="mdiChevronDown"
        class="hidden size-4 shrink-0 text-secondary-400 md:block"
      />
    </div>

    <transition name="fade-scale">
      <div
        v-if="openMenu"
        ref="panelRef"
        class="absolute right-0 top-12 bg-surface-paper border border-line min-w-64 max-w-[calc(100vw-2rem)] p-1.5 z-9999 rounded-adm-lg shadow-lg"
      >
        <div
          class="px-3.5 pt-3.5 pb-3 border-b border-line-soft flex items-center gap-3"
        >
          <AulaAvatar :name="fullName" :photo="user?.photo_url" :size="38" />
          <div class="min-w-0 flex-1">
            <div
              class="font-display text-adm-base font-bold text-secondary-900 tracking-tight truncate"
            >
              {{ fullName }}
            </div>
            <div class="text-adm-sm text-secondary-500 truncate mt-0.5">
              {{ user?.email }}
            </div>
          </div>
        </div>

        <!-- "Mi cuenta" en los tres roles: el perfil ya no es del alumno. -->
        <div class="py-1.5">
          <div
            class="adm-nav-item flex items-center gap-2.5 px-3.5 py-2.5 rounded-adm-sm cursor-pointer text-adm-base text-secondary-900"
            @click="goAccount"
          >
            <HeroCore
              :path="mdiAccountCircleOutline"
              class="size-4 text-secondary-500"
            />
            <span class="flex-1">Mi cuenta</span>
          </div>
        </div>

        <!--
          Cambiar de vista: solo aparece con más de un rol. Con uno solo
          sería una lista de un elemento que no hace nada.
        -->
        <div v-if="hasMultipleRoles" class="py-1.5 border-t border-line-soft">
          <p
            class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em] px-3.5 py-1.5"
          >
            Cambiar de vista
          </p>

          <div
            v-for="role in classroomRoles"
            :key="role"
            class="adm-nav-item flex items-center gap-2.5 px-3.5 py-2.5 rounded-adm-sm cursor-pointer text-adm-base"
            :class="
              role === activeRole
                ? 'bg-accent-soft text-primary-600 font-semibold'
                : 'text-secondary-900'
            "
            @click="changeRole(role)"
          >
            <HeroCore
              :path="CLASSROOM_ROLE_ICON[role]"
              class="size-4"
              :class="
                role === activeRole ? 'text-primary-500' : 'text-secondary-500'
              "
            />
            <span class="flex-1">{{ CLASSROOM_ROLE_LABEL[role] ?? role }}</span>
            <HeroCore
              v-if="role === activeRole"
              :path="mdiCheck"
              class="size-4 text-primary-500"
            />
          </div>
        </div>

        <div class="h-px bg-line-soft mx-1.5" />

        <div
          class="adm-nav-item flex items-center gap-2.5 px-3.5 py-2.5 mt-1.5 rounded-adm-sm cursor-pointer text-adm-base text-danger-DEFAULT font-semibold"
          @click="askLogout"
        >
          <HeroCore :path="mdiLogoutVariant" class="size-4" />
          <span>Cerrar sesión</span>
        </div>
      </div>
    </transition>

    <ModalConfirmationUi
      v-model="confirmLogout"
      title="Cerrar sesión"
      description="¿Seguro que quieres cerrar tu sesión? Tendrás que volver a iniciar sesión para entrar al aula."
      description-class="text-center"
      :button-cancel="{ label: 'Cancelar' }"
      :button-confirm="{ label: 'Cerrar sesión', loading: loggingOut }"
      @cancel="confirmLogout = false"
      @confirm="logout"
    />
  </div>
</template>

<style scoped src="./classroom-user-menu.css"></style>
