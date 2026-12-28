<script setup lang="ts">
/** Paso 2 del inicio de sesión dentro del carnet. */
import { computed } from "vue";
import AuthIcon from "./AuthIcon.vue";
import AuthHead from "./AuthHead.vue";
import AuthAlert from "./AuthAlert.vue";
import OtpBoxes from "./OtpBoxes.vue";
import { useMfaStep } from "../../composables/useMfaStep";
import { toAuthAlert, type AuthAlert as Alert, type AuthFailure } from "../../utils/auth-alert";
import { ErrorCode } from "@/shared/constants/error-code";
import { formatDuration } from "@/shared/utils/format";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";
import type { MfaChallenge } from "../../models/mfa.model";
import type { AuthResponse } from "../../models/auth.model";

const challenge = defineModel<MfaChallenge>("challenge", { required: true });

const props = defineProps<{ onSession: (session: AuthResponse) => Promise<void> }>();

const emit = defineEmits<{ back: [message?: string, failure?: AuthFailure] }>();

const { code, useRecovery, loading, resending, error, failure, info, secondsLeft, toggleRecovery, submit, resend } =
  useMfaStep(challenge, {
    onSession: props.onSession,
    onExpired: (message) =>
      emit("back", message || "La verificación venció. Inicia sesión de nuevo.", {
        code: ErrorCode.MFA_CHALLENGE_EXPIRED,
      }),
  });

const config = useSecurityConfigStore();

const sent: Alert = {
  tone: "good",
  icon: "check",
  title: "Te enviamos un código nuevo",
  text: "Usa el más reciente; el anterior ya no sirve.",
};

const alert = computed(() => {
  if (error.value) return toAuthAlert(failure.value?.source ?? "mfa", failure.value);
  return info.value ? sent : null;
});

/** XXXXX-XXXXX en mayúsculas; se envía al completarse. */
const onRecovery = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const clean = input.value.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 10);
  input.value = clean.length > 5 ? `${clean.slice(0, 5)}-${clean.slice(5)}` : clean;
  code.value = input.value;
  if (clean.length === 10) submit();
};
</script>

<template>
  <AuthHead :icon="useRecovery ? 'key' : 'mail'" :title="useRecovery ? 'Código de recuperación' : 'Revisa tu correo'">
    <template v-if="useRecovery">
      Ingresa uno de los códigos de recuperación que guardaste al activar la verificación. Cada uno sirve una sola vez.
    </template>
    <template v-else>
      Escribe el código de 6 dígitos que enviamos a <strong>{{ challenge.email_hint ?? "tu correo" }}</strong>. Vence en
      {{ formatDuration(config.otpTtl) }}.
    </template>
  </AuthHead>

  <form novalidate @submit.prevent="submit">
    <AuthAlert :alert="alert" :message="error" />

    <div v-if="useRecovery" data-f="code">
      <label for="f-rec" class="flex items-baseline gap-1.5 mb-1.5 text-adm-base font-semibold text-secondary-900">Código de recuperación</label>
      <input
        id="f-rec"
        :value="code"
        name="rec"
        class="p-inputtext p-component w-full acc-mono"
        :class="{ 'p-invalid': !!error }"
        placeholder="•••••-•••••"
        maxlength="11"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        autofocus
        :disabled="loading"
        @input="onRecovery"
      />
    </div>
    <OtpBoxes v-else v-model="code" :disabled="loading" :invalid="!!error" @complete="submit" />

    <button id="send" type="submit" class="acc-send" :class="{ busy: loading }" :disabled="loading || !code.trim()">
      Verificar e ingresar<span><AuthIcon name="shield" /></span>
    </button>
  </form>

  <div class="acc-stack">
    <button
      v-if="!useRecovery"
      id="resend"
      type="button"
      class="acc-link brick"
      :disabled="secondsLeft > 0 || resending"
      @click="resend"
    >
      <AuthIcon name="mail" />
      {{ secondsLeft > 0 ? `Podrás pedir otro código en ${formatDuration(secondsLeft)}` : "Enviar un código nuevo" }}
    </button>
    <button v-if="challenge.recovery_available" type="button" class="acc-link muted" @click="toggleRecovery">
      {{ useRecovery ? "Usar el código del correo" : "Usar un código de recuperación" }}
    </button>
    <button type="button" class="acc-back" :disabled="loading" @click="emit('back')">
      <AuthIcon name="back" />Entrar con otra cuenta
    </button>
  </div>
</template>
