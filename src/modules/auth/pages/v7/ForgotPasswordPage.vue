<script setup lang="ts">
import { computed } from "vue";
import AuthShell from "../../components/v7/AuthShell.vue";
import AuthHead from "../../components/v7/AuthHead.vue";
import AuthField from "../../components/v7/AuthField.vue";
import AuthAlert from "../../components/v7/AuthAlert.vue";
import AuthCaptcha from "../../components/v7/AuthCaptcha.vue";
import AuthIcon from "../../components/v7/AuthIcon.vue";
import { useForgotPassword } from "../../composables/useForgotPassword";
import { toAuthAlert } from "../../utils/auth-alert";
import { formatDuration } from "@/shared/utils/format";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";

const { variant, captcha, fields, errors, loading, sent, messageError, failure, captchaError, onSubmit } =
  useForgotPassword();
const config = useSecurityConfigStore();

const alert = computed(() =>
  messageError.value ? toAuthAlert("forgot", failure.value, navigator.onLine) : null,
);
</script>

<template>
  <AuthShell :door="variant.zone">
    <!-- Solo se llega aquí si la cuenta existe y se encoló el correo. -->
    <div v-if="sent" role="status">
      <AuthHead icon="mail" title="Revisa tu correo">
        Enviamos a <strong>{{ fields.email.value }}</strong> un enlace para elegir una contraseña nueva. Vence en
        {{ formatDuration(config.resetTtl) }} y solo funciona una vez.
      </AuthHead>
      <p class="acc-small">
        ¿No llega? Revisa la carpeta de spam o espera {{ formatDuration(config.resetCooldown) }} antes de pedir otro enlace.
      </p>
    </div>

    <template v-else>
      <AuthHead icon="key" title="Recupera tu acceso">
        Escribe tu correo y te enviamos un enlace para cambiar la contraseña.
      </AuthHead>
      <form novalidate @submit.prevent="onSubmit">
        <AuthAlert :alert="alert" :message="messageError" />
        <AuthField
          v-model="fields.email.value"
          name="email"
          label="Correo electrónico"
          autocomplete="email"
          inputmode="email"
          :error="errors.email"
        />
        <AuthCaptcha
          v-model:answer="captcha.answer.value"
          :image="captcha.image.value"
          :loading="captcha.loading.value"
          :failed="captcha.failed.value"
          :error="captchaError"
          @refresh="captcha.load()"
        />
        <button id="send" type="submit" class="acc-send" :class="{ busy: loading }" :disabled="loading">
          Enviar enlace<span><AuthIcon name="mail" /></span>
        </button>
      </form>
    </template>

    <RouterLink class="acc-back" :to="{ name: variant.loginRoute }">
      <AuthIcon name="back" />{{ sent ? "Volver a ingresar" : "Ya la recordé, quiero entrar" }}
    </RouterLink>
  </AuthShell>
</template>
