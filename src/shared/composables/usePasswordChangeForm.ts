import { computed, ref } from "vue";
import { z } from "zod";
import { strictPassword } from "@/shared/utils/password-schema";
import { passwordRequirements } from "@/shared/utils/password-requirements";
import { useFormFields } from "@/shared/composables/useFormFields";
import { useCaptcha } from "@/shared/composables/useCaptcha";
import { ErrorCode } from "@/shared/constants/error-code";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import profileService from "@/modules/admin/modules/profile/services/profile.service";
import type { ChangePasswordBodyDTO } from "@/modules/admin/modules/profile/dto/profile.dto";

/** Etiquetas de fortaleza; `tone` lo traduce cada vista a sus clases. */
const STRENGTH_LABELS = ["", "Débil", "Aceptable", "Buena", "Excelente"] as const;
const STRENGTH_TONES = ["none", "danger", "amber", "success", "success"] as const;
/** Largo a partir del cual una contraseña válida pasa de "Buena" a "Excelente". */
const EXCELLENT_LENGTH = 14;

/** Misma política que la API (`StrongPassword` estricta). */
const formSchema = z
  .object({
    current_password: z
      .string({ message: "Debes ingresar tu contraseña actual" })
      .min(1, { message: "Debes ingresar tu contraseña actual" })
      .max(1024, { message: "Contraseña demasiado larga" }),
    password: strictPassword("La nueva contraseña es obligatoria"),
    password_confirmation: z
      .string({ message: "Debes confirmar la nueva contraseña" })
      .min(1, { message: "Debes confirmar la nueva contraseña" }),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Las contraseñas no coinciden",
    path: ["password_confirmation"],
  })
  .refine((data) => data.password !== data.current_password, {
    message: "La nueva contraseña debe ser distinta de la actual",
    path: ["password"],
  });

/**
 * Formulario de cambio de contraseña compartido por el aula (modal) y el
 * perfil del admin: schema, requisitos en vivo, fortaleza, captcha y envío.
 *
 * El captcha es obligatorio y de un solo uso: se pide otra imagen tras cada
 * intento. La reconfirmación (428) la resuelve el interceptor sin tocar el
 * formulario; la imagen vence a los 90 s, así que si la persona tarda en el
 * diálogo se le pide escribir una nueva.
 */
export function usePasswordChangeForm(onChanged: (revoked: number) => void) {
  const { fields, errors, handleSubmit, resetForm, setFieldError } =
    useFormFields<ChangePasswordBodyDTO>({
      initialValues: {
        current_password: null,
        password: null,
        password_confirmation: null,
      },
      schema: formSchema,
    });

  const captcha = useCaptcha();
  const captchaError = ref<string | null>(null);

  /** Requisitos en vivo: el usuario ve qué le falta antes de enviar. */
  const requirements = computed(() =>
    passwordRequirements(fields.password.value ?? "", fields.current_password.value),
  );

  /** 0-4: débil si faltan requisitos, buena al cumplirlos y excelente con 14+. */
  const strength = computed(() => {
    const value = fields.password.value ?? "";
    if (!value) return 0;
    const met = requirements.value.filter((r) => r.ok).length;
    const total = requirements.value.length;
    if (met < total) return met >= total - 2 ? 2 : 1;

    return value.length >= EXCELLENT_LENGTH ? 4 : 3;
  });

  const strengthLabel = computed(() => STRENGTH_LABELS[strength.value]);
  const strengthTone = computed(() => STRENGTH_TONES[strength.value]);

  const matches = computed(
    () =>
      !!fields.password_confirmation.value &&
      fields.password_confirmation.value === fields.password.value,
  );

  const submit = (setLoading: (value: boolean) => void) =>
    handleSubmit(async (values: ChangePasswordBodyDTO) => {
      captchaError.value = null;
      if (!captcha.filled.value) {
        captchaError.value = "Escribe el código de la imagen.";

        return;
      }

      setLoading(true);
      const { status, data, error } = await safeRequest(
        () =>
          profileService.changePassword({
            ...values,
            ...captcha.payload(),
          }),
        { showAlert: false },
      );
      setLoading(false);

      // La imagen ya se gastó (acierte o no): siempre se pide otra.
      void captcha.load();

      if (status && !error) {
        onChanged(data ?? 0);

        return;
      }

      // La persona canceló la reconfirmación: no hubo ningún error que mostrar.
      if (error?.code === ErrorCode.REAUTH_CANCELLED) return;

      if (
        error?.code === ErrorCode.CAPTCHA_INVALID ||
        error?.code === ErrorCode.CAPTCHA_REQUIRED
      ) {
        captchaError.value = error.message;

        return;
      }

      // El 429 trae `details.retry_after`: no es un error de campo.
      if (error?.httpCode === 429) {
        useToastStore().showToastError({ detail: error.message });

        return;
      }

      // El backend responde campo a campo: cada error va junto a su input.
      if (error?.details && !Array.isArray(error.details)) {
        const details = error.details as Record<string, string[]>;
        const captchaMessage =
          details.captcha_answer?.[0] ?? details.captcha_token?.[0];
        if (captchaMessage) captchaError.value = captchaMessage;
        (Object.keys(details) as (keyof ChangePasswordBodyDTO)[]).forEach((key) => {
          setFieldError(key, details[key as string]?.[0]);
        });

        return;
      }

      useToastStore().showToastError({ detail: error?.message });
    });

  return {
    fields, errors, resetForm, requirements, strength, strengthLabel,
    strengthTone, matches, submit, captcha, captchaError,
  };
}
