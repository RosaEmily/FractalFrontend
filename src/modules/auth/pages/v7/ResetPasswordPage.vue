<script setup lang="ts">
import { computed } from "vue";
import AuthShell from "../../components/v7/AuthShell.vue";
import AuthHead from "../../components/v7/AuthHead.vue";
import AuthField from "../../components/v7/AuthField.vue";
import AuthAlert from "../../components/v7/AuthAlert.vue";
import AuthCaptcha from "../../components/v7/AuthCaptcha.vue";
import AuthIcon from "../../components/v7/AuthIcon.vue";
import { useResetPassword } from "../../composables/useResetPassword";
import { toAuthAlert } from "../../utils/auth-alert";

const {
  variant,
  captcha,
  fields,
  errors,
  requirements,
  matches,
  loading,
  messageError,
  failure,
  captchaError,
  invalidLink,
  onSubmit,
} = useResetPassword();

const alert = computed(() =>
  messageError.value ? toAuthAlert("reset", failure.value, navigator.onLine) : null,
);
</script>

<template>
  <AuthShell :door="variant.zone">
    <!-- Enlace roto, vencido o ya usado: mismo mensaje para los tres casos. -->
    <template v-if="invalidLink">
      <div role="alert">
        <AuthHead icon="broken" title="Enlace no válido" amber>
          El enlace venció o ya se usó. Pide uno nuevo para elegir tu contraseña.
        </AuthHead>
      </div>
      <RouterLink class="acc-dark" :to="{ name: variant.forgotRoute }">
        Pedir un enlace nuevo<AuthIcon name="go" />
      </RouterLink>
    </template>

    <template v-else>
      <AuthHead icon="lock" title="Crea tu nueva contraseña">
        Al guardarla se cerrarán todas tus sesiones abiertas.
      </AuthHead>
      <form novalidate @submit.prevent="onSubmit">
        <AuthAlert :alert="alert" :message="messageError" />
        <AuthField
          v-model="fields.password.value"
          name="password"
          type="password"
          label="Nueva contraseña"
          autocomplete="new-password"
          :error="errors.password"
        />
        <AuthField
          v-model="fields.password_confirmation.value"
          name="password_confirmation"
          type="password"
          label="Confirmar contraseña"
          autocomplete="new-password"
          :error="errors.password_confirmation"
        />
        <p v-if="matches" class="acc-match" role="status"><AuthIcon name="check" /> Las contraseñas coinciden</p>
        <ul class="acc-reqs" aria-label="Requisitos">
          <li v-for="req in requirements" :key="req.label" :class="{ ok: req.ok }">
            <AuthIcon :key="String(req.ok)" :name="req.ok ? 'check' : 'ring'" />
            <span>{{ req.label }}</span><span class="sr-only">{{ req.ok ? " (cumplido)" : " (pendiente)" }}</span>
          </li>
        </ul>
        <AuthCaptcha
          v-model:answer="captcha.answer.value"
          :image="captcha.image.value"
          :loading="captcha.loading.value"
          :failed="captcha.failed.value"
          :error="captchaError"
          @refresh="captcha.load()"
        />
        <button id="send" type="submit" class="acc-send" :class="{ busy: loading }" :disabled="loading">
          Guardar contraseña<span><AuthIcon name="check" /></span>
        </button>
      </form>
    </template>
  </AuthShell>
</template>
