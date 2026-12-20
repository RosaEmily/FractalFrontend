<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from "vue";
import Tabs from "primevue/tabs";
import TabList from "primevue/tablist";
import Tab from "primevue/tab";
import HeroCore from "../hero/index.vue";
import type { TabsCoreProps, TabsCoreValue } from "./type";

const props = withDefaults(defineProps<TabsCoreProps>(), {
  variant: "underline",
  ariaLabel: undefined,
  errorLabel: "Hay campos por revisar",
});

const model = defineModel<TabsCoreValue | null>({ default: null });

/** Estilo propio (unstyled): cada variante replica un diseño del proyecto. */
const VARIANTS = {
  underline: {
    content: "w-full overflow-x-auto border-b border-line",
    list: "flex gap-1",
    tab: "inline-flex cursor-pointer items-center gap-2 px-4 py-3 whitespace-nowrap text-adm-md font-semibold border-b-2 transition-colors",
    active: "text-secondary-900 border-primary-500",
    idle: "text-secondary-400 border-transparent hover:text-secondary-700",
  },
  pill: {
    content: "",
    list: "flex gap-1",
    tab: "cursor-pointer rounded-adm-sm px-3 py-1.5 text-adm-sm",
    active: "bg-accent-soft font-semibold text-primary-500",
    idle: "text-secondary-500",
  },
  segmented: {
    content: "",
    list: "inline-flex gap-1 p-1 rounded-adm-md bg-admin-bg border border-line",
    tab: "px-3 py-1 rounded-adm-sm text-adm-sm transition-colors cursor-pointer",
    active: "bg-white text-primary-500 font-semibold shadow-sm",
    idle: "text-secondary-500 hover:text-secondary-900",
  },
  "segmented-round": {
    content: "",
    list: "inline-flex p-1 rounded-full bg-secondary-100 border border-line",
    tab: "px-4 py-1.5 rounded-full text-adm-sm font-medium cursor-pointer transition-colors inline-flex items-center gap-2",
    active: "bg-white text-secondary-900 shadow-sm",
    idle: "text-secondary-500 hover:text-secondary-900",
  },
} as const;

const styles = () => VARIANTS[props.variant];

/**
 * En pantallas angostas la barra hace scroll horizontal: la pestaña activa se
 * trae a la vista (al montar y al cambiar), o quedaba cortada fuera del borde.
 */
const root = ref<{ $el: HTMLElement } | null>(null);

function revealActive() {
  nextTick(() => {
    root.value?.$el
      ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      ?.scrollIntoView({ inline: "nearest", block: "nearest" });
  });
}

onMounted(revealActive);
// También cuando cambian las pestañas: un contador que llega tarde las ensancha.
watch(() => [model.value, props.items], revealActive, { deep: true });
</script>

<template>
  <Tabs
    ref="root"
    :value="model as TabsCoreValue"
    unstyled
    @update:value="model = $event"
  >
    <TabList
      :show-navigators="false"
      unstyled
      :pt="{
        root: { class: 'flex' },
        content: { class: styles().content || 'flex' },
        tabList: { class: styles().list, 'aria-label': ariaLabel },
        activeBar: { class: 'hidden' },
      }"
    >
      <Tab
        v-for="item in items"
        :key="item.value"
        :value="item.value"
        :disabled="item.disabled"
        unstyled
        :class="[
          styles().tab,
          model === item.value ? styles().active : styles().idle,
        ]"
      >
        <HeroCore v-if="item.icon" :path="item.icon" class="size-4.5" />
        {{ item.label }}
        <template v-if="item.count != null">
          <span
            v-if="variant === 'underline'"
            class="rounded-pill px-2 py-0.5 font-mono text-adm-xs font-semibold"
            :class="model === item.value ? 'bg-accent-soft text-primary-600' : 'bg-surface-cream text-secondary-500'"
          >
            {{ item.count }}
          </span>
          <template v-else> ({{ item.count }})</template>
        </template>
        <span
          v-if="item.error"
          class="size-2 rounded-full bg-red-500"
          v-tooltip.top="errorLabel"
        />
      </Tab>
    </TabList>
  </Tabs>
</template>
