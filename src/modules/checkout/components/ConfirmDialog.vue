<script setup lang="ts">
import { computed } from "vue";
import { ModalCore } from "@/shared/components";
import LandingButton from "@/modules/landing/components/ui/LandingButton.vue";

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    body: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
  }>(),
  { confirmLabel: "Confirmar", cancelLabel: "Volver", danger: false },
);

const emit = defineEmits<{ confirm: []; dismiss: [] }>();

// Escape, clic en el fondo y bloqueo de scroll los resuelve el Dialog de PrimeVue.
const pt = computed(() => ({
  root: { class: "!rounded-adm-lg !border-0 !bg-surface-paper !shadow-lg", "aria-label": props.title },
  mask: { class: "!bg-secondary-900/45 !p-5 backdrop-blur-[2px]" },
}));
</script>

<template>
  <ModalCore
    :model-value="open"
    modal
    :show-header="false"
    :closable="false"
    :draggable="false"
    :dismissable-mask="true"
    :block-scroll="true"
    :base-z-index="200"
    content-class="!p-7"
    :style="{ width: '100%', maxWidth: '25rem' }"
    :pt="pt"
    @update:model-value="(v) => !v && emit('dismiss')"
  >
    <div
      class="mb-4 grid size-11 place-items-center rounded-pill"
      :class="danger ? 'bg-danger-soft' : 'bg-surface-cream'"
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        :class="danger ? 'text-danger-DEFAULT' : 'text-secondary-500'"
        aria-hidden="true"
      >
        <path
          d="M6 6l12 12M18 6L6 18"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    </div>

    <h3 class="font-display text-[1.188rem] font-bold text-secondary-900">
      {{ title }}
    </h3>
    <p class="mt-2.5 mb-[1.375rem] font-body text-sm leading-relaxed text-secondary-500">
      {{ body }}
    </p>

    <div class="flex gap-2.5">
      <LandingButton
        variant="secondary"
        size="md"
        :arrow="false"
        class="flex-1 justify-center"
        @click="emit('dismiss')"
      >
        {{ cancelLabel }}
      </LandingButton>
      <LandingButton
        :variant="danger ? 'primary' : 'ink'"
        size="md"
        :arrow="false"
        class="flex-1 justify-center"
        :class="danger ? '!border-danger-DEFAULT !bg-danger-DEFAULT hover:!bg-danger-DEFAULT/90' : ''"
        @click="emit('confirm')"
      >
        {{ confirmLabel }}
      </LandingButton>
    </div>
  </ModalCore>
</template>
