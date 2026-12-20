<script lang="ts" setup>
import {
  mdiArrowLeft,
  mdiEmailCheckOutline,
  mdiEmailFastOutline,
} from "@mdi/js";
import {
  ButtonCore,
  HeroCore,
  InputTextCore,
  MessageCore,
} from "@/shared/components";
import AuthShell from "../components/AuthShell.vue";
import { CaptchaFieldUi } from "@/shared/components";
import { useForgotPassword } from "../composables/useForgotPassword";
import { formatDuration } from "@/shared/utils/format";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";

const {
  variant,
  captcha,
  fields,
  errors,
  loading,
  sent,
  messageError,
  captchaError,
  onSubmit,
} = useForgotPassword();
const config = useSecurityConfigStore();
</script>

<template>
  <AuthShell :variant="variant">
    <!-- Confirmación: solo se llega aquí si la cuenta existe y se encoló el correo. -->
    <div v-if="sent" role="status">
      <span
        class="flex size-12 items-center justify-center rounded-full bg-accent-soft text-primary-500"
      >
        <HeroCore :path="mdiEmailCheckOutline" class="size-6" />
      </span>
      <h2
        class="font-display text-[2rem] font-bold text-secondary-900 mt-5 mb-1.5 tracking-tight leading-none"
      >
        Revisa tu correo
      </h2>
      <p class="text-adm-md text-secondary-500 mb-7">
        Enviamos a
        <strong class="text-secondary-900">{{ fields.email.value }}</strong> un
        enlace para elegir una contraseña nueva. Vence en {{ formatDuration(config.resetTtl) }} y solo
        funciona una vez.
      </p>
      <p class="text-adm-sm text-secondary-400 mb-6">
        ¿No llega? Revisa la carpeta de spam o espera {{ formatDuration(config.resetCooldown) }} antes de pedir
        otro enlace.
      </p>
    </div>

    <template v-else>
      <span class="font-mono text-adm-xs text-secondary-400 tracking-widest">
        RECUPERAR ACCESO
      </span>
      <h2
        class="font-display text-[2rem] font-bold text-secondary-900 mt-2.5 mb-1.5 tracking-tight leading-none"
      >
        ¿Olvidaste tu contraseña?
      </h2>
      <p class="text-adm-md text-secondary-500 mb-7">
        Escribe tu correo y te enviaremos un enlace para elegir una nueva.
      </p>

      <form class="space-y-4" @submit.prevent="onSubmit">
        <MessageCore
          v-if="messageError"
          :text="messageError"
          severity="error"
        />
        <InputTextCore
          v-model="fields.email.value"
          label="Correo electrónico"
          required
          autocomplete="email"
          inputmode="email"
          :invalid="!!errors.email"
          :message-error="errors.email"
        />
        <CaptchaFieldUi
          v-model:answer="captcha.answer.value"
          :image="captcha.image.value"
          :loading="captcha.loading.value"
          :failed="captcha.failed.value"
          :error="captchaError"
          @refresh="captcha.load()"
        />
        <ButtonCore type="submit" label="Enviar enlace" :loading="loading">
          <template #icon>
            <HeroCore :path="mdiEmailFastOutline" class="size-3.5" />
          </template>
        </ButtonCore>
      </form>
    </template>

    <RouterLink
      :to="{ name: variant.loginRoute }"
      class="inline-flex items-center gap-1.5 mt-5 text-adm-sm text-secondary-500 hover:opacity-70"
    >
      <HeroCore :path="mdiArrowLeft" class="size-3.5" />
      Volver al inicio de sesión
    </RouterLink>
  </AuthShell>
</template>
