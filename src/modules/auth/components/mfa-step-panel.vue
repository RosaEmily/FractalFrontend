<script lang="ts" setup>
import { computed } from "vue";
import {
  mdiArrowLeft,
  mdiEmailFastOutline,
  mdiKeyOutline,
  mdiShieldKeyOutline,
} from "@mdi/js";
import {
  ButtonCore,
  HeroCore,
  MessageCore,
  InputOtpCore,
  InputRecoveryCore,
} from "@/shared/components";
import { formatDuration } from "@/shared/utils/format";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";
import { useMfaStep } from "../composables/useMfaStep";
import type { MfaChallenge } from "../models/mfa.model";
import type { AuthResponse } from "../models/auth.model";

/**
 * Paso 2 del inicio de sesión: código de 6 dígitos del correo, o un código de
 * recuperación. El código del correo va en casillas y se envía al completarse.
 */
const challenge = defineModel<MfaChallenge>("challenge", { required: true });

const props = defineProps<{
  onSession: (session: AuthResponse) => Promise<void>;
}>();

const emit = defineEmits<{ back: [message?: string] }>();

const {
  code,
  useRecovery,
  loading,
  resending,
  error,
  info,
  secondsLeft,
  toggleRecovery,
  submit,
  resend,
} = useMfaStep(challenge, {
  onSession: props.onSession,
  onExpired: (message) => emit("back", message),
});

const config = useSecurityConfigStore();
const mm = computed(() => formatDuration(secondsLeft.value));
</script>

<template>
  <span
    class="mb-4 inline-flex size-12 items-center justify-center rounded-adm-lg bg-accent-soft text-primary-500"
  >
    <HeroCore
      :path="useRecovery ? mdiKeyOutline : mdiEmailFastOutline"
      class="size-6"
    />
  </span>
  <span class="block font-mono text-adm-xs text-secondary-400 tracking-widest">
    VERIFICACIÓN EN DOS PASOS
  </span>
  <h2
    class="font-display text-[2rem] font-bold text-secondary-900 mt-2.5 mb-1.5 tracking-tight leading-none"
  >
    {{ useRecovery ? "Código de recuperación" : "Revisa tu correo" }}
  </h2>
  <p class="text-adm-md text-secondary-500 mb-7">
    <template v-if="useRecovery">
      Ingresa uno de los códigos de recuperación que guardaste al activar la
      verificación. Cada uno sirve una sola vez.
    </template>
    <template v-else>
      Te enviamos un código de 6 dígitos a
      <strong class="text-secondary-900">{{
        challenge.email_hint ?? "tu correo"
      }}</strong>. Vence en {{ formatDuration(config.otpTtl) }}.
    </template>
  </p>

  <form class="space-y-4" @submit.prevent="submit">
    <MessageCore v-if="error" :text="error" severity="error" />
    <MessageCore v-else-if="info" :text="info" severity="success" />

    <InputRecoveryCore
      v-if="useRecovery"
      v-model="code"
      label="Código de recuperación"
      required
      :disabled="loading"
      :invalid="!!error"
      autofocus
      @complete="submit"
    />
    <InputOtpCore
      v-else
      v-model="code"
      label="Código de verificación"
      required
      :disabled="loading"
      :invalid="!!error"
      autofocus
      @complete="submit"
    />

    <ButtonCore
      type="submit"
      label="Verificar y entrar"
      :loading="loading"
      :disabled="!code.trim()"
    >
      <template #icon>
        <HeroCore :path="mdiShieldKeyOutline" class="size-3.5" />
      </template>
    </ButtonCore>
  </form>

  <div class="mt-5 flex flex-col gap-2.5 text-adm-sm">
    <button
      v-if="!useRecovery"
      type="button"
      class="inline-flex items-center gap-1.5 self-start text-primary-500 hover:opacity-70 disabled:cursor-not-allowed disabled:text-secondary-400 disabled:hover:opacity-100"
      :disabled="secondsLeft > 0 || resending"
      @click="resend"
    >
      <HeroCore :path="mdiEmailFastOutline" class="size-3.5" />
      {{
        secondsLeft > 0
          ? `Podrás pedir otro código en ${mm}`
          : "Enviar un código nuevo"
      }}
    </button>

    <button
      v-if="challenge.recovery_available"
      type="button"
      class="self-start text-secondary-500 underline-offset-2 hover:underline"
      @click="toggleRecovery"
    >
      {{
        useRecovery
          ? "Usar el código del correo"
          : "Usar un código de recuperación"
      }}
    </button>

    <button
      type="button"
      class="inline-flex items-center gap-1.5 self-start text-secondary-500 hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-50"
      :disabled="loading"
      @click="emit('back')"
    >
      <HeroCore :path="mdiArrowLeft" class="size-3.5" />
      Volver al inicio de sesión
    </button>
  </div>
</template>
