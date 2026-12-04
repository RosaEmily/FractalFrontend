<script setup lang="ts">
import { Password } from "primevue";
import type { InputPasswordCoreProps } from "./type";
import LabelCore from "../../label/index.vue";
import MessageCore from "../../message/index.vue";
import HeroCore from "../../hero/index.vue";
import { computed, useId } from "vue";
import { omitProps, WRAPPER_PROPS } from "../../omit-props";
import { mdiEyeOutline, mdiEyeOffOutline } from "@mdi/js";

const props = withDefaults(defineProps<InputPasswordCoreProps>(), {
  size: "small",
  // El cursor de los iconos ahora va en los slots de abajo, no aquí.
  pt: () => ({
    root: { class: "w-full" },
  }),
  inputClass: "w-full",
  toggleMask: true,
  feedback: false,
  autocomplete: "new-password",
});

// id del control: el del padre o uno generado, para enlazar label y mensaje de error.
const uid = useId();
const controlId = computed(() => props.inputId ?? uid);
const errorId = computed(() => `${controlId.value}-error`);
const hasError = computed(() => !!props.messageError || !!props.invalid);
const controlProps = computed(() => omitProps(props, WRAPPER_PROPS));
const inputProps = computed(() => ({
  autocomplete: props.autocomplete,
  "aria-invalid": hasError.value || undefined,
  "aria-describedby": props.messageError ? errorId.value : undefined,
  ...props.inputProps,
}));

const model = defineModel<string | null>({
  default: null,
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

    <!--
      Los iconos van por slot con @mdi/js: PrimeVue los renderiza con clases
      `pi pi-eye` y primeicons NO está instalado, así que por defecto el
      toggle queda invisible (no se ve que la contraseña cambió de estado).
      `maskicon` se muestra con el texto visible (sirve para ocultar) y
      `unmaskicon` al revés.

      ⚠️ Hay que conservar `p-password-toggle-mask-icon`: esa clase posiciona
      el icono (absolute + inset-inline-end) y, vía un selector `:has(...)`,
      es la que hace que el input reserve el padding derecho. Sin ella el ojo
      se dibuja fuera del campo.
    -->
    <Password
      v-trim
      v-bind="controlProps"
      :input-id="controlId"
      :input-props="inputProps"
      v-model="model"
    >
      <template #maskicon="{ toggleCallback }">
        <HeroCore
          :path="mdiEyeOffOutline"
          class="p-password-toggle-mask-icon cursor-pointer text-secondary-500"
          @click="toggleCallback"
        />
      </template>
      <template #unmaskicon="{ toggleCallback }">
        <HeroCore
          :path="mdiEyeOutline"
          class="p-password-toggle-mask-icon cursor-pointer text-secondary-500"
          @click="toggleCallback"
        />
      </template>
    </Password>

    <MessageCore
      v-if="messageError"
      :id="errorId"
      :text="messageError"
      severity="error"
      variant="simple"
    />
  </div>
</template>
