<script lang="ts" setup>
import {
  mdiAlertCircleOutline,
  mdiEmailFastOutline,
  mdiKeyOutline,
  mdiShieldLockOutline,
} from "@mdi/js";
import {
  ButtonCore,
  HeroCore,
  InputPasswordCore,
  InputOtpCore,
  InputRecoveryCore,
  MessageCore,
  ModalCore,
} from "@/shared/components";
import { useReauthDialog } from "../composables/useReauthDialog";
import CodeCountdown from "./code-countdown.vue";
import StepIndicator from "./step-indicator.vue";

/**
 * Diálogo GLOBAL de reconfirmación (se monta una vez en `App.vue`). Aparece solo
 * cuando la API pide confirmar la identidad antes de un cambio: contraseña y,
 * con doble factor activo, el código. Al terminar la acción original se reintenta.
 */
const {
  visible,
  step,
  steps,
  stepIndex,
  password,
  code,
  useRecovery,
  loading,
  error,
  secondsLeft,
  submit,
  resend,
  toggleRecovery,
  back,
  cancel,
} = useReauthDialog();
</script>

<template>
  <ModalCore
    :model-value="visible"
    modal
    content-class="max-h-[75dvh] overflow-y-auto"
    :draggable="false"
    :close-on-escape="true"
    :style="{ width: '28rem' }"
    :breakpoints="{ '40rem': '95vw' }"
    @update:model-value="(open?: boolean) => !open && cancel()"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <span
          class="inline-flex size-10 shrink-0 items-center justify-center rounded-adm-md bg-accent-soft text-primary-500"
        >
          <HeroCore :path="mdiShieldLockOutline" class="size-6" />
        </span>
        <div class="min-w-0">
          <p
            class="font-display text-adm-lg font-bold leading-tight text-secondary-900"
          >
            Confirma que eres tú
          </p>
          <p class="text-adm-sm text-secondary-500">
            Por seguridad, este cambio necesita tu confirmación.
          </p>
        </div>
      </div>
    </template>

    <form class="space-y-5" @submit.prevent="submit">
      <StepIndicator
        v-if="steps.length > 1"
        :steps="steps"
        :current="stepIndex"
      />

      <div v-if="step === 'password'" aria-live="polite">
        <MessageCore v-if="error" :text="error" severity="error" />
      </div>

      <template v-if="step === 'password'">
        <InputPasswordCore
          v-model="password"
          label="Contraseña"
          required
          toggle-mask
          :feedback="false"
          autocomplete="current-password"
          autofocus
        />
        <p
          v-if="steps.length > 1"
          class="text-adm-sm leading-relaxed text-secondary-500"
        >
          Luego te enviaremos un código de 6 dígitos a tu correo.
        </p>
      </template>

      <div v-else class="mx-auto flex max-w-sm flex-col items-center gap-4">
        <div class="flex flex-col items-center gap-3 text-center">
          <span
            class="inline-flex size-14 items-center justify-center rounded-pill bg-accent-soft text-primary-500"
          >
            <HeroCore
              :path="useRecovery ? mdiKeyOutline : mdiEmailFastOutline"
              class="size-6"
            />
          </span>
          <div>
            <p class="text-adm-lg font-semibold text-secondary-900">
              {{ useRecovery ? "Código de recuperación" : "Revisa tu correo" }}
            </p>
            <p class="mt-1 text-adm-sm leading-relaxed text-secondary-500">
              <template v-if="useRecovery">
                Escribe uno de tus códigos de recuperación. Cada uno sirve una
                sola vez.
              </template>
              <template v-else>
                Te enviamos un código de 6 dígitos para confirmar este cambio.
              </template>
            </p>
          </div>
        </div>

        <div class="flex w-full justify-center [&_label]:sr-only">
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
        </div>

        <p
          v-if="error"
          role="alert"
          class="flex items-center gap-1.5 text-center text-adm-sm font-medium text-danger-DEFAULT"
        >
          <HeroCore :path="mdiAlertCircleOutline" class="size-4 shrink-0" />
          {{ error }}
        </p>

        <template v-if="!useRecovery">
          <CodeCountdown :seconds="secondsLeft" />
          <button
            type="button"
            class="inline-flex items-center gap-1.5 text-adm-sm font-semibold text-primary-500 hover:opacity-70 disabled:cursor-not-allowed disabled:font-normal disabled:text-secondary-400 disabled:hover:opacity-100 max-sm:min-h-11"
            :disabled="secondsLeft > 0 || loading"
            @click="resend"
          >
            {{
              secondsLeft > 0
                ? "Podrás pedir otro código cuando este venza"
                : "Enviar un código nuevo"
            }}
          </button>
        </template>

        <button
          type="button"
          class="text-adm-sm text-secondary-500 underline-offset-2 hover:text-secondary-900 hover:underline max-sm:min-h-11"
          @click="toggleRecovery"
        >
          {{
            useRecovery
              ? "Usar el código del correo"
              : "Usar un código de recuperación"
          }}
        </button>
      </div>

      <div class="flex justify-end gap-2 border-t border-line-soft pt-4">
        <ButtonCore
          v-if="step === 'code'"
          class="!w-auto max-sm:min-h-11"
          size="small"
          severity="secondary"
          outlined
          label="Atrás"
          @click="back"
        />
        <ButtonCore
          v-else
          class="!w-auto max-sm:min-h-11"
          size="small"
          severity="secondary"
          outlined
          label="Cancelar"
          @click="cancel"
        />
        <ButtonCore
          class="!w-auto max-sm:min-h-11"
          size="small"
          type="submit"
          :label="
            step === 'password' && steps.length > 1 ? 'Continuar' : 'Confirmar'
          "
          :loading="loading"
        />
      </div>
    </form>
  </ModalCore>
</template>
