<script setup lang="ts">
import { useRouter } from "vue-router";
import { HeroCore } from "@/shared/components";
import { mdiChevronRight, mdiFlagOutline } from "@mdi/js";
import { AulaCard } from "../ui";
import type { TeacherPendingItem } from "../../composables/useTeacherHome";

defineProps<{ items: TeacherPendingItem[] }>();

const router = useRouter();
</script>

<template>
  <!-- Pendientes: cada uno lleva a donde se resuelve. -->
  <AulaCard class="flex flex-col gap-3">
    <span
      class="font-mono text-adm-xs uppercase tracking-[0.08em] text-secondary-400"
    >
      Pendientes
    </span>
    <button
      v-for="(item, index) in items"
      :key="index"
      type="button"
      class="adm-row flex w-full cursor-pointer items-center justify-between gap-3 rounded-adm-md bg-surface-page px-3 py-2.75 text-left"
      @click="
        router.push({
          name: item.to,
          query: item.course ? { course: item.course } : undefined,
        })
      "
    >
      <!--
        Icono de bandera + DOS líneas: la pill "!" no decía nada y sin el
        subtítulo el docente tiene que entrar a la pantalla para
        enterarse de qué pasó.
      -->
      <span class="flex min-w-0 items-center gap-2.5">
        <HeroCore
          :path="mdiFlagOutline"
          class="size-4.25 shrink-0"
          :class="
            item.tone === 'danger'
              ? 'text-danger-DEFAULT'
              : 'text-amber-DEFAULT'
          "
        />
        <span class="min-w-0">
          <span
            class="block line-clamp-2 wrap-break-word text-adm-base font-semibold text-secondary-900"
          >
            {{ item.label }}
          </span>
          <span
            class="block line-clamp-2 wrap-break-word text-adm-sm text-secondary-400"
          >
            {{ item.detail }}
          </span>
        </span>
      </span>
      <HeroCore
        :path="mdiChevronRight"
        class="size-4 shrink-0 text-secondary-400"
      />
    </button>
  </AulaCard>
</template>
