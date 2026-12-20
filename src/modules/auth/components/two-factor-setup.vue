<script lang="ts" setup>
import { mdiEmailFastOutline, mdiLockOutline } from "@mdi/js";
import {
  ButtonCore,
  HeroCore,
  InputPasswordCore,
  InputOtpCore,
  MessageCore,
} from "@/shared/components";
import { useTwoFactorSetup } from "../composables/useTwoFactorSetup";
import CodeCountdown from "./code-countdown.vue";
import RecoveryCodesView from "./recovery-codes-view.vue";
import StepIndicator from "./step-indicator.vue";

/** Asistente de activación DENTRO de la tarjeta (sin modal): contraseña → código → recuperación. */
const emit = defineEmits<{ cancel: []; finished: [] }>();

const STEPS = ["Contraseña", "Código", "Recuperación"];

const {
  step,
  stepIndex,
  password,
  code,
  loading,
  error,
  secondsLeft,
  recoveryCodes,
  submit,
  send,
  back,
} = useTwoFactorSetup();
</script>

<template>
  <section
    class="overflow-hidden rounded-adm-md border border-line bg-surface-paper"
    aria-label="Activar verificación en dos pasos"
  >
    <div class="border-b border-line-soft bg-admin-bg px-4 py-3.5 sm:px-6">
      <StepIndicator :steps="STEPS" :current="stepIndex" />
    </div>

    <!-- Si ya tenía códigos vigentes el API no entrega otros: no hay nada que mostrar. -->
    <div
      v-if="step === 'codes' && !recoveryCodes.length"
      class="flex flex-col items-center gap-4 p-4 text-center sm:p-6"
    >
      <p class="text-adm-lg font-semibold text-secondary-900">
        Verificación activada
      </p>
      <p class="text-adm-sm leading-relaxed text-secondary-500">
        Sigues usando los códigos de recuperación que ya tenías.
      </p>
      <ButtonCore
        class="!w-auto max-sm:min-h-11"
        size="small"
        label="Terminar"
        @click="emit('finished')"
      />
    </div>

    <div v-else-if="step === 'codes'" class="p-4 sm:p-6">
      <RecoveryCodesView
        :codes="recoveryCodes"
        action-label="Terminar"
        @saved="emit('finished')"
      />
    </div>

    <form v-else @submit.prevent="submit">
      <div class="space-y-5 p-4 sm:p-6">
        <div aria-live="polite">
          <MessageCore v-if="error" :text="error" severity="error" />
        </div>

        <template v-if="step === 'password'">
          <div class="mx-auto flex max-w-sm flex-col items-center gap-5 py-2">
            <div class="flex flex-col items-center gap-3 text-center">
              <span
                class="inline-flex size-14 items-center justify-center rounded-pill bg-accent-soft text-primary-500"
              >
                <HeroCore :path="mdiLockOutline" class="size-6" />
              </span>
              <div>
                <p class="text-adm-lg font-semibold text-secondary-900">
                  Confirma que eres tú
                </p>
                <p class="mt-1 text-adm-sm leading-relaxed text-secondary-500">
                  Escribe tu contraseña para empezar. Luego te enviaremos un
                  código de 6 dígitos a tu correo.
                </p>
              </div>
            </div>
            <div class="w-full">
              <InputPasswordCore
                v-model="password"
                label="Contraseña"
                required
                toggle-mask
                :feedback="false"
                autocomplete="current-password"
                autofocus
              />
            </div>
          </div>
        </template>

        <template v-else>
          <div class="mx-auto flex max-w-sm flex-col items-center gap-5 py-2">
            <div class="flex flex-col items-center gap-3 text-center">
              <span
                class="inline-flex size-14 items-center justify-center rounded-pill bg-accent-soft text-primary-500"
              >
                <HeroCore :path="mdiEmailFastOutline" class="size-6" />
              </span>
              <div>
                <p class="text-adm-lg font-semibold text-secondary-900">
                  Revisa tu correo
                </p>
                <p class="mt-1 text-adm-sm leading-relaxed text-secondary-500">
                  Te enviamos un código de 6 dígitos. Escríbelo para activar la
                  verificación.
                </p>
              </div>
            </div>

            <div class="flex w-full justify-center [&_label]:sr-only">
              <InputOtpCore
                v-model="code"
                label="Código de verificación"
                required
                :disabled="loading"
                :invalid="!!error"
                autofocus
                @complete="submit"
              />
            </div>

            <CodeCountdown :seconds="secondsLeft" />

            <button
              type="button"
              class="inline-flex items-center gap-1.5 text-adm-sm font-semibold text-primary-500 hover:opacity-70 disabled:cursor-not-allowed disabled:font-normal disabled:text-secondary-400 disabled:hover:opacity-100 max-sm:min-h-11"
              :disabled="secondsLeft > 0 || loading"
              @click="send"
            >
              {{
                secondsLeft > 0
                  ? "Podrás pedir otro código cuando este venza"
                  : "Enviar un código nuevo"
              }}
            </button>
          </div>
        </template>
      </div>

      <div
        class="flex justify-end gap-2 border-t border-line-soft bg-admin-bg px-4 py-3.5 sm:px-6"
      >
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
          @click="emit('cancel')"
        />
        <ButtonCore
          class="!w-auto max-sm:min-h-11"
          size="small"
          type="submit"
          :label="step === 'password' ? 'Continuar' : 'Confirmar y activar'"
          :loading="loading"
        />
      </div>
    </form>
  </section>
</template>
