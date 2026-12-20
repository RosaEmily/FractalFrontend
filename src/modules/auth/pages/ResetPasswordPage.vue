<script lang="ts" setup>
import {
  mdiCheckCircle,
  mdiCircleOutline,
  mdiLinkVariantOff,
  mdiLockCheckOutline,
} from "@mdi/js";
import {
  ButtonCore,
  CaptchaFieldUi,
  HeroCore,
  InputPasswordCore,
  MessageCore,
} from "@/shared/components";
import AuthShell from "../components/AuthShell.vue";
import { useResetPassword } from "../composables/useResetPassword";

const {
  variant,
  captcha,
  fields,
  errors,
  requirements,
  matches,
  loading,
  messageError,
  captchaError,
  invalidLink,
  onSubmit,
} = useResetPassword();
</script>

<template>
  <AuthShell :variant="variant">
    <!-- Enlace roto, vencido o ya usado: mismo mensaje para los tres casos. -->
    <div v-if="invalidLink" role="alert">
      <span
        class="flex size-12 items-center justify-center rounded-full bg-amber-soft text-amber-deep"
      >
        <HeroCore :path="mdiLinkVariantOff" class="size-6" />
      </span>
      <h2
        class="font-display text-[2rem] font-bold text-secondary-900 mt-5 mb-1.5 tracking-tight leading-none"
      >
        Enlace no válido
      </h2>
      <p class="text-adm-md text-secondary-500 mb-7">
        El enlace venció o ya se usó. Pide uno nuevo para elegir tu contraseña.
      </p>
      <RouterLink
        :to="{ name: variant.forgotRoute }"
        class="inline-flex w-full items-center justify-center rounded-pill bg-secondary-900 px-4 py-2.5 text-adm-sm font-semibold text-white transition-colors hover:bg-secondary-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
      >
        Pedir un enlace nuevo
      </RouterLink>
    </div>

    <template v-else>
      <span class="font-mono text-adm-xs text-secondary-400 tracking-widest">
        NUEVA CONTRASEÑA
      </span>
      <h2
        class="font-display text-[2rem] font-bold text-secondary-900 mt-2.5 mb-1.5 tracking-tight leading-none"
      >
        Elige tu contraseña
      </h2>
      <p class="text-adm-md text-secondary-500 mb-7">
        Al guardarla cerramos todas tus sesiones abiertas.
      </p>

      <form class="space-y-4" @submit.prevent="onSubmit">
        <MessageCore
          v-if="messageError"
          :text="messageError"
          severity="error"
        />
        <InputPasswordCore
          v-model="fields.password.value"
          label="Nueva contraseña"
          required
          toggle-mask
          :feedback="false"
          autocomplete="new-password"
          :invalid="!!errors.password"
          :message-error="errors.password"
        />
        <InputPasswordCore
          v-model="fields.password_confirmation.value"
          label="Confirmar contraseña"
          required
          toggle-mask
          :feedback="false"
          autocomplete="new-password"
          :invalid="!!errors.password_confirmation"
          :message-error="errors.password_confirmation"
        />

        <p
          v-if="matches"
          class="flex items-center gap-1.5 text-adm-xs font-medium text-success-DEFAULT"
        >
          <HeroCore :path="mdiCheckCircle" class="size-3.5" />
          Las contraseñas coinciden
        </p>

        <ul
          class="grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-adm-md border border-line-soft bg-admin-bg p-4 sm:grid-cols-2"
          aria-label="Requisitos"
        >
          <li
            v-for="req in requirements"
            :key="req.label"
            class="flex items-center gap-1.5 text-adm-sm transition-colors"
            :class="req.ok ? 'text-success-DEFAULT' : 'text-secondary-400'"
          >
            <HeroCore
              :path="req.ok ? mdiCheckCircle : mdiCircleOutline"
              class="size-4 shrink-0"
            />
            {{ req.label }}
          </li>
        </ul>

        <CaptchaFieldUi
          v-model:answer="captcha.answer.value"
          :image="captcha.image.value"
          :loading="captcha.loading.value"
          :failed="captcha.failed.value"
          :error="captchaError"
          @refresh="captcha.load()"
        />

        <ButtonCore
          type="submit"
          class="max-sm:min-h-11"
          label="Guardar contraseña"
          :loading="loading"
        >
          <template #icon>
            <HeroCore :path="mdiLockCheckOutline" class="size-3.5" />
          </template>
        </ButtonCore>
      </form>
    </template>
  </AuthShell>
</template>
