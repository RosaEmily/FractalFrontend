<script setup lang="ts">
import MultiSelect from "primevue/multiselect";
import type { MultiSelectCoreProps } from "./type";
import LabelCore from "../label/index.vue";
import MessageCore from "../message/index.vue";
import { computed, onMounted, ref, useId } from "vue";
import { omitProps, WRAPPER_PROPS } from "../omit-props";

const propsInit = withDefaults(defineProps<MultiSelectCoreProps>(), {
  size: "small",
});

const model = defineModel<(string | number)[] | null>({
  default: null,
});

/** Solo se usa cuando el componente carga las opciones por su cuenta. */
const serviceOptions = ref<unknown[]>([]);
const serviceLoading = ref<boolean>(false);

const usesService = computed(
  () => Boolean(propsInit.autoLoad && propsInit.service),
);

/**
 * Igual que en SelectCore: las opciones del padre llegan de una petición
 * asíncrona, así que se leen por computed en vez de copiarlas a un ref.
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
  if (usesService.value) {
    serviceLoading.value = true;
    serviceOptions.value = [];
    try {
      const data = await propsInit.service!();
      serviceOptions.value = data ?? [];
    } catch (error) {
      console.error("Error cargando opciones del servicio:", error);
    } finally {
      serviceLoading.value = false;
    }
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
    <MultiSelect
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
