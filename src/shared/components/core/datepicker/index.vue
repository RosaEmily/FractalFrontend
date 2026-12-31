<script setup lang="ts">
import { DatePicker } from "primevue";
import type { DatePickerCoreProps } from "./type";
import LabelCore from "../label/index.vue";
import MessageCore from "../message/index.vue";
import { computed, ref, useId, watch } from "vue";
import dayjs from "dayjs";
import { omitProps, WRAPPER_PROPS } from "../omit-props";
import {
  dayjsToPrime,
  parseDate,
  parseDayRange,
  serializeDate,
  serializeDayRange,
} from "./utils";

const propsInit = withDefaults(defineProps<DatePickerCoreProps>(), {
  size: "small",
  showIcon: true,
  // Sin declararlo Vue lo convierte en `false` y el campo queda de solo lectura.
  manualInput: true,
  iconDisplay: "input",
});

// id del control: el del padre o uno generado, para enlazar label y mensaje de error.
const uid = useId();
const controlId = computed(() => propsInit.id ?? propsInit.inputId ?? uid);
const errorId = computed(() => `${controlId.value}-error`);

const model = defineModel<string | (string | null)[] | null>({
  default: null,
});

const props = computed(() => {
  const dayjsFormatInput = propsInit.dayjsFormatInput ?? "DD/MM/YYYY";
  const dayjsFormatValue = propsInit.dayjsFormatValue ?? "YYYY-MM-DD";
  return {
    ...propsInit,
    defaultValue: new Date(),
    dayjsFormatInput,
    dayjsFormatValue,
    size: "small",
    autoZIndex: true,
    showOnFocus: true,
    // Abierto tras completar el rango, el calendario tapa los botones del filtro.
    hideOnRangeSelection: propsInit.selectionMode === "range",
    showOtherMonths: true,
    // Sin `icon`, PrimeVue dibuja su calendario en SVG. En una hora no va.
    showIcon: propsInit.showIcon && !propsInit.timeOnly,
    // Se puede escribir o elegir: el texto de ayuda dice en qué orden va.
    placeholder:
      propsInit.placeholder ??
      (dayjsFormatInput === "DD/MM/YYYY" &&
      (propsInit.selectionMode ?? "single") === "single"
        ? "dd/mm/aaaa"
        : undefined),
    dateFormat: dayjsToPrime(dayjsFormatInput),
    // Al escribir, un año a medias («202») ya es una fecha: sin piso se guardaría.
    minDate:
      propsInit.minDate ??
      (propsInit.timeOnly ? undefined : new Date(1900, 0, 1)),
    /*
     * El reloj se deduce del formato de VALOR, pero la prop explícita manda:
     * una columna `dateTime` obliga a guardar la hora aunque al usuario no se
     * le pida elegirla (un rango de matrícula se define por días).
     */
    showTime:
      !propsInit.utcDayRange &&
      (propsInit.showTime ?? /H|m|s/.test(dayjsFormatValue)),
    showSeconds: propsInit.showSeconds ?? /s/.test(dayjsFormatValue),
  };
});

const controlProps = computed(() =>
  omitProps(props.value, [...WRAPPER_PROPS, "id", "utcDayRange"]),
);

const internalModel = computed<Date | (Date | null)[] | null>({
  get() {
    const { dayjsFormatValue, dateUtc, selectionMode } = props.value;
    if (propsInit.utcDayRange) {
      return Array.isArray(model.value) ? parseDayRange(model.value) : [];
    }
    const parsed = parseDate(model.value, dayjsFormatValue, dateUtc);
    if (
      (!parsed && selectionMode === "range") ||
      selectionMode === "multiple"
    ) {
      return Array.isArray(parsed) ? parsed : [parsed].filter(Boolean);
    }
    return parsed;
  },
  set(value) {
    const { dayjsFormatValue, dateUtc } = props.value;
    if (propsInit.utcDayRange) {
      model.value = Array.isArray(value) ? serializeDayRange(value) : null;
      return;
    }
    model.value = serializeDate(value, dayjsFormatValue, dateUtc);
  },
});

