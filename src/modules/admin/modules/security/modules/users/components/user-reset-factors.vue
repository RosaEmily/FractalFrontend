<script lang="ts" setup>
import { ref } from "vue";
import { mdiShieldOffOutline } from "@mdi/js";
import { ButtonCore, CardCore, HeroCore } from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";
import userService from "../services/user.service";

/**
 * Soporte: quita la verificación en dos pasos de OTRO usuario (por ejemplo, si
 * perdió el acceso a su correo y a sus códigos de recuperación). Es un cambio
 * sensible: el interceptor pide al administrador reconfirmar su identidad.
 */
const props = defineProps<{ userId: number | string }>();

/** Con `MFA_ENABLED=false` no hay factores que restablecer. */
const security = useSecurityConfigStore();
void security.ensureLoaded();

const confirming = ref(false);
const busy = ref(false);

const reset = async () => {
  if (busy.value) return;
  busy.value = true;
  const { status } = await safeRequest(() =>
    userService.resetFactors(props.userId),
  );
  busy.value = false;
  confirming.value = false;
  if (status) {
    useToastStore().showToastSuccess({
      detail:
        "Verificación en dos pasos restablecida. El usuario fue avisado por correo.",
    });
  }
};
</script>

<template>
  <CardCore v-if="security.showMfa">
    <template #title>
      <span
        class="font-display text-adm-lg font-bold tracking-tight text-secondary-900"
      >
        Verificación en dos pasos
      </span>
    </template>

    <div class="flex flex-wrap items-center gap-3">
      <span
        class="inline-flex size-10 shrink-0 items-center justify-center rounded-adm-md bg-amber-soft text-amber-deep"
      >
        <HeroCore :path="mdiShieldOffOutline" class="size-5" />
      </span>
      <p
        class="min-w-0 flex-1 basis-64 text-adm-sm leading-relaxed text-secondary-500"
      >
        Si este usuario perdió el acceso a su correo y a sus códigos de
        recuperación, puedes quitarle la verificación. Se cerrarán sus sesiones
        y podrá volver a activarla desde su perfil.
      </p>

      <ButtonCore
        v-if="!confirming"
        class="!w-auto max-sm:min-h-11"
        size="small"
        severity="danger"
        outlined
        label="Restablecer verificación"
        @click="confirming = true"
      />
    </div>

    <div
      v-if="confirming"
      role="alert"
      class="mt-4 flex flex-wrap items-center gap-3 rounded-adm-md border border-danger-line bg-danger-tint px-4 py-3"
    >
      <p class="min-w-0 flex-1 basis-56 text-adm-sm text-danger-deep">
        ¿Seguro? Su cuenta quedará protegida solo por la contraseña.
      </p>
      <ButtonCore
        class="!w-auto max-sm:min-h-11"
        size="small"
        severity="secondary"
        outlined
        label="Cancelar"
        :disabled="busy"
        @click="confirming = false"
      />
      <ButtonCore
        class="!w-auto max-sm:min-h-11"
        size="small"
        severity="danger"
        label="Sí, restablecer"
        :loading="busy"
        @click="reset"
      />
    </div>
  </CardCore>
</template>
