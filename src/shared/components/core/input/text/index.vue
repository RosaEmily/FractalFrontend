<script setup lang="ts">
import { InputText } from "primevue";
import type { InputTextCoreProps } from "./type";
import LabelCore from "../../label/index.vue";
import MessageCore from "../../message/index.vue";
import { computed, useId } from "vue";
import { omitProps, WRAPPER_PROPS } from "../../omit-props";


const props = withDefaults(defineProps<InputTextCoreProps>(), {
  size: "small",
});

const model = defineModel<string | null>({
  default: null,
});

// id del control: el del padre o uno generado, para enlazar label y mensaje de error.
const uid = useId();
const controlId = computed(() => props.id ?? uid);
const errorId = computed(() => `${controlId.value}-error`);
const hasError = computed(() => !!props.messageError || !!props.invalid);
const controlProps = computed(() => omitProps(props, WRAPPER_PROPS));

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
    <InputText
      v-trim
      class="w-full"
      v-bind="controlProps"
      :id="controlId"
      :aria-invalid="hasError || undefined"
      :aria-describedby="props.messageError ? errorId : undefined"
      v-model="model"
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
