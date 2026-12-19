<script setup lang="ts">
import { computed } from "vue";
import { TabsCore } from "@/shared/components/core";

export type NotificationTab = "all" | "unread";

const props = defineProps<{
  modelValue: NotificationTab;
  /** `null` mientras carga: sin cifra en vez de un 0 falso. */
  total: number | null;
  unread: number | null;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: NotificationTab): void;
}>();

// El contador va en la etiqueta, como en el diseño.
const items = computed(() => [
  { value: "all", label: "Todas", count: props.total ?? undefined },
  { value: "unread", label: "Sin leer", count: props.unread ?? undefined },
]);
</script>

<template>
  <TabsCore
    :model-value="modelValue"
    :items="items"
    variant="pill"
    class="mb-4"
    @update:model-value="emit('update:modelValue', $event as NotificationTab)"
  />
</template>
