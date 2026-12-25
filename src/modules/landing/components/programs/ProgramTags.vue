<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ tags: string[]; limit: number }>()

const hidden = computed(() => props.tags.slice(props.limit))
</script>

<template>
  <div v-if="tags.length" class="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
    <span
      v-for="tag in tags.slice(0, limit)"
      :key="tag"
      :title="tag"
      class="max-w-32 truncate rounded border border-line px-2 py-0.5 font-mono text-micro uppercase tracking-wide text-secondary-500"
    >{{ tag }}</span>
    <span v-if="hidden.length" :title="hidden.join(', ')" class="font-mono text-micro text-secondary-400">+{{ hidden.length }}</span>
  </div>
</template>
