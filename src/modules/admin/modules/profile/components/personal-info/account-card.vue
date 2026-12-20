<script setup lang="ts">
import { computed } from "vue";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/es";

import { AulaCard } from "@/modules/classroom/components/ui";

import type { Profile } from "../../models/profile.model";

dayjs.extend(relativeTime);
dayjs.locale("es");

interface Props {
  profile: Profile | null;
}
const props = defineProps<Props>();

const lastUpdate = computed(() =>
  props.profile?.updated_at ? dayjs(props.profile.updated_at).fromNow() : "—",
);

const isActive = computed(() => props.profile?.status === 1);

const createdAt = computed(() =>
  props.profile?.created_at
    ? dayjs(props.profile.created_at).format("DD MMM YYYY")
    : "—",
);
</script>

<template>
  <AulaCard pad="lg">
    <p
      class="font-mono text-adm-xs text-secondary-400 tracking-widest uppercase"
    >
      Cuenta
    </p>
    <div class="mt-3 flex flex-col gap-2.5">
      <div
        class="flex justify-between items-center py-1.5 border-b border-line-soft"
      >
        <span class="text-adm-sm text-secondary-500">Creada el</span>
        <span class="text-adm-base text-secondary-900">{{ createdAt }}</span>
      </div>
      <div
        class="flex justify-between items-center py-1.5 border-b border-line-soft"
      >
        <span class="text-adm-sm text-secondary-500">
          Última actualización
        </span>
        <span class="text-adm-base text-secondary-900">
          {{ lastUpdate }}
        </span>
      </div>
      <div class="flex justify-between items-center py-1.5">
        <span class="text-adm-sm text-secondary-500">Estado</span>
        <span
          class="text-adm-base font-semibold inline-flex items-center gap-1.5"
          :class="isActive ? 'text-success-DEFAULT' : 'text-secondary-400'"
        >
          <span
            class="w-1.5 h-1.5 rounded-full"
            :class="isActive ? 'bg-success-DEFAULT' : 'bg-secondary-400'"
          />
          {{ isActive ? "Activo" : "Inactivo" }}
        </span>
      </div>
    </div>
  </AulaCard>
</template>
