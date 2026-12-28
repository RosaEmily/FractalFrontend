<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import CkIcon from "./CkIcon.vue";
import { stepKeys, type StepKey } from "./stepKeys";

const props = defineProps<{
  title: string;
  accent: string;
  /** Con `step` se muestra "Paso n de N"; si no, el texto de `eyebrow`. */
  step?: StepKey;
  eyebrow?: string;
  loggedIn: boolean;
  back?: { label: string; name: string };
}>();

const keys = computed(() => stepKeys(props.loggedIn));
const number = computed(() => (props.step ? keys.value.indexOf(props.step) + 1 : 0));
</script>

<template>
  <div class="cp-nav">
    <RouterLink v-if="back" class="cp-back" :to="{ name: back.name }" :aria-label="`Volver a ${back.label}`">
      <i><CkIcon name="back" /></i>{{ back.label }}
    </RouterLink>
    <div class="cp-eye">
      <template v-if="number">
        <span>Paso <b>{{ number }}</b> de {{ keys.length }}</span>
        <i aria-hidden="true">
          <s v-for="(key, i) in keys" :key="key" :class="i < number - 1 ? 'done' : i === number - 1 ? 'now' : ''" />
        </i>
      </template>
      <template v-else>{{ eyebrow }}</template>
    </div>
  </div>
  <h1><span>{{ title }}</span>{{ " " }}<span class="hi">{{ accent }}<i>.</i></span></h1>
  <p class="pg-lead"><slot /></p>
</template>
