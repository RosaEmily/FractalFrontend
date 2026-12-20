<script setup lang="ts">
import { IMAGE_SPECS } from "@/modules/admin/constants/image-specs";
/**
 * Campos del paso "Datos de la cohorte" (nombre, cupos, precio, moneda y
 * opciones avanzadas). Los cambios suben por `field` y `image`; el padre es
 * quien escribe en el formulario.
 */
import { InputTextCore, InputNumberCore, SelectCore } from "@/shared/components";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import type { Currency } from "../../../currencies/models/currency.model";
import type { OfferFormFields } from "../../utils/offer-form-schema";

defineProps<{
  fields: OfferFormFields;
  errors: Record<string, string | undefined>;
  currencies: Currency[];
  currentImage: string | null;
  imageHint: string;
}>();

const advancedOpen = defineModel<boolean>("advancedOpen", { required: true });

const emit = defineEmits<{
  field: [key: string, value: unknown];
  image: [file: File | null];
}>();
</script>

<template>
  <InputTextCore
    :model-value="fields.name!.value as string"
    label="Nombre del programa"
    required
    :invalid="!!errors.name"
    :message-error="errors.name"
    @update:model-value="emit('field', 'name', $event)"
  />

  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
    <InputNumberCore
      :model-value="fields.min_students!.value as number"
      label="Cupo mínimo"
      required
      :min="1"
      :invalid="!!errors.min_students"
      :message-error="errors.min_students"
      @update:model-value="emit('field', 'min_students', $event)"
    />
    <InputNumberCore
      :model-value="fields.max_students!.value as number"
      label="Cupo máximo"
      required
      :min="Number(fields.min_students!.value) || 1"
      :invalid="!!errors.max_students"
      :message-error="errors.max_students"
      @update:model-value="emit('field', 'max_students', $event)"
    />
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-[1fr_14rem] gap-3.5">
    <InputNumberCore
      :model-value="fields.price!.value as number"
      label="Precio"
      required
      hint-label="Incluye IGV."
      :min="0"
      :min-fraction-digits="2"
      :max-fraction-digits="2"
      placeholder="0.00"
      :invalid="!!errors.price"
      :message-error="errors.price"
      @update:model-value="emit('field', 'price', $event)"
    />
    <SelectCore
      :model-value="fields.currency_id!.value as number"
      label="Moneda"
      required
      optionLabel="name"
      optionValue="id"
      placeholder="Moneda"
      :options="currencies"
      :invalid="!!errors.currency_id"
      :message-error="errors.currency_id"
      @update:model-value="emit('field', 'currency_id', $event)"
    />
  </div>

  <button
    type="button"
    class="inline-flex cursor-pointer items-center gap-1.5 self-start text-adm-sm font-semibold text-primary-600"
    @click="advancedOpen = !advancedOpen"
  >
    <span class="inline-block transition-transform" :class="advancedOpen ? 'rotate-90' : ''">›</span>
    Opciones avanzadas
  </button>
  <div v-if="advancedOpen" class="flex flex-col gap-3.5 border-t border-line-soft pt-3.5">
    <InputTextCore
      :model-value="fields.prefix!.value as string"
      label="Prefijo"
      hint-label="Código corto interno, formato SIGLAS-AÑO-COHORTE."
      :invalid="!!errors.prefix"
      :message-error="errors.prefix"
      @update:model-value="emit('field', 'prefix', $event)"
    />
    <ImageField
      v-bind="IMAGE_SPECS.cover"
      label="Imagen"
      :current="currentImage"
      :hint="imageHint"
      accept="image/jpeg,image/png,image/webp"
      :max-kb="500"
      @select="(file) => emit('image', file)"
      @clear="emit('image', null)"
    />
  </div>
</template>
