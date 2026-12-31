<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Breadcrumb } from "primevue";
import { mdiChevronRight, mdiViewDashboardOutline } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import { buildBreadcrumb, type Crumb } from "../../utils/breadcrumb";

const route = useRoute();
const router = useRouter();

const items = computed(() =>
  buildBreadcrumb(
    (route.meta.page as { base?: { title?: string } } | undefined)?.base?.title,
    String(route.name ?? ""),
    (name) => router.hasRoute(name),
  ),
);
</script>

<template>
  <nav v-if="items.length" aria-label="Ruta de navegación" class="adm-crumbs-bar mb-4">
    <Breadcrumb class="adm-crumbs" :model="items">
      <template #item="{ item }">
        <RouterLink
          v-if="(item as Crumb).to"
          :to="{ name: (item as Crumb).to }"
          class="adm-crumbs__step adm-crumbs__step--link"
        >
          <!-- «Inicio» lleva el mismo icono que en el menú; en móvil queda solo el icono. -->
          <template v-if="(item as Crumb).to === 'admin-home'">
            <HeroCore :path="mdiViewDashboardOutline" class="size-4.5" />
            <span class="max-sm:sr-only">{{ item.label }}</span>
          </template>
          <template v-else>{{ item.label }}</template>
        </RouterLink>
        <span
          v-else-if="item.label === items[items.length - 1]?.label"
          class="adm-crumbs__step adm-crumbs__step--current"
          aria-current="page"
        >
          {{ item.label }}
        </span>
        <span v-else class="adm-crumbs__step adm-crumbs__step--group">{{ item.label }}</span>
      </template>
      <template #separator>
        <HeroCore :path="mdiChevronRight" class="size-4" />
      </template>
    </Breadcrumb>
  </nav>
</template>

<style src="./adm-breadcrumb.css"></style>
