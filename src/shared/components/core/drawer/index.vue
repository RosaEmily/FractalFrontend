<script setup lang="ts">
import { computed } from "vue";
import Drawer from "primevue/drawer";
import type { DrawerCoreProps } from "./type";

const props = withDefaults(defineProps<DrawerCoreProps>(), {
  position: "left",
  blockScroll: true,
});
const visible = defineModel<boolean>("visible", { default: false });

/** La clase de la máscara (p. ej. `lg:hidden`) se reenvía por `pt`. */
const pt = computed(() => ({ mask: { class: props.maskClass } }));
</script>

<template>
  <Drawer
    v-model:visible="visible"
    :position="props.position"
    :block-scroll="props.blockScroll"
    :aria-label="props.ariaLabel"
    :pt="pt"
  >
    <template v-if="$slots.container" #container="scope">
      <slot name="container" v-bind="scope" />
    </template>
    <slot />
  </Drawer>
</template>
