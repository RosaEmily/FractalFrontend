<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useServiceStatus } from "@/shared/composables/useServiceStatus";

/*
 * Estado "no se pudo cargar", el mismo en web, aula y panel.
 * `page` cuando no hay nada más que mostrar; `section` cuando falla una parte.
 */
const props = withDefaults(
  defineProps<{ title: string; description?: string; size?: "page" | "section" }>(),
  { description: "", size: "section" },
);
const emit = defineEmits<{ (e: "retry"): unknown }>();

const { degraded, retrying, secondsLeft, pageStates } = useServiceStatus();
const isPage = props.size === "page";
onMounted(() => isPage && (pageStates.value += 1));
onBeforeUnmount(() => isPage && (pageStates.value -= 1));
const pressed = ref(false);
const busy = computed(() => retrying.value || pressed.value);

const onRetry = () => {
  // Evita el doble clic mientras la pantalla todavía no cambia a "cargando".
  pressed.value = true;
  setTimeout(() => (pressed.value = false), 800);
  emit("retry");
};

const text = computed(
  () =>
    props.description ||
    (degraded.value
      ? "No logramos comunicarnos con el servidor. Suele resolverse en unos minutos."
      : "Ocurrió un problema al obtener la información."),
);
</script>

<template>
  <div
    role="alert"
    class="flex w-full flex-col items-center text-center"
    :class="size === 'page' ? 'justify-center gap-4 px-6 py-24 md:py-32' : 'gap-3 px-6 py-10'"
  >
    <span
      class="grid place-items-center rounded-full bg-surface-soft text-primary-500 ring-8 ring-surface-soft/50"
      :class="size === 'page' ? 'mb-3 size-20' : 'mb-2 size-14'"
      aria-hidden="true"
    >
      <svg :width="size === 'page' ? 36 : 26" :height="size === 'page' ? 36 : 26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 18h9.5a4.5 4.5 0 0 0 .9-8.9A6 6 0 0 0 6.2 8.6 4.8 4.8 0 0 0 7 18Z" />
        <path d="M12 10v3M12 15.5h.01" />
      </svg>
    </span>
    <p
      class="font-display font-bold tracking-tight text-balance text-secondary-900"
      :class="size === 'page' ? 'text-[1.75rem] leading-tight md:text-[2.25rem]' : 'text-[1.25rem]'"
    >
      {{ title }}
    </p>
    <p class="max-w-md font-body text-small text-pretty text-secondary-500">{{ text }}</p>
    <div class="mt-2 flex flex-wrap items-center justify-center gap-3">
      <button
        type="button"
        class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-primary-500 px-6 font-body text-small font-semibold text-white transition-colors hover:bg-primary-600 disabled:cursor-wait disabled:opacity-70"
        :disabled="busy"
        @click="onRetry"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="{ 'animate-spin motion-reduce:animate-none': busy }" aria-hidden="true">
          <path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7" />
        </svg>
        {{ busy ? "Reconectando…" : "Reintentar" }}
      </button>
      <slot />
    </div>
    <p v-if="degraded && secondsLeft && !busy" class="font-mono text-caption text-secondary-400" aria-hidden="true">
      Reintento automático en {{ secondsLeft }} s
    </p>
  </div>
</template>
