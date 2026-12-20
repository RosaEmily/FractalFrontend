<script setup lang="ts">
import { computed, ref } from "vue";
import { mdiCheckCircle, mdiCircleOutline, mdiLightbulbOnOutline } from "@mdi/js";

import { useToastStore } from "@/shared/stores/useToastStore";
import { usePasswordChangeForm } from "@/shared/composables/usePasswordChangeForm";
import {
  ButtonCore,
  CaptchaFieldUi,
  CardCore,
  HeroCore,
  InputPasswordCore,
} from "@/shared/components";
import PasswordStatus from "./password-status.vue";

defineProps<{ lastChange?: string | null; sessionsCount: number }>();
const emit = defineEmits<{ (e: "changed"): void }>();

const loading = ref(false);

const {
  fields, errors, resetForm, requirements, strength, strengthLabel,
  strengthTone, matches, submit, captcha, captchaError,
} = usePasswordChangeForm((revoked) => {
  useToastStore().showToastSuccess({
    detail: revoked
      ? `Contraseña actualizada. Se cerraron ${revoked} sesión(es) en otros dispositivos.`
      : "Contraseña actualizada correctamente",
  });
  resetForm();
  emit("changed");
});

const TONE_CLASSES = {
  none: { bar: "bg-line", text: "text-secondary-400" },
  danger: { bar: "bg-danger-DEFAULT", text: "text-danger-DEFAULT" },
  amber: { bar: "bg-amber-DEFAULT", text: "text-amber-DEFAULT" },
  success: { bar: "bg-success-DEFAULT", text: "text-success-DEFAULT" },
} as const;

const tone = computed(() => TONE_CLASSES[strengthTone.value]);

const TIPS = [
  "Usa una frase larga en lugar de una palabra.",
  "No repitas contraseñas entre servicios.",
  "Revisa tus sesiones activas y cierra las que no reconozcas.",
];

const onSubmit = submit((value) => (loading.value = value));
</script>

<template>
  <CardCore class="h-full">
    <template #title>
      <span class="font-display text-adm-xl font-bold tracking-tight text-secondary-900">
        Cambiar contraseña
      </span>
    </template>

    <form @submit.prevent="onSubmit">
      <div class="space-y-5">
        <PasswordStatus :last-change="lastChange" :sessions-count="sessionsCount" />

        <p class="text-adm-sm text-secondary-500">
          Usa una contraseña única. Al cambiarla se cierran tus demás sesiones y
          solo queda abierta esta.
        </p>

        <InputPasswordCore
          v-model="fields.current_password.value"
          label="Contraseña actual"
          autocomplete="current-password"
          toggle-mask
          :feedback="false"
          :invalid="!!errors.current_password"
          :message-error="errors.current_password"
        />

        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <InputPasswordCore
            v-model="fields.password.value"
            label="Nueva contraseña"
            autocomplete="new-password"
            toggle-mask
            :feedback="false"
            :invalid="!!errors.password"
            :message-error="errors.password"
          />
          <InputPasswordCore
            v-model="fields.password_confirmation.value"
            label="Confirmar nueva contraseña"
            autocomplete="new-password"
            toggle-mask
            :feedback="false"
            :invalid="!!errors.password_confirmation"
            :message-error="errors.password_confirmation"
          />
        </div>

        <p
          v-if="matches"
          class="-mt-2 flex items-center gap-1.5 text-adm-xs font-medium text-success-DEFAULT"
        >
          <HeroCore :path="mdiCheckCircle" class="size-3.5" />
          Las contraseñas coinciden
        </p>

        <!-- Fortaleza y requisitos en vivo (misma lógica que el aula). -->
        <div class="rounded-adm-md border border-line-soft bg-admin-bg p-4">
          <div class="flex items-center gap-3" aria-live="polite">
            <div class="grid flex-1 grid-cols-4 gap-1">
              <span
                v-for="n in 4"
                :key="n"
                class="h-1.5 rounded-full transition-colors duration-200"
                :class="n <= strength ? tone.bar : 'bg-line'"
              />
            </div>
            <span class="w-20 text-right text-adm-xs font-semibold" :class="tone.text">
              {{ strengthLabel || "Sin escribir" }}
            </span>
          </div>
          <ul class="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2" aria-label="Requisitos">
            <li
              v-for="req in requirements"
              :key="req.label"
              class="flex items-center gap-1.5 text-adm-sm transition-colors"
              :class="req.ok ? 'text-success-DEFAULT' : 'text-secondary-400'"
            >
              <HeroCore :path="req.ok ? mdiCheckCircle : mdiCircleOutline" class="size-4 shrink-0" />
              {{ req.label }}
            </li>
          </ul>
        </div>

        <CaptchaFieldUi
          v-model:answer="captcha.answer.value"
          :image="captcha.image.value"
          :loading="captcha.loading.value"
          :failed="captcha.failed.value"
          :error="captchaError"
          @refresh="captcha.load()"
        />

        <!-- Consejos integrados en la misma tarjeta. -->
        <div class="rounded-adm-md border border-line-soft bg-surface-sand px-4 py-3.5">
          <p class="mb-2 flex items-center gap-1.5 font-mono text-adm-xs uppercase tracking-wider text-secondary-500">
            <HeroCore :path="mdiLightbulbOnOutline" class="size-3.5" />
            Consejos
          </p>
          <ul class="space-y-1.5">
            <li
              v-for="tip in TIPS"
              :key="tip"
              class="flex gap-2 text-adm-sm leading-relaxed text-secondary-600"
            >
              <span class="mt-2 size-1.5 shrink-0 rounded-full bg-primary-500" />
              {{ tip }}
            </li>
          </ul>
        </div>
      </div>

      <div
        class="flex gap-2.5 justify-end items-center mt-7 -mx-5 -mb-5 px-7 py-4.5 border-t border-line-soft bg-admin-bg rounded-b-adm-lg"
      >
        <ButtonCore
          class="!w-auto"
          type="submit"
          label="Actualizar contraseña"
          :loading="loading"
        />
      </div>
    </form>
  </CardCore>
</template>
