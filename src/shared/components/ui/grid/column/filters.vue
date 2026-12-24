<script setup lang="ts">
import InputCore from "@/shared/components/core/input/text/index.vue";
import SelectCore from "@/shared/components/core/select/index.vue";
import DatePickerCore from "@/shared/components/core/datepicker/index.vue";
import MultiselectCore from "@/shared/components/core/multiselect/index.vue";

import type { FilterConfig } from "./type";

withDefaults(defineProps<{ config?: FilterConfig }>(), {
  config: () => ({
    component: "input",
  }),
});

const model = defineModel({
  default: null,
});
</script>
<template>
  <InputCore
    v-model="model"
    v-bind="config.inputProps"
    v-if="config.component === 'input'"
  />
  <!-- "self" por la misma razón que el selector múltiple (ver abajo). -->
  <SelectCore
    v-model="model"
    append-to="self"
    v-bind="config.selectProps"
    v-if="config.component === 'select'"
  />
  <DatePickerCore
    v-model="model"
    v-bind="config.datepickerProps"
    v-if="config.component === 'datepicker'"
  />
  <!--
    "self": la lista se monta dentro del menú de filtro. PrimeVue cierra ese menú
    con un clic afuera escuchado en captura, antes de que una lista montada en
    <body> pueda avisar que el clic era suyo; sin esto, marcar una opción
    cerraba el menú.
  -->
  <MultiselectCore
    v-model="model"
    append-to="self"
    v-bind="config.multiselectProps"
    v-if="config.component === 'multiselect'"
  />
</template>
