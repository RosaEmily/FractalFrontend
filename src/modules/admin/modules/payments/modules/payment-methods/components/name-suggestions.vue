<script setup lang="ts">
/** Métodos de pago habituales: un clic rellena el nombre. */
const SUGGESTIONS = ["Yape", "Plin", "Niubiz", "Transferencia", "Efectivo"];

const model = defineModel<string | null>({ default: null });
const emit = defineEmits<{ pick: [name: string] }>();

const pick = (name: string) => {
  model.value = name;
  emit("pick", name);
};
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <span class="text-adm-xs text-secondary-400">Sugerencias:</span>
    <button
      v-for="name in SUGGESTIONS"
      :key="name"
      type="button"
      class="rounded-pill border-[1.5px] px-3 py-1 text-adm-xs font-semibold transition-colors"
      :class="
        model === name
          ? 'border-primary-500 bg-accent-soft text-primary-600'
          : 'border-line bg-surface-paper text-secondary-500 hover:border-secondary-300'
      "
      :aria-pressed="model === name"
      @click="pick(name)"
    >
      {{ name }}
    </button>
  </div>
</template>
