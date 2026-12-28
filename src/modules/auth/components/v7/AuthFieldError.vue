<script setup lang="ts">
defineProps<{ id: string; text: string }>();
</script>

<template>
  <div :id="id" class="p-message p-component p-message-error p-message-simple p-message-sm w-full new" role="alert">
    <div class="p-message-content-wrapper">
      <div class="p-message-content"><div class="p-message-text">{{ text }}</div></div>
    </div>
  </div>
</template>
