<script setup lang="ts">
/* eslint-disable vue/no-mutating-props -- `fields` son los Ref de vee-validate del slot de CrudForm: se escribe en `.value`, no se reasigna la prop. */
import type { Ref } from "vue";
import {
  InputTextCore,
  SelectCore,
  DatePicketCore,
} from "@/shared/components";
import {
  AGE_LIMIT,
  birthDateMax,
  birthDateMin,
} from "@/modules/admin/constants/age-limits";
import {
  CAREER_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
} from "@/modules/admin/constants/options";
import FormSection from "@/modules/admin/modules/people/shared/form/form-section.vue";
import FieldGroup from "@/modules/admin/components/ui/field-group.vue";

import type { UserBodyDTO } from "../../dto/user.dto";

/** Ficha de alumno: se muestra cuando el usuario tiene el rol STUDENT. */
defineProps<{
  fields: { [K in keyof UserBodyDTO]: Ref<UserBodyDTO[K]> };
  errors: Partial<Record<string, string | undefined>>;
}>();
</script>

<template>
  <FormSection title="Perfil de alumno">
    <FieldGroup>
      <SelectCore
        v-model="fields.education_level.value"
        label="Nivel educativo"
        :options="EDUCATION_LEVEL_OPTIONS"
        option-label="label"
        option-value="value"
        placeholder="Selecciona un nivel"
        :invalid="!!errors.education_level"
        :message-error="errors.education_level"
      />
      <SelectCore
        v-model="fields.career.value"
        label="Carrera"
        :options="CAREER_OPTIONS"
        option-label="label"
        option-value="value"
        placeholder="Selecciona una carrera"
        :invalid="!!errors.career"
        :message-error="errors.career"
      />
    </FieldGroup>
    <InputTextCore
      v-if="fields.career.value === 'other'"
      v-model="fields.other_career.value"
      label="Especifica la carrera"
      :invalid="!!errors.other_career"
      :message-error="errors.other_career"
    />
    <FieldGroup>
      <DatePicketCore
        v-model="fields.birth_date.value"
        label="Fecha de nacimiento"
        dayjs-format-value="YYYY-MM-DD"
        :min-date="birthDateMin()"
        :max-date="birthDateMax()"
        :hint-label="`Entre ${AGE_LIMIT.min} y ${AGE_LIMIT.max} años`"
        :invalid="!!errors.birth_date"
        :message-error="errors.birth_date"
      />
      <InputTextCore
        v-model="fields.address.value"
        label="Dirección"
        :invalid="!!errors.address"
        :message-error="errors.address"
      />
    </FieldGroup>
  </FormSection>
</template>
