<script lang="ts" setup>
import {
  mdiEmailFastOutline,
  mdiEmailLockOutline,
  mdiKeyOutline,
  mdiShieldCheckOutline,
  mdiShieldLockOutline,
} from "@mdi/js";
import { computed } from "vue";
import { ButtonCore, HeroCore } from "@/shared/components";
import { formatDuration } from "@/shared/utils/format";
import { useSecurityConfigStore } from "@/shared/stores/useSecurityConfigStore";
import BulkLoadError from "@/modules/admin/components/ui/bulk-load-error.vue";
import { useTwoFactorPanel } from "../composables/useTwoFactorPanel";
import TwoFactorActive from "./two-factor-active.vue";
import RecoveryCodesView from "./recovery-codes-view.vue";
import TwoFactorSetup from "./two-factor-setup.vue";

/**
 * Verificación en dos pasos del perfil: estado, activar (asistente dentro de la
 * tarjeta), desactivar y regenerar los códigos de recuperación. Sirve igual al
 * panel y al aula (cada uno lo envuelve en su tarjeta).
 */
const config = useSecurityConfigStore();

const benefits = computed(() => [
  {
    icon: mdiShieldLockOutline,
    text: "Protege tu cuenta aunque alguien conozca tu contraseña.",
  },
  {
    icon: mdiEmailFastOutline,
    text: `Recibes un código de 6 dígitos en tu correo; vence en ${formatDuration(config.otpTtl)}.`,
  },
  {
    icon: mdiKeyOutline,
    text: "Te damos códigos de recuperación por si pierdes acceso al correo.",
  },
]);

const {
  overview,
  loading,
  failed,
  setupOpen,
  confirming,
  busy,
  freshCodes,
  since,
  low,
  load,
  startSetup,
  finishSetup,
  disable,
  regenerate,
  savedFreshCodes,
} = useTwoFactorPanel();
</script>

<template>
  <div>
    <div v-if="loading" class="space-y-3" role="status" aria-label="Cargando">
      <div class="h-14 w-full animate-pulse rounded-adm-md bg-line-soft" />
      <div class="h-10 w-2/3 animate-pulse rounded-adm-md bg-line-soft" />
    </div>

    <BulkLoadError
      v-else-if="failed"
      message="No pudimos cargar tu verificación en dos pasos."
      @retry="load"
    />

    <!-- Códigos nuevos tras «Generar nuevos»: se ven una sola vez. -->
    <RecoveryCodesView
      v-else-if="freshCodes.length"
      :codes="freshCodes"
      action-label="Listo"
      @saved="savedFreshCodes"
    />

    <TwoFactorSetup
      v-else-if="setupOpen"
      @cancel="setupOpen = false"
      @finished="finishSetup"
    />

    <TwoFactorActive
      v-else-if="overview?.enabled"
      v-model:confirming="confirming"
      :recovery-left="overview.recovery_codes_left"
      :since="since"
      :low="low"
      :busy="busy"
      @regenerate="regenerate"
      @disable="disable"
    />

    <template v-else-if="overview">
      <div class="flex flex-wrap items-start gap-3.5">
        <span
          class="inline-flex size-11 shrink-0 items-center justify-center rounded-adm-md bg-accent-soft text-primary-500"
        >
          <HeroCore :path="mdiEmailLockOutline" class="size-6" />
        </span>

        <div class="min-w-0 flex-1 basis-56">
          <div class="flex flex-wrap items-center gap-2">
            <p class="text-adm-md font-semibold text-secondary-900">
              Código por correo
            </p>
            <span
              class="inline-flex items-center gap-1 rounded-pill bg-line-soft px-2 py-0.5 text-adm-xs font-semibold text-secondary-500"
            >
              <span
                class="size-1.5 rounded-pill bg-secondary-300"
                aria-hidden="true"
              />
              No activada
            </span>
          </div>
          <p class="mt-1 text-adm-sm leading-relaxed text-secondary-500">
            Añade una segunda comprobación al iniciar sesión, para que solo tú
            puedas entrar aunque alguien conozca tu contraseña.
          </p>
        </div>
      </div>

      <ul
        class="mt-5 space-y-3.5 rounded-adm-md border border-line-soft bg-admin-bg px-4 py-4"
      >
        <li
          v-for="benefit in benefits"
          :key="benefit.text"
          class="flex items-start gap-3 text-adm-sm leading-relaxed text-secondary-600"
        >
          <span
            class="inline-flex size-7 shrink-0 items-center justify-center rounded-adm-md bg-success-soft text-success-DEFAULT"
          >
            <HeroCore :path="benefit.icon" class="size-4" />
          </span>
          <span class="pt-0.5">{{ benefit.text }}</span>
        </li>
      </ul>

      <ButtonCore
        class="mt-5 max-sm:min-h-11"
        label="Activar verificación en dos pasos"
        @click="startSetup"
      >
        <template #icon>
          <HeroCore :path="mdiShieldCheckOutline" class="size-3.5" />
        </template>
      </ButtonCore>
    </template>
  </div>
</template>
