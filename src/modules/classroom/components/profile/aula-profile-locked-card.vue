<script setup lang="ts">
import { computed } from "vue";
import {
  mdiCardAccountDetailsOutline,
  mdiEmailOutline,
  mdiLockOutline,
} from "@mdi/js";
import { HeroCore } from "@/shared/components";
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import { AulaCard } from "../ui";

/** Datos que solo corrige administración (documento y correo). */
const props = defineProps<{ profile: Profile | null }>();

const rows = computed(() => {
  const list = [];
  if (props.profile?.document_number) {
    list.push({
      key: "document",
      icon: mdiCardAccountDetailsOutline,
      label: props.profile.document_type || "Documento",
      value: props.profile.document_number,
      mono: true,
    });
  }
  list.push({
    key: "email",
    icon: mdiEmailOutline,
    label: "Correo de acceso",
    value: props.profile?.email ?? "—",
    mono: false,
  });
  return list;
});
</script>

<template>
  <AulaCard pad="lg">
    <div class="mb-4 flex items-start gap-3">
      <span
        class="inline-flex size-9 shrink-0 items-center justify-center rounded-adm-sm bg-surface-sand text-secondary-500"
      >
        <HeroCore :path="mdiLockOutline" class="size-5" />
      </span>
      <div class="min-w-0">
        <h2 class="font-display text-adm-md font-bold text-secondary-900">
          Datos protegidos
        </h2>
        <p class="mt-0.5 text-adm-sm text-secondary-500">
          Solo administración puede modificarlos.
        </p>
      </div>
    </div>

    <dl class="flex flex-col gap-2.5">
      <div
        v-for="row in rows"
        :key="row.key"
        class="flex items-center gap-3 rounded-adm-md border border-line bg-surface-sand px-3.5 py-3"
      >
        <HeroCore :path="row.icon" class="size-5 shrink-0 text-secondary-400" />
        <div class="min-w-0">
          <dt class="text-adm-xs text-secondary-500">{{ row.label }}</dt>
          <dd
            class="truncate text-adm-md font-semibold text-secondary-900"
            :class="row.mono ? 'font-mono' : ''"
            v-tooltip.top="row.value"
          >
            {{ row.value }}
          </dd>
        </div>
      </div>
    </dl>

    <p class="mt-3.5 text-adm-sm leading-relaxed text-secondary-500">
      {{
        profile?.document_number
          ? "Tu documento y correo identifican tu matrícula y tus certificados. Si hay un error, escribe a administración para corregirlo."
          : "Tu correo identifica tu cuenta. Si hay un error, escribe a administración para corregirlo."
      }}
    </p>
  </AulaCard>
</template>
