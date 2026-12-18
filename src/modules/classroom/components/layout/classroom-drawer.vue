<script setup lang="ts">
import { watch } from "vue";
import { RouterLink } from "vue-router";
import { useMediaQuery } from "@/shared/composables/useMediaQuery";
import { DrawerCore, HeroCore, ImageCore } from "@/shared/components";
import Logo from "@/assets/fractal.png";
import { mdiClose } from "@mdi/js";
import NavClassroom from "../nav-classroom.vue";
import type { ClassroomMenuItem } from "../../constants/menu";

const props = defineProps<{
  open: boolean;
  menu: ClassroomMenuItem[];
  badges: Record<string, number>;
}>();

const emit = defineEmits<{ close: [] }>();

// En escritorio el drawer se oculta por CSS: si seguía abierto, el scroll quedaba bloqueado.
const isDesktop = useMediaQuery("(min-width: 1024px)");
watch(isDesktop, (desktop) => desktop && props.open && emit("close"));
</script>

<template>
  <!-- Móvil: cajón sobre el contenido, para no perder ítems del menú -->
  <DrawerCore
    :visible="open"
    position="left"
    aria-label="Menú"
    mask-class="lg:hidden bg-secondary-900/40!"
    class="!w-72 lg:hidden"
    @update:visible="(v: boolean) => !v && emit('close')"
  >
    <template #container>
      <div class="flex h-full flex-col border-r border-line bg-surface-paper">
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
      </div>
    </template>
  </DrawerCore>
</template>
