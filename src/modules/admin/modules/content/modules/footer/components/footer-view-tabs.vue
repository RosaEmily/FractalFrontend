<script setup lang="ts">
import { computed } from "vue";
import { TabsCore } from "@/shared/components/core";
import { VIEWS, type ViewId } from "../utils/footer-zones";

/** Selector de pantalla del lienzo; marca con un punto las que tienen errores. */
const props = defineProps<{
  modelValue: ViewId;
  hasError: (id: ViewId) => boolean;
}>();
const emit = defineEmits<{ (e: "change", id: ViewId): void }>();

const items = computed(() =>
  VIEWS.map((v) => ({ value: v.id, label: v.label, error: props.hasError(v.id) })),
);
</script>

<template>
  <TabsCore
    :model-value="modelValue"
    :items="items"
    variant="segmented-round"
    aria-label="Pantallas"
    @update:model-value="emit('change', $event as ViewId)"
  />
</template>
