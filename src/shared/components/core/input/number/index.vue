<script setup lang="ts">
import { InputNumber } from "primevue";
import type { InputNumberCoreProps } from "./type";
import LabelCore from "../../label/index.vue";
import MessageCore from "../../message/index.vue";
import { computed, useId } from "vue";
import { omitProps, WRAPPER_PROPS } from "../../omit-props";


const props = withDefaults(defineProps<InputNumberCoreProps>(), {
  size: "small",
  // Sin agrupación de miles: los códigos ISO y años no se leen como 1.234.
  useGrouping: false,
  // Flechas de incremento en todos los campos numéricos del admin.
  showButtons: true,
  buttonLayout: "stacked",
});

const model = defineModel<number | null>({
  default: null,
});

// id del control: el del padre o uno generado, para enlazar label y mensaje de error.
const uid = useId();
const controlId = computed(() => props.id ?? props.inputId ?? uid);
const errorId = computed(() => `${controlId.value}-error`);
const hasError = computed(() => !!props.messageError || !!props.invalid);
const controlProps = computed(() => omitProps(props, [...WRAPPER_PROPS, "id"]));
const inputProps = computed(() => ({
  "aria-invalid": hasError.value || undefined,
  "aria-describedby": props.messageError ? errorId.value : undefined,
}));

const messages = computed(() => {
  if (!props.messagesInfo) return [];
  return Array.isArray(props.messagesInfo)
    ? props.messagesInfo
    : [props.messagesInfo];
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
    <InputNumber
      class="w-full"
      v-bind="controlProps"
      :input-id="controlId"
      :input-props="inputProps"
      v-model="model"
      fluid
    />
    <MessageCore
      v-for="(msg, index) in messages"
      :key="index"
      :text="msg"
      severity="contrast"
      variant="simple"
      :pt="{
        text: {
          class: '!text-xs text-secondary-800',
        },
      }"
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
