<script lang="ts" setup>
import {
  mdiKeyOutline,
  mdiShieldCheckOutline,
  mdiShieldOffOutline,
} from "@mdi/js";
import { ButtonCore, HeroCore } from "@/shared/components";
import { TOTAL_RECOVERY_CODES } from "../composables/useTwoFactorPanel";

/**
 * Estado «activada» de la verificación en dos pasos: banner de estado, método,
 * códigos de recuperación y zona de desactivar. Solo pinta; las acciones las
 * ejecuta la tarjeta (la reconfirmación la pide el interceptor).
 */
defineProps<{
  recoveryLeft: number;
  since: string | null;
  low: boolean;
  busy: boolean;
}>();

const confirming = defineModel<"regenerate" | "disable" | null>("confirming", {
  default: null,
});

const emit = defineEmits<{ regenerate: []; disable: [] }>();
</script>

<template>
  <div class="flex flex-col gap-4">
    <ul
      class="divide-y divide-line-soft overflow-hidden rounded-adm-md border border-line"
    >
      <!-- Método -->
      <li class="flex flex-wrap items-center gap-x-4 gap-y-3 p-5">
        <span
          class="inline-flex size-11 shrink-0 items-center justify-center rounded-pill bg-success-soft text-success-DEFAULT"
        >
          <HeroCore :path="mdiShieldCheckOutline" class="size-6" />
        </span>
        <div class="min-w-0 flex-1 basis-40">
          <div class="flex flex-wrap items-center gap-2">
            <p class="text-adm-md font-semibold text-secondary-900">
              Código por correo
            </p>
            <span
              class="inline-flex items-center gap-1 rounded-pill bg-success-soft px-2 py-0.5 text-adm-xs font-semibold text-success-deep"
            >
              <span
                class="size-1.5 rounded-pill bg-success-DEFAULT"
                aria-hidden="true"
              />
              Activada
            </span>
          </div>
          <p class="mt-0.5 text-adm-sm leading-relaxed text-secondary-500">
            Activa{{ since ? ` desde el ${since}` : "" }}. Al iniciar sesión te
            pedimos un código de 6 dígitos que enviamos a tu correo.
          </p>
        </div>
      </li>

      <!-- Códigos de recuperación -->
      <li class="p-5">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
          <span
            class="inline-flex size-11 shrink-0 items-center justify-center rounded-pill"
            :class="
              low
                ? 'bg-amber-soft text-amber-deep'
                : 'bg-line-soft text-secondary-500'
            "
          >
            <HeroCore :path="mdiKeyOutline" class="size-5" />
          </span>
          <div class="min-w-0 flex-1 basis-40">
            <p class="text-adm-md font-semibold text-secondary-900">
              Códigos de recuperación
            </p>
            <p
              class="mt-0.5 text-adm-sm leading-relaxed"
              :class="low ? 'text-amber-deep' : 'text-secondary-500'"
            >
              <strong class="font-semibold">
                {{ recoveryLeft }} de {{ TOTAL_RECOVERY_CODES }}
              </strong>
              disponibles.
              {{
                low
                  ? "Genera nuevos antes de quedarte sin ninguno."
                  : "Úsalos si pierdes acceso al correo."
              }}
            </p>
          </div>
          <ButtonCore
            v-if="confirming !== 'regenerate'"
            class="!w-auto max-sm:min-h-11 max-sm:!w-full"
            size="small"
            severity="secondary"
            outlined
            label="Generar nuevos"
            @click="confirming = 'regenerate'"
          />
        </div>

        <div class="mt-4 flex gap-1.5 sm:pl-15" aria-hidden="true">
          <span
            v-for="n in TOTAL_RECOVERY_CODES"
            :key="n"
            class="h-2 flex-1 rounded-pill"
            :class="
              n <= recoveryLeft
                ? low
                  ? 'bg-amber-DEFAULT'
                  : 'bg-success-DEFAULT'
                : 'bg-line'
            "
          />
        </div>

        <div
          v-if="confirming === 'regenerate'"
          role="alert"
          class="mt-4 rounded-adm-md border border-line bg-admin-bg p-4"
        >
          <p class="text-adm-sm font-semibold text-secondary-900">
            ¿Generar nuevos códigos?
          </p>
          <p class="mt-1 text-adm-sm leading-relaxed text-secondary-500">
            Los {{ recoveryLeft }} actuales dejarán de servir. Verás los nuevos
            una sola vez.
          </p>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
            <ButtonCore
              class="!w-full max-sm:min-h-11 sm:!w-auto !border-line bg-surface-paper"
              size="small"
              severity="secondary"
              outlined
              label="Cancelar"
              :disabled="busy"
              @click="confirming = null"
            />
            <ButtonCore
              class="!w-full max-sm:min-h-11 sm:!w-auto"
              size="small"
              label="Sí, generar"
              :loading="busy"
              @click="emit('regenerate')"
            />
          </div>
        </div>
      </li>
    </ul>

    <!-- Desactivar -->
    <div
      class="rounded-adm-md border px-5 py-4 transition-colors"
      :class="
        confirming === 'disable'
          ? 'border-danger-line bg-danger-tint'
          : 'border-line'
      "
    >
      <div v-if="confirming === 'disable'" role="alert">
        <p class="text-adm-sm font-semibold text-danger-deep">
          ¿Desactivar la verificación?
        </p>
        <p class="mt-1 text-adm-sm leading-relaxed text-danger-deep">
          Tu cuenta quedará protegida solo por la contraseña.
        </p>
        <div class="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <ButtonCore
            class="!w-full max-sm:min-h-11 sm:!w-auto !border-line"
            size="small"
            severity="secondary"
            outlined
            label="Cancelar"
            :disabled="busy"
            @click="confirming = null"
          />
          <ButtonCore
            class="!w-full max-sm:min-h-11 sm:!w-auto"
            size="small"
            severity="danger"
            label="Sí, desactivar"
            :loading="busy"
            @click="emit('disable')"
          />
        </div>
      </div>
      <div v-else class="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span
          class="inline-flex size-11 shrink-0 items-center justify-center rounded-pill bg-danger-soft text-danger-DEFAULT"
        >
          <HeroCore :path="mdiShieldOffOutline" class="size-5" />
        </span>
        <div class="min-w-0 flex-1 basis-40">
          <p class="text-adm-md font-semibold text-secondary-900">
            Desactivar verificación
          </p>
          <p class="mt-0.5 text-adm-sm leading-relaxed text-secondary-500">
            Solo la contraseña protegerá tu cuenta.
          </p>
        </div>
        <ButtonCore
          class="!w-auto max-sm:min-h-11 max-sm:!w-full"
          size="small"
          severity="danger"
          outlined
          label="Desactivar"
          @click="confirming = 'disable'"
        />
      </div>
    </div>
  </div>
</template>
