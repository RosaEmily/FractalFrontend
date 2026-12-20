<script setup lang="ts">
/**
 * Selector de roles en chips (`usuarios.jsx` del diseño).
 *
 * Tarjetas que se marcan con un check, no un multiselect: los roles son pocos y
 * elegirlos abre campos adicionales abajo, así que conviene verlos todos a la
 * vez. Cada una explica qué permite el rol, porque el nombre solo no basta.
 */
import { HeroCore, SkeletonCore } from "@/shared/components";
import { mdiCheck } from "@mdi/js";

interface RoleOption {
  id: number;
  name: string;
  /** Qué permite el rol: sin esto un código como QA_COORD_ACADEMICO no se entiende. */
  description?: string | null;
}

const props = defineProps<{
  options: RoleOption[];
  label?: string;
  hint?: string;
  invalid?: boolean;
  messageError?: string;
  /** Las opciones vienen de la API: esqueleto mientras llegan. */
  loading?: boolean;
  /** La carga falló: aviso con "Reintentar" en vez de una lista vacía. */
  failed?: boolean;
}>();

const emit = defineEmits<{ (e: "retry"): void }>();

const model = defineModel<number[]>({ default: () => [] });

const isChecked = (id: number) => model.value?.includes(id) ?? false;

const toggle = (id: number) => {
  const current = model.value ?? [];
  model.value = current.includes(id)
    ? current.filter((value) => value !== id)
    : [...current, id];
};
</script>

<template>
  <div>
    <label
      v-if="props.label"
      class="block mb-1.5 text-adm-sm font-semibold text-secondary-900"
    >
      {{ props.label }}
    </label>

    <div v-if="props.loading" class="flex flex-wrap gap-2" aria-hidden="true">
      <SkeletonCore v-for="n in 3" :key="n" width="12rem" height="4rem" border-radius="var(--radius-adm-md)" />
    </div>

    <div
      v-else-if="props.failed"
      role="alert"
      class="flex flex-wrap items-center gap-3 text-adm-sm text-danger-DEFAULT"
    >
      No pudimos cargar los roles.
      <button
        type="button"
        class="rounded-pill border border-line px-3 py-1 text-adm-sm text-secondary-700 hover:border-primary-500"
        @click="emit('retry')"
      >
        Reintentar
      </button>
    </div>

    <div v-else class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      <button
        v-for="role in props.options"
        :key="role.id"
        type="button"
        class="flex min-w-0 flex-col items-start gap-1 rounded-adm-md border-[1.5px] px-3.5 py-2.5 text-left transition-colors"
        :class="
          isChecked(role.id)
            ? 'border-primary-500 bg-accent-soft'
            : 'border-line bg-surface-paper hover:border-secondary-300'
        "
        :aria-pressed="isChecked(role.id)"
        @click="toggle(role.id)"
      >
        <span
          class="inline-flex items-center gap-1.5 text-adm-sm font-semibold"
          :class="isChecked(role.id) ? 'text-primary-600' : 'text-secondary-700'"
        >
          <HeroCore v-if="isChecked(role.id)" :path="mdiCheck" size="12" />
          {{ role.name }}
        </span>
        <span class="text-adm-xs leading-snug text-secondary-400">
          {{ role.description || "Sin descripción." }}
        </span>
      </button>
    </div>

    <p
      v-if="props.hint && !props.invalid"
      class="mt-1.5 text-adm-xs text-secondary-400"
    >
      {{ props.hint }}
    </p>
    <p
      v-if="props.invalid && props.messageError"
      class="mt-1.5 text-adm-xs text-danger-DEFAULT"
    >
      {{ props.messageError }}
    </p>
  </div>
</template>
