<script lang="ts" setup>
import { useLogin } from "../composables/useLogin";
import RoleChoice from "../components/role-choice.vue";
import LoginBrandPanel from "../components/LoginBrandPanel.vue";
import LoginFormPanel from "../components/LoginFormPanel.vue";

const {
  fields,
  errors,
  loading,
  messageError,
  variant,
  isClassroom,
  wrongDoor,
  pendingRoles,
  chooseRole,
  onSubmit,
} = useLogin();
</script>

<template>
  <!--
    Con la sesión ya creada y más de un rol, la pantalla es la elección de vista:
    el formulario ya cumplió su función y volver a mostrarlo haría creer que el
    acceso falló.
  -->
  <RoleChoice
    v-if="pendingRoles.length"
    :roles="pendingRoles"
    @choose="chooseRole"
  />

  <div v-else class="min-h-dvh flex flex-col bg-admin-bg">
    <!-- Franja de seguridad: el diseño la usa para dar contexto de acceso -->
    <div
      class="bg-secondary-900 text-white px-7 py-2 flex items-center justify-between font-mono text-adm-xs tracking-[0.08em]"
    >
      <span class="inline-flex items-center gap-2">
        <span class="size-1.5 rounded-pill bg-success-DEFAULT" />
        CONEXIÓN SEGURA · HTTPS
      </span>
      <span class="text-white/70">UTC-5 / LIMA</span>
    </div>

    <div class="flex-1 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] min-h-0">
      <LoginBrandPanel :variant="variant" />
      <LoginFormPanel
        v-model:email="fields.email.value"
        v-model:password="fields.password.value"
        :variant="variant"
        :is-classroom="isClassroom"
        :wrong-door="wrongDoor"
        :message-error="messageError"
        :loading="loading"
        :errors="errors"
        @submit="onSubmit"
      />
    </div>
  </div>
</template>
