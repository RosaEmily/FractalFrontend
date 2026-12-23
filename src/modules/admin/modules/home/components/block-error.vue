<script setup lang="ts">
import ServiceState from "@/shared/components/ui/service-state/index.vue";

defineProps<{ message: string }>();
defineEmits<{ (e: "retry"): void }>();
</script>

<template>
  <ServiceState :title="message" @retry="$emit('retry')" />
</template>
