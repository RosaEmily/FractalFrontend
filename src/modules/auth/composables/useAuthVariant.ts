import { computed } from "vue";
import { useRoute } from "vue-router";
import { LOGIN_VARIANTS, type LoginVariantKey } from "../constants/login";

/**
 * Qué puerta es esta pantalla (panel o aula). La ruta lo declara en
 * `meta.loginVariant`; sin el dato se asume el panel.
 */
export const useAuthVariant = () => {
  const route = useRoute();

  return computed(
    () =>
      LOGIN_VARIANTS[(route.meta.loginVariant as LoginVariantKey) ?? "admin"],
  );
};
