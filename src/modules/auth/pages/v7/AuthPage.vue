<script setup lang="ts">
import { useLogin } from "../../composables/useLogin";
import AuthShell from "../../components/v7/AuthShell.vue";
import LoginPanel from "../../components/v7/LoginPanel.vue";
import MfaPanel from "../../components/v7/MfaPanel.vue";
import RolePanel from "../../components/v7/RolePanel.vue";
import AuthCaptcha from "../../components/v7/AuthCaptcha.vue";

const {
  fields,
  errors,
  loading,
  messageError,
  failure,
  done,
  variant,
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
  <AuthShell :door="variant.zone" :solo="pendingRoles.length > 0" :done="done">
    <!-- Con la sesión creada y más de un rol, el formulario ya cumplió. -->
    <RolePanel v-if="pendingRoles.length" :roles="pendingRoles" @choose="chooseRole" />
    <!-- La contraseña fue correcta y falta el código: todavía no hay sesión. -->
    <MfaPanel
      v-else-if="challenge"
      v-model:challenge="challenge"
      :on-session="onMfaSession"
      @back="backToPassword"
    />
    <LoginPanel
      v-else
      v-model:email="fields.email.value"
      v-model:password="fields.password.value"
      :variant="variant"
      :wrong-door="wrongDoor"
      :message-error="messageError"
      :failure="failure"
      :loading="loading"
      :errors="errors"
      @submit="onSubmit"
    >
      <template #captcha>
        <AuthCaptcha
          v-model:answer="captcha.answer.value"
          :image="captcha.image.value"
          :loading="captcha.loading.value"
          :failed="captcha.failed.value"
          @refresh="captcha.load()"
        />
      </template>
    </LoginPanel>
  </AuthShell>
</template>