/*
 * PrimeVue deshabilita los DÍAS anteriores a `minDate`, pero la flecha de
 * retroceso sigue activa y lleva a meses donde no se puede elegir nada. Se
 * apaga leyendo el mes que muestra el propio DatePicker (`currentMonth`,
 * `currentYear` y `currentView` son su estado interno), no uno llevado aparte:
 * el componente reposiciona la vista al cambiar el valor sin emitir eventos.
 */
const picker = ref<{
  currentMonth: number;
  currentYear: number;
  currentView: string;
} | null>(null);
const prevDisabled = computed(() => {
  const min = propsInit.minDate;
  const view = picker.value;
  if (!min || !view) return false;
  const minYear = min.getFullYear();
  if (view.currentView === "year")
    return view.currentYear - (view.currentYear % 10) <= minYear;
  if (view.currentView === "month") return view.currentYear <= minYear;
  return (
    view.currentYear * 12 + view.currentMonth <= minYear * 12 + min.getMonth()
  );
});
// Lo mismo hacia adelante con `maxDate`: sin esto la flecha lleva a meses sin ningún día elegible.
const nextDisabled = computed(() => {
  const max = propsInit.maxDate;
  const view = picker.value;
  if (!max || !view) return false;
  const maxYear = max.getFullYear();
  if (view.currentView === "year")
    return view.currentYear - (view.currentYear % 10) + 9 >= maxYear;
  if (view.currentView === "month") return view.currentYear >= maxYear;
  return (
    view.currentYear * 12 + view.currentMonth >= maxYear * 12 + max.getMonth()
  );
});
/*
 * PrimeVue descarta en silencio lo escrito que no puede guardar (incompleto o
 * fuera de rango) y el campo vuelve a lo anterior: hay que decir por qué.
 */
const typedError = ref("");
const checkTyped = (text: string) => {
  const {
    dayjsFormatInput,
    selectionMode,
    showTime,
    timeOnly,
    minDate,
    maxDate,
  } = props.value;
  typedError.value = "";
  if (
    !text.trim() ||
    (selectionMode ?? "single") !== "single" ||
    showTime ||
    timeOnly
  )
    return;
  if (dayjsFormatInput !== "DD/MM/YYYY") return;

  const typed = dayjs(text.trim(), ["DD/MM/YYYY", "D/M/YYYY"], true);
  const day = (date: Date) => dayjs(date).startOf("day");
  if (!typed.isValid()) {
    typedError.value = `«${text}» no es una fecha. Escríbela como dd/mm/aaaa.`;
  } else if (maxDate && typed.isAfter(day(maxDate))) {
    typedError.value = `No se aceptó ${text}: la fecha máxima es ${dayjs(maxDate).format("DD/MM/YYYY")}.`;
  } else if (minDate && typed.isBefore(day(minDate))) {
    typedError.value = `No se aceptó ${text}: la fecha mínima es ${dayjs(minDate).format("DD/MM/YYYY")}.`;
  }
};
// Lo último tecleado: al perder el foco PrimeVue ya puede haber vaciado el campo.
let typedText = "";
const onType = (event: Event) => {
  typedText = (event.target as HTMLInputElement).value;
  typedError.value = "";
};
const clearTypedError = () => {
  typedText = "";
  typedError.value = "";
};
// Enter confirma la fecha escrita, no envía el formulario (PrimeVue solo emite `keydown` con Enter).
const onEnter = (event: Event) => {
  event.preventDefault();
  checkTyped((event.target as HTMLInputElement).value);
};
// Elegir en el calendario o cambiar el valor desde fuera deja el aviso sin sentido.
watch(model, clearTypedError);
const errorText = computed(() => typedError.value || props.value.messageError);

const pt = computed(() => ({
  ...(propsInit.pt as object | undefined),
  pcPrevButton: { root: { disabled: prevDisabled.value } },
  pcNextButton: { root: { disabled: nextDisabled.value } },
}));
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
    <DatePicker
      ref="picker"
      class="w-full"
      v-bind="controlProps"
      :input-id="controlId"
      :pt="pt"
      v-model="internalModel"
      :invalid="!!typedError || props.invalid"
      @input="onType"
      @blur="checkTyped(typedText)"
      @keydown="onEnter"
      @date-select="clearTypedError"
      @clear-click="clearTypedError"
    />
    <MessageCore
      v-if="errorText"
      :id="errorId"
      :text="errorText"
      severity="error"
      variant="simple"
    />
  </div>
</template>
