<script setup lang="ts">
import type { NotificationDTO } from "../../dto/classroom.dto";
import { AulaCard } from "../ui";
import NotificationItem from "./notification-item.vue";

defineProps<{
  items: NotificationDTO[];
  marking: string | null;
}>();

defineEmits<{
  (e: "open", notification: NotificationDTO): void;
  (e: "toggle-read", notification: NotificationDTO): void;
}>();
</script>

<template>
  <AulaCard class="!p-0">
    <NotificationItem
      v-for="(notification, index) in items"
      :key="`${notification.entity_type}-${notification.entity_id}-${index}`"
      roomy
      :notification="notification"
      :marking="marking"
      @open="$emit('open', $event)"
      @toggle-read="$emit('toggle-read', $event)"
    />
  </AulaCard>
</template>
