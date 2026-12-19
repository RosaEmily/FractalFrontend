<script setup lang="ts">
import { mdiAlertCircleOutline, mdiCheckCircle, mdiRestore } from "@mdi/js";
import { ButtonCore, HeroCore } from "@/shared/components";

defineProps<{
  info: string;
  loading: boolean;
  busy: boolean;
  tooSmall: boolean;
  blurry: boolean;
  hasRect: boolean;
}>();

const emit = defineEmits<{
  (e: "reset"): void;
  (e: "cancel"): void;
  (e: "confirm"): void;
}>();
</script>

<template>
  <!-- Embebido: las acciones y el estado los pinta el footer fijo del modal. -->
  <div
    class="flex flex-wrap items-center justify-between gap-3"
  >
    <div v-if="!loading" class="flex flex-col gap-0.5" role="status">
      <p
        class="flex items-center gap-1.5 text-adm-sm font-semibold"
        :class="tooSmall ? 'text-danger-DEFAULT' : 'text-secondary-900'"
      >
        <HeroCore
          :path="tooSmall ? mdiAlertCircleOutline : mdiCheckCircle"
          class="size-4 shrink-0"
          :class="tooSmall ? 'text-danger-DEFAULT' : 'text-success-DEFAULT'"
        />
        {{ info }}
      </p>
      <p v-if="blurry" class="pl-5.5 text-adm-sm text-secondary-500">
        Se amplía para llegar a esa medida y puede verse menos nítida.
        Elige un recorte más chico del original si quieres más calidad.
      </p>
    </div>
    <span v-else />

    <div class="flex flex-wrap items-center justify-end gap-2.5">
      <button
        type="button"
        class="flex items-center gap-1 rounded-pill px-3 py-2 text-adm-sm font-medium text-secondary-500 cursor-pointer transition-colors hover:bg-surface-paper hover:text-secondary-900 disabled:opacity-50"
        :disabled="busy || loading"
        @click="emit('reset')"
      >
        <HeroCore :path="mdiRestore" class="size-4" />
        Restablecer
      </button>
      <ButtonCore
        class="!w-auto"
        severity="secondary"
        outlined
        label="Cancelar"
        :disabled="busy"
        @click="emit('cancel')"
      />
      <ButtonCore
        class="!w-auto"
        label="Listo"
        :loading="busy"
        :disabled="busy || loading || tooSmall || !hasRect"
        @click="emit('confirm')"
      />
    </div>
  </div>
</template>
