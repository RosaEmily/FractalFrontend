<script setup lang="ts">
import { toRef } from "vue";

import { useNotificationGroups } from "../../composables/useNotificationGroups";
import type { NotificationDTO } from "../../dto/classroom.dto";
import { AulaCard } from "../ui";
import NotificationGroupHeader from "./notification-group-header.vue";
import NotificationItem from "./notification-item.vue";

const props = defineProps<{
  items: NotificationDTO[];
  marking: string | null;
}>();

defineEmits<{
  (e: "open", notification: NotificationDTO): void;
  (e: "toggle-read", notification: NotificationDTO): void;
}>();

const groups = useNotificationGroups(toRef(props, "items"));
</script>

<template>
  <div class="flex max-w-3xl flex-col gap-6">
    <section v-for="group in groups" :key="group.label">
      <NotificationGroupHeader
        class="mb-2 px-1"
        :label="group.label"
        :total="group.items.length"
        :unread="group.unread"
      />

      <AulaCard class="!p-0 overflow-hidden">
        <NotificationItem
          v-for="(notification, index) in group.items"
          :key="`${notification.entity_type}-${notification.entity_id}-${index}`"
          roomy
          :notification="notification"
          :marking="marking"
          @open="$emit('open', $event)"
          @toggle-read="$emit('toggle-read', $event)"
        />
      </AulaCard>
    </section>
  </div>
</template>
