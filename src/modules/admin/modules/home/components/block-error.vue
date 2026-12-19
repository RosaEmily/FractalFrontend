<script setup lang="ts">
import { ButtonCore } from "@/shared/components";

defineProps<{ message: string }>();
defineEmits<{ (e: "retry"): void }>();
</script>

<template>
  <div
    role="alert"
    class="flex flex-col items-center gap-3 px-5.5 py-8 text-center"
  >
    <p class="text-adm-base text-secondary-500">{{ message }}</p>
    <ButtonCore
      class="!w-auto"
      severity="secondary"
      variant="outlined"
      label="Reintentar"
      @click="$emit('retry')"
    />
  </div>
</template>
