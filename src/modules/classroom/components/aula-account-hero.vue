<script setup lang="ts">
import { computed } from "vue";
import {
  mdiCalendarCheckOutline,
  mdiCardAccountDetailsOutline,
  mdiEmailOutline,
} from "@mdi/js";
import { HeroCore } from "@/shared/components";
import type { Profile } from "@/modules/admin/modules/profile/models/profile.model";
import { AulaAvatar, AulaPill } from "./ui";
import { formatDate, localDay } from "../utils/format";

/** Cabecera de Mi cuenta: quién eres, con qué documento y desde cuándo. */
const props = defineProps<{ profile: Profile | null; roleLabel: string }>();

const fullName = computed(() =>
  props.profile
    ? `${props.profile.first_name} ${props.profile.last_name}`.trim()
    : "",
);

const document = computed(() => {
  const p = props.profile;
  return p?.document_number
    ? `${p.document_type ?? ""} ${p.document_number}`.trim()
    : "";
});

const facts = computed(() => {
  const p = props.profile;
  if (!p) return [];
  return [
    { key: "doc", icon: mdiCardAccountDetailsOutline, text: document.value },
    { key: "mail", icon: mdiEmailOutline, text: p.email },
    {
      key: "since",
      icon: mdiCalendarCheckOutline,
      text: p.created_at ? `Desde ${formatDate(localDay(p.created_at), true)}` : "",
    },
  ].filter((f) => !!f.text);
});
</script>

<template>
  <header class="flex items-center gap-4 sm:gap-5">
    <div
      v-if="!profile"
      class="size-16 shrink-0 animate-pulse rounded-full bg-line sm:size-20"
    />
    <!-- Dos tamaños, uno por ancho: el display va en un contenedor porque el
         propio avatar declara el suyo y una clase `hidden` suelta compite con él. -->
    <template v-else>
      <div class="hidden shrink-0 sm:block">
        <AulaAvatar :name="fullName" :photo="profile.photo_url" :size="80" />
      </div>
      <div class="shrink-0 sm:hidden">
        <AulaAvatar :name="fullName" :photo="profile.photo_url" :size="64" />
      </div>
    </template>

    <div class="min-w-0">
      <span
        class="font-mono text-adm-xs uppercase tracking-[0.08em] text-secondary-400"
      >
        Mi cuenta
      </span>
      <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1
          class="font-display text-aula-title font-bold leading-[1.05] tracking-tight text-secondary-900"
        >
          {{ fullName || "Mi cuenta" }}
        </h1>
        <AulaPill v-if="profile" tone="accent" size="sm">{{
          roleLabel
        }}</AulaPill>
      </div>

      <ul v-if="facts.length" class="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5">
        <li
          v-for="fact in facts"
          :key="fact.key"
          class="flex min-w-0 items-center gap-1.5 text-adm-base text-secondary-500"
        >
          <HeroCore
            :path="fact.icon"
            class="size-4 shrink-0 text-secondary-400"
          />
          <span class="truncate">{{ fact.text }}</span>
        </li>
      </ul>
    </div>
  </header>
</template>
