<script setup lang="ts">
import { Select } from "primevue";
import type { SelectCoreProps } from "./type";
import LabelCore from "../label/index.vue";
import MessageCore from "../message/index.vue";
import { computed, onMounted, ref, useId } from "vue";
import { omitProps, WRAPPER_PROPS } from "../omit-props";

const propsInit = withDefaults(defineProps<SelectCoreProps>(), {
  size: "small",
});

// El `optionValue` suele ser un id numérico (monedas, cursos, docentes),
// no solo strings.
const model = defineModel<string | number | null>({
  default: null,
});

/** Solo se usa cuando el componente carga las opciones por su cuenta. */
const serviceOptions = ref<unknown[]>([]);
const serviceLoading = ref<boolean>(false);

const usesService = computed(
  () => Boolean(propsInit.autoLoad && propsInit.service),
);

/**
 * Las opciones del padre suelen llegar de una petición asíncrona, así que
 * cambian después del primer render: se leen por computed para reflejarlas
 * sin duplicar el estado en un ref.
 */
const optionsData = computed<unknown[]>(() =>
  usesService.value ? serviceOptions.value : (propsInit.options ?? []),
);

// id del control: el del padre o uno generado, para enlazar label y mensaje de error.
const uid = useId();
const controlId = computed(() => propsInit.id ?? propsInit.inputId ?? uid);
const errorId = computed(() => `${controlId.value}-error`);

const props = computed(() => ({
  ...propsInit,
  options: optionsData.value,
  loading: serviceLoading.value || !!propsInit.loading,
  size: "small",
}));

const controlProps = computed(() => omitProps(props.value, [...WRAPPER_PROPS, "id"]));

onMounted(async () => {
  if (!usesService.value) return;

  serviceLoading.value = true;
  serviceOptions.value = [];
  try {
    serviceOptions.value = (await propsInit.service!()) ?? [];
  } catch (error) {
    console.error("Error cargando opciones del servicio:", error);
  } finally {
    serviceLoading.value = false;
  }
});
</script>
<template>
  <div>
    <LabelCore
      v-if="props.label"
      :text="props.label"
      :html-for="controlId"
      :required="props.required"
      :hint="props.hintLabel"
    />
    <Select
      class="w-full"
      v-bind="controlProps"
      :input-id="controlId"
      v-model="model"
    />
    <MessageCore
      v-if="messageError"
      :id="errorId"
      :text="messageError"
      severity="error"
      variant="simple"
    />
  </div>
</template>
