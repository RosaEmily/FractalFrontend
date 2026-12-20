<script setup lang="ts">
import { ref } from "vue";
import { HeroCore } from "@/shared/components";
import { mdiUploadOutline } from "@mdi/js";

const emit = defineEmits<{ add: [files: FileList | null] }>();

const dragging = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const addFiles = (files: FileList | null) => {
  emit("add", files);
  // Reiniciar el input: sin esto, volver a elegir el mismo archivo no dispara `change`.
  if (files?.length && fileInput.value) fileInput.value.value = "";
};

const onDrop = (event: DragEvent) => {
  dragging.value = false;
  addFiles(event.dataTransfer?.files ?? null);
};
</script>

<template>
  <!-- Dropzone -->
  <div
    role="button"
    tabindex="0"
    aria-label="Elegir archivos para subir"
    class="mx-2 mb-2 flex flex-col items-center justify-center py-5.5 px-5 border-[1.5px] border-dashed rounded-adm-md cursor-pointer transition-colors"
    :class="
      dragging
        ? 'border-primary-500 bg-accent-soft'
        : 'border-line bg-surface-page'
    "
    @click="fileInput?.click()"
    @keydown.enter.prevent="fileInput?.click()"
    @keydown.space.prevent="fileInput?.click()"
    @dragover.prevent="dragging = true"
    @dragleave="dragging = false"
    @drop.prevent="onDrop"
  >
    <HeroCore
      :path="mdiUploadOutline"
      class="size-5"
      :class="dragging ? 'text-primary-500' : 'text-secondary-400'"
    />
    <p class="text-adm-base font-semibold text-secondary-900 mt-2">
      Arrastra archivos o haz clic para elegirlos
    </p>
    <p class="text-adm-sm text-secondary-500 mt-1 text-center">
      PDF, Word, diapositivas, Excel, Revit, AutoCAD o ZIP · hasta 50 MB por
      archivo
    </p>
    <input
      ref="fileInput"
      type="file"
      multiple
      class="hidden"
      @change="addFiles(($event.target as HTMLInputElement).files)"
    />
  </div>
</template>
