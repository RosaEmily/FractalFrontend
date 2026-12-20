<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { HeroCore } from "@/shared/components";
import {
  CLASSROOM_DETAIL_ICON,
  CLASSROOM_DETAIL_LABEL,
  CLASSROOM_PARENT,
  type ClassroomMenuItem,
} from "../constants/menu";

const props = defineProps<{
  items: ClassroomMenuItem[];
  /** Rail de 76px: solo iconos, para tablet. */
  collapsed?: boolean;
  /** Contadores por `badgeKey`. Un 0 no se muestra: no hay nada pendiente. */
  badges?: Record<string, number>;
}>();

const badgeOf = (item: ClassroomMenuItem) =>
  item.badgeKey ? (props.badges?.[item.badgeKey] ?? 0) : 0;

const route = useRoute();
const router = useRouter();

/**
 * Ruta con la que se resuelve el ítem activo.
 *
 * Un detalle (curso, sesión, matrícula) no tiene entrada propia en el menú, así
 * que hereda la de su pantalla padre; y si se llegó desde otro lugar,
 * `query.from` manda sobre ese padre por defecto.
 */
const activeRoute = computed(() => {
  const name = String(route.name ?? "");
  const parent = CLASSROOM_PARENT[name];
  if (!parent) return name;

  /*
   * `from` solo manda si nombra un ítem REAL del menú de este rol (se acepta la
   * notación antigua `classroom.courses`); con un valor ajeno o ausente, el
   * detalle queda bajo su sección padre y el menú nunca se queda sin marca.
   */
  const raw = route.query.from;
  const from = (Array.isArray(raw) ? raw[0] : raw)?.replace(".", "-");

  return from && props.items.some((item) => item.route === from)
    ? from
    : parent;
});

/** Sub-ítem bajo la sección activa cuando se está en un detalle. */
const detailLabel = computed(
  () => CLASSROOM_DETAIL_LABEL[String(route.name ?? "")] ?? null,
);

const detailIcon = computed(
  () => CLASSROOM_DETAIL_ICON[String(route.name ?? "")] ?? null,
);

const isActive = (item: ClassroomMenuItem) => activeRoute.value === item.route;

const go = (item: ClassroomMenuItem) => {
  if (isActive(item)) return;
  router.push({ name: item.route });
};
</script>

<template>
  <nav class="flex flex-col gap-1">
    <div v-for="item in props.items" :key="item.route" class="flex flex-col">
      <button
        type="button"
        v-tooltip.right="props.collapsed ? item.label : undefined"
        :aria-current="isActive(item) ? 'page' : undefined"
        class="adm-nav-item relative flex items-center rounded-adm-sm text-adm-base transition-colors cursor-pointer"
        :class="[
          'w-full gap-3 px-4 py-2.5',
          isActive(item)
            ? 'bg-accent-soft text-primary-500 font-semibold'
            : 'text-secondary-900',
        ]"
        @click="go(item)"
      >
        <!-- Barra del diseño: marca el activo también cuando solo hay icono -->
        <span
          v-if="isActive(item)"
          class="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-pill bg-primary-500"
        />
        <!-- El badge va sobre el icono, así también se ve en el rail -->
        <span class="relative inline-flex shrink-0">
          <HeroCore
            :path="item.icon"
            class="size-5"
            :class="isActive(item) ? 'text-primary-500' : 'text-secondary-500'"
          />
          <span
            v-if="badgeOf(item)"
            class="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-pill bg-primary-500 text-white font-mono text-adm-xs font-bold inline-flex items-center justify-center"
          >
            {{ badgeOf(item) }}
          </span>
        </span>
        <span
          class="adm-sidebar-label"
          :data-hidden="props.collapsed"
          :aria-hidden="props.collapsed"
          >{{ item.label }}</span
        >
      </button>

      <!-- Dónde estás dentro de la sección: línea guía bajo el icono + fila hija -->
      <div
        v-if="isActive(item) && detailLabel"
        class="adm-fade-in relative mt-1 mb-1 py-0.5"
        :class="
          props.collapsed
            ? 'flex justify-center'
            : 'ml-6.5 border-l border-line pl-4'
        "
        aria-current="location"
      >
        <span
          v-if="!props.collapsed"
          class="absolute top-1/2 left-0 w-3 border-t border-line"
          aria-hidden="true"
        />
        <span
          class="flex items-center rounded-adm-sm bg-surface-cream text-adm-sm font-semibold text-secondary-900"
          :class="
            props.collapsed
              ? 'size-8 justify-center'
              : 'min-w-0 flex-1 gap-2 px-3 py-2'
          "
          v-tooltip.right="props.collapsed ? detailLabel : undefined"
        >
          <HeroCore
            v-if="detailIcon"
            :path="detailIcon"
            class="size-4 shrink-0 text-primary-500"
          />
          <span v-if="!props.collapsed" class="truncate">{{
            detailLabel
          }}</span>
        </span>
      </div>
    </div>
  </nav>
</template>
