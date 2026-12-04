<script setup lang="ts">
import { mdiLockOutline } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import { AulaCard } from "../ui";

/** Datos que solo corrige administración (documento y correo). */
defineProps<{ profile: Profile | null }>();
</script>

<template>
    <AulaCard pad="lg">
      <span
        class="mb-3.5 block font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
      >
        Datos que corrige administración
      </span>

      <div
        v-if="profile?.document_number"
        class="flex justify-between gap-3.5 border-b border-line-soft py-[0.8125rem]"
      >
        <span class="text-adm-base text-secondary-500">Documento</span>
        <span
          class="inline-flex items-center gap-2 text-adm-md font-semibold text-secondary-900"
        >
          {{ profile.document_type }} {{ profile.document_number }}
          <HeroCore :path="mdiLockOutline" class="size-3.5 text-secondary-400" />
        </span>
      </div>

      <div class="flex justify-between gap-3.5 border-b border-line-soft py-[0.8125rem]">
        <span class="shrink-0 text-adm-base text-secondary-500">
          Correo de acceso
        </span>
        <span
          class="inline-flex min-w-0 items-center gap-2 text-adm-md font-semibold text-secondary-900"
        >
          <span class="truncate">{{ profile?.email }}</span>
          <HeroCore
            :path="mdiLockOutline"
            class="size-3.5 shrink-0 text-secondary-400"
          />
        </span>
      </div>

      <p class="mt-3 text-adm-sm leading-relaxed text-secondary-400">
        {{
          profile?.document_number
            ? "El documento y el correo identifican tu matrícula y tus certificados. Para cambiarlos escribe a administración."
            : "El correo identifica tu cuenta. Para cambiarlo escribe a administración."
        }}
      </p>
    </AulaCard>
</template>
