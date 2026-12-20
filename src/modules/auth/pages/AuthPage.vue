<script lang="ts" setup>
import { useLogin } from "../composables/useLogin";
import AuthShell from "../components/AuthShell.vue";
import RoleChoice from "../components/role-choice.vue";
import LoginFormPanel from "../components/LoginFormPanel.vue";
import MfaStepPanel from "../components/mfa-step-panel.vue";
import { CaptchaFieldUi } from "@/shared/components";

const {
  fields,
  errors,
  loading,
  messageError,
  variant,
  isClassroom,
  wrongDoor,
  pendingRoles,
  challenge,
  captcha,
  onMfaSession,
  backToPassword,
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

  <AuthShell v-else :variant="variant">
    <!-- Paso 2: la contraseña fue correcta, falta el código. Todavía no hay sesión. -->
    <MfaStepPanel
      v-if="challenge"
      v-model:challenge="challenge"
      :on-session="onMfaSession"
      @back="backToPassword"
    />
    <LoginFormPanel
      v-else
      v-model:email="fields.email.value"
      v-model:password="fields.password.value"
      :variant="variant"
      :is-classroom="isClassroom"
      :wrong-door="wrongDoor"
      :message-error="messageError"
      :loading="loading"
      :errors="errors"
      @submit="onSubmit"
    >
      <template #captcha>
        <CaptchaFieldUi
          v-model:answer="captcha.answer.value"
          :image="captcha.image.value"
          :loading="captcha.loading.value"
          :failed="captcha.failed.value"
          @refresh="captcha.load()"
        />
      </template>
    </LoginFormPanel>
  </AuthShell>
</template>
