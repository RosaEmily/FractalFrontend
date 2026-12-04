<script setup lang="ts">
import { RouterLink } from "vue-router";
import { HeroCore, ImageCore } from "@/shared/components";
import Logo from "@/assets/fractal.png";
import { mdiClose } from "@mdi/js";
import NavClassroom from "../nav-classroom.vue";
import type { ClassroomMenuItem } from "../../constants/menu";

defineProps<{
  open: boolean;
  menu: ClassroomMenuItem[];
  badges: Record<string, number>;
}>();

const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <!-- Móvil: cajón sobre el contenido, para no perder ítems del menú -->
  <transition name="fade">
    <div
      v-if="open"
      class="lg:hidden fixed inset-0 z-60 bg-secondary-900/40"
      @click="emit('close')"
    />
  </transition>
  <transition name="slide-left">
    <aside
      v-if="open"
      class="lg:hidden fixed inset-y-0 left-0 z-61 w-72 bg-surface-paper border-r border-line flex flex-col"
    >
      <div class="flex items-center justify-between px-5 pt-6 pb-4">
        <RouterLink :to="{ name: 'home' }" @click="emit('close')">
          <ImageCore image-class="h-8" :src="Logo" />
        </RouterLink>
        <button
          type="button"
          class="adm-icon-btn"
          aria-label="Cerrar menú"
          @click="emit('close')"
        >
          <HeroCore :path="mdiClose" class="size-5 text-secondary-900" />
        </button>
      </div>
      <div class="flex-1 overflow-y-auto px-3" @click="emit('close')">
        <NavClassroom :items="menu" :badges="badges" />
      </div>
    </aside>
  </transition>
</template>

<style scoped src="./classroom-drawer.css"></style>
