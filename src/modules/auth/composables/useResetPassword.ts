import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { z } from "zod";
import { useFormFields } from "@/shared/composables/useFormFields";
import { safeRequest } from "@/shared/utils/request";
import { strictPassword } from "@/shared/utils/password-schema";
import { passwordRequirements } from "@/shared/utils/password-requirements";
import { useToastStore } from "@/shared/stores/useToastStore";
import { ErrorCode } from "@/shared/constants/error-code";
import { useCaptcha } from "@/shared/composables/useCaptcha";
import { useAuthVariant } from "./useAuthVariant";
import mfaService from "../services/mfa.service";
import type { AuthFailure } from "../utils/auth-alert";

/** El enlace trae 64 caracteres hexadecimales. */
const TOKEN_FORMAT = /^[a-f0-9]{64}$/i;

const schema = z
  .object({
    password: strictPassword("La nueva contraseña es obligatoria"),
    password_confirmation: z
      .string({ message: "Confirma la nueva contraseña" })
      .min(1, { message: "Confirma la nueva contraseña" }),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Las contraseñas no coinciden",
    path: ["password_confirmation"],
  });

/** Restablecer la contraseña con el enlace del correo (un solo uso, 30 min). */
export const useResetPassword = () => {
  const route = useRoute();
  const router = useRouter();
  const variant = useAuthVariant();
  const captcha = useCaptcha();

  const rawToken = route.query.token;
  const token = typeof rawToken === "string" ? rawToken : "";

  const loading = ref(false);
  const messageError = ref<string | null>(null);
  const captchaError = ref<string | null>(null);
  /** Código y estado HTTP del último fallo, para elegir el aviso. */
  const failure = ref<AuthFailure | null>(null);
  /** Enlace roto, vencido o ya usado: no hay formulario que mostrar. */
  const invalidLink = ref(!TOKEN_FORMAT.test(token));

  /*
   * El token ya está en memoria: se quita de la barra de direcciones y del
   * historial para que no quede visible, no se copie al compartir pantalla ni
   * viaje en un `Referer`. `replace` evita dejar otra entrada con él.
   */
  onMounted(() => {
    if (route.query.token !== undefined) void router.replace({ path: route.path });
  });

  const { fields, errors, handleSubmit } = useFormFields<{
    password: string;
    password_confirmation: string;
  }>({
    initialValues: { password: "", password_confirmation: "" },
    schema,
  });

  const requirements = computed(() =>
    passwordRequirements(fields.password.value ?? ""),
  );

  const matches = computed(
    () =>
      !!fields.password_confirmation.value &&
      fields.password_confirmation.value === fields.password.value,
  );

  const onSubmit = handleSubmit(async (values) => {
    if (loading.value) return;
    messageError.value = null;
    captchaError.value = null;

    if (!captcha.filled.value) {
      captchaError.value = "Escribe el código de la imagen.";
      return;
    }

    loading.value = true;
    const { status, error } = await safeRequest(
      () =>
        mfaService.resetPassword({
          token,
          ...values,
          ...captcha.payload(),
        }),
      { showAlert: false },
    );
    loading.value = false;

    if (status) {
      useToastStore().showToastSuccess({
        detail: "Contraseña actualizada. Ya puedes iniciar sesión.",
      });
      // `replace`: el enlace con el token no debe quedar en el historial.
      await router.replace({ name: variant.value.loginRoute });
      return;
    }

    if (error?.code === ErrorCode.RESET_TOKEN_INVALID) {
      invalidLink.value = true;
      return;
    }
    // El captcha ya se gastó: se pide otra imagen en cualquier fallo.
    void captcha.load();
    failure.value = { code: error?.code, httpCode: error?.httpCode, message: error?.message };
    messageError.value =
      error?.message ?? "No pudimos cambiar la contraseña. Inténtalo de nuevo.";
  });

  return {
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
  };
};
