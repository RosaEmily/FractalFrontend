<script setup lang="ts">
import type { StudentSessionDetail } from "../../models/classroom.model";
import { formatDate } from "../../utils/format";
import { AulaCard, AulaPill } from "../ui";

/** Clases alrededor de la actual dentro del mismo curso. */
defineProps<{
  items: StudentSessionDetail["neighbors"];
  currentId: StudentSessionDetail["session"]["id"];
}>();
const emit = defineEmits<{
  (e: "select", id: StudentSessionDetail["session"]["id"]): void;
}>();
</script>

<template>
  <AulaCard pad="sm">
    <p
      class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em] px-2 pt-1 pb-2"
    >
      Clases del curso
    </p>
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      class="adm-row w-full flex items-center justify-between gap-4 px-2 py-2.5 border-t border-line-soft text-left cursor-pointer"
      :class="item.id === currentId ? 'bg-accent-soft rounded-adm-sm' : ''"
      @click="emit('select', item.id)"
    >
      <div class="min-w-0">
        <p class="text-secondary-900 truncate">
          {{ item.name ?? "Sesión" }}
        </p>
        <p class="text-adm-sm text-secondary-500 truncate mt-0.5">
          {{ item.topic ?? "—" }}
        </p>
      </div>
      <div class="text-right shrink-0">
        <div class="text-adm-sm text-secondary-900">
          {{ formatDate(item.date) }}
        </div>
        <AulaPill
          :tone="item.isDone ? 'success' : 'neutral'"
          size="sm"
          class="mt-1"
        >
          {{ item.isDone ? "Dictada" : "Pendiente" }}
        </AulaPill>
      </div>
    </button>
  </AulaCard>
</template>
