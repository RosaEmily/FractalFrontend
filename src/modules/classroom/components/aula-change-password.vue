<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  mdiCheck,
  mdiCheckCircle,
  mdiCircleOutline,
  mdiShieldLockOutline,
} from "@mdi/js";
import {
  ButtonCore,
  CaptchaFieldUi,
  HeroCore,
  InputPasswordCore,
  ModalCore,
} from "@/shared/components";
import { usePasswordChangeForm } from "@/shared/composables/usePasswordChangeForm";

/**
 * Cambio de contraseña del aula (`AulaChangePasswordModal`, shell.jsx:396).
 *
 * ⚠️ No reusa `ChangePassword` del admin: ese viene envuelto en un `CardCore`
 * con su propio título, así que dentro de un modal el encabezado salía DOS
 * veces. Además el diseño apila los tres campos y cierra con un estado de
 * confirmación, no con un toast. La lógica (schema, requisitos, fortaleza)
 * es la misma que la del perfil del admin: `usePasswordChangeForm`.
 */
const emit = defineEmits<{ changed: [] }>();

/** El submit vive en el footer fijo, fuera del <form>: se enlaza por `form`. */
const FORM_ID = "aula-change-password-form";

const open = defineModel<boolean>("visible", { default: false });

const loading = ref(false);
/** Segundo paso: el diseño confirma dentro del modal antes de cerrarlo. */
const done = ref(false);
const revokedCount = ref(0);

const {
  fields,
  errors,
  resetForm,
  requirements,
  strength,
  strengthLabel,
  strengthTone,
  matches,
  submit,
  captcha,
  captchaError,
} = usePasswordChangeForm((revoked) => {
  revokedCount.value = revoked;
  done.value = true;
  emit("changed");
});

const TONE_CLASSES = {
  none: { bar: "bg-line", text: "text-secondary-400" },
  danger: { bar: "bg-danger-DEFAULT", text: "text-danger-DEFAULT" },
  amber: { bar: "bg-amber-DEFAULT", text: "text-amber-DEFAULT" },
  success: { bar: "bg-success-DEFAULT", text: "text-success-DEFAULT" },
} as const;

const strengthMeta = computed(() => ({
  label: strengthLabel.value,
  ...TONE_CLASSES[strengthTone.value],
}));

// Cada apertura empieza limpia: si no, se vería el éxito del cambio anterior.
watch(open, (visible) => {
  if (!visible) return;

  done.value = false;
  resetForm();
  // La imagen anterior pudo vencer (90 s): cada apertura pide una nueva.
  void captcha.load();
});

const onSubmit = submit((value) => (loading.value = value));
</script>

<template>
  <ModalCore v-model:visible="open" modal class="w-[min(27rem,92vw)]">
    <template #header>
      <div v-if="!done" class="flex items-center gap-3.5">
        <span
          class="inline-flex size-11 shrink-0 items-center justify-center rounded-adm-md bg-accent-soft text-primary-600"
        >
          <HeroCore :path="mdiShieldLockOutline" class="size-6" />
        </span>
        <div class="min-w-0">
          <p
            class="font-display text-adm-xl font-bold leading-tight text-secondary-900"
          >
            Cambiar contraseña
          </p>
          <p class="mt-0.5 text-adm-sm text-secondary-500">
            Protege tu cuenta y tus certificados.
          </p>
        </div>
      </div>
    </template>

    <!-- Paso 2: confirmación dentro del modal. -->
    <div v-if="done" class="flex flex-col items-center py-4 text-center">
      <span
        class="inline-flex size-16 items-center justify-center rounded-full bg-success-soft text-success-DEFAULT"
      >
        <HeroCore :path="mdiCheck" class="size-9" />
      </span>
      <p class="mt-4 font-display text-adm-xl font-bold text-secondary-900">
        ¡Contraseña actualizada!
      </p>
      <p class="mt-2 max-w-xs text-adm-base leading-relaxed text-secondary-500">
        {{
          revokedCount
            ? "Cerramos tus demás sesiones por seguridad. Esta sigue abierta."
            : "Tu sesión actual sigue abierta."
        }}
      </p>
      <div class="mt-6">
        <ButtonCore
          label="Listo"
          size="small"
          class="!w-auto"
          @click="open = false"
        />
      </div>
    </div>

    <!-- Paso 1: los tres campos APILADOS, no dos en fila. -->
    <form
      v-else
      :id="FORM_ID"
      class="flex flex-col gap-3.5"
      @submit.prevent="onSubmit"
    >
      <InputPasswordCore
        v-model="fields.current_password.value"
        label="Contraseña actual"
        autocomplete="current-password"
        toggle-mask
        :feedback="false"
        :invalid="!!errors.current_password"
        :message-error="errors.current_password"
      />
      <InputPasswordCore
        v-model="fields.password.value"
        label="Nueva contraseña"
        autocomplete="new-password"
        toggle-mask
        :feedback="false"
        :invalid="!!errors.password"
        :message-error="errors.password"
      />
      <div
        v-if="strength"
        class="-mt-1 flex items-center gap-3"
        aria-live="polite"
      >
        <div class="grid flex-1 grid-cols-4 gap-1">
          <span
            v-for="n in 4"
            :key="n"
            class="h-1.5 rounded-full transition-colors duration-200"
            :class="n <= strength ? strengthMeta.bar : 'bg-line'"
          />
        </div>
        <span
          class="w-20 text-right text-adm-xs font-semibold"
          :class="strengthMeta.text"
        >
          {{ strengthMeta.label }}
        </span>
      </div>
      <ul
        class="-mt-1 grid grid-cols-2 gap-x-3 gap-y-1.5"
        aria-label="Requisitos"
      >
        <li
          v-for="req in requirements"
          :key="req.label"
          class="flex items-center gap-1.5 text-adm-xs transition-colors"
          :class="req.ok ? 'text-success-DEFAULT' : 'text-secondary-400'"
        >
          <HeroCore
            :path="req.ok ? mdiCheckCircle : mdiCircleOutline"
            class="size-3.5 shrink-0"
          />
          {{ req.label }}
        </li>
      </ul>
      <InputPasswordCore
        v-model="fields.password_confirmation.value"
        label="Confirmar nueva contraseña"
        autocomplete="new-password"
        toggle-mask
        :feedback="false"
        :invalid="!!errors.password_confirmation"
        :message-error="errors.password_confirmation"
      />
      <p
        v-if="matches"
        class="-mt-1 flex items-center gap-1.5 text-adm-xs font-medium text-success-DEFAULT"
      >
        <HeroCore :path="mdiCheckCircle" class="size-3.5" />
        Las contraseñas coinciden
      </p>

      <CaptchaFieldUi
        v-model:answer="captcha.answer.value"
        :image="captcha.image.value"
        :loading="captcha.loading.value"
        :failed="captcha.failed.value"
        :error="captchaError"
        @refresh="captcha.load()"
      />

      <p
        class="rounded-adm-sm bg-surface-sand px-3.5 py-2.5 text-adm-xs leading-relaxed text-secondary-500"
      >
        Al cambiarla cerraremos tus demás sesiones. Esta seguirá abierta.
      </p>
    </form>

    <template v-if="!done" #footer>
      <ButtonCore
        label="Cancelar"
        size="small"
        text
        class="!w-auto"
        @click="open = false"
      />
      <ButtonCore
        label="Guardar"
        size="small"
        type="submit"
        class="!w-auto"
        :form="FORM_ID"
        :loading="loading"
      />
    </template>
  </ModalCore>
</template>
