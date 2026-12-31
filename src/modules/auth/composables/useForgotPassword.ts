import { ref } from "vue";
import { z } from "zod";
import { useFormFields } from "@/shared/composables/useFormFields";
import { safeRequest } from "@/shared/utils/request";
import { useAuthVariant } from "./useAuthVariant";
import { useCaptcha } from "@/shared/composables/useCaptcha";
import mfaService from "../services/mfa.service";
import type { AuthFailure } from "../utils/auth-alert";

const schema = z.object({
  email: z
    .string()
    .min(1, "Ingresa tu correo")
    .email("Correo inválido")
    .max(150, "Máximo 150 caracteres"),
});

/**
 * «Olvidé mi contraseña»: pide el correo y resuelve el captcha (siempre, para
 * que el formulario no sirva para mandar correos en masa). Si el correo no
 * tiene una cuenta activa, la API lo avisa y se marca en el campo.
 */
export const useForgotPassword = () => {
  const variant = useAuthVariant();
  const captcha = useCaptcha();

  const loading = ref(false);
  const sent = ref(false);
  const messageError = ref<string | null>(null);
  const captchaError = ref<string | null>(null);
  /** Código y estado HTTP del último fallo, para elegir el aviso. */
  const failure = ref<AuthFailure | null>(null);

  /** El correo escrito en el login viaja en el estado de navegación, no en la URL. */
  const emailFromLogin = (): string => {
    const value = (history.state as { loginEmail?: unknown } | null)
      ?.loginEmail;
    return typeof value === "string" && value.length <= 150 ? value.trim() : "";
  };

  const { fields, errors, handleSubmit, setFieldError } = useFormFields<{
    email: string;
  }>({
    initialValues: { email: emailFromLogin() },
    schema,
  });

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
        mfaService.forgotPassword({
          email: values.email,
          zone: variant.value.zone,
          ...captcha.payload(),
        }),
      { showAlert: false },
    );
    loading.value = false;

    if (status) {
      sent.value = true;
      return;
    }

    // El token del captcha ya se gastó: se pide otra imagen en cualquier fallo.
    void captcha.load();
    // Correo sin cuenta activa: el aviso va en el propio campo del correo.
    const emailIssue = (error?.details as { email?: string[] } | undefined)
      ?.email?.[0];
    if (emailIssue) {
      setFieldError("email", emailIssue);
      return;
    }
    failure.value = { code: error?.code, httpCode: error?.httpCode, message: error?.message };
    messageError.value =
      error?.message ?? "No pudimos procesar la solicitud. Inténtalo de nuevo.";
  });

  return {
    variant,
    captcha,
    fields,
    errors,
    loading,
    sent,
    messageError,
    failure,
    captchaError,
    onSubmit,
  };
};
