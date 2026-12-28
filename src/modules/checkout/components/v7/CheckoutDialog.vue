<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import CkIcon, { type CkIconName } from "./CkIcon.vue";

const props = defineProps<{ open: boolean; icon: CkIconName; title: string; keep: string; confirm: string }>();
const emit = defineEmits<{ confirm: []; dismiss: [] }>();

const dialog = ref<HTMLDialogElement | null>(null);

const sync = () => {
  const el = dialog.value;
  if (!el) return;
  if (props.open && !el.open) el.showModal?.();
  if (!props.open && el.open) el.close();
};
watch(() => props.open, sync);
onMounted(sync);
</script>

<template>
  <!-- Escape y foco los resuelve <dialog>; el clic en el fondo cierra. -->
  <dialog
    ref="dialog"
    class="cp-dlg"
    :aria-label="title"
    @close="open && emit('dismiss')"
    @click.self="emit('dismiss')"
  >
    <form v-if="open" @submit.prevent>
      <span class="ic"><CkIcon :name="icon" /></span>
      <h2>{{ title }}</h2>
      <slot />
      <button type="button" class="btn cp-main" autofocus @click="emit('dismiss')">{{ keep }}</button>
      <button type="button" class="quiet" @click="emit('confirm')">{{ confirm }}</button>
    </form>
  </dialog>
</template>
