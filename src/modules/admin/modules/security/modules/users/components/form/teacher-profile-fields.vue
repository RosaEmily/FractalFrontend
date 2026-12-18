<script setup lang="ts">
/* eslint-disable vue/no-mutating-props -- `fields` son los Ref de vee-validate del slot de CrudForm: se escribe en `.value`, no se reasigna la prop. */
import type { Ref } from "vue";
import {
  InputTextCore,
  InputNumberCore,
  SelectCore,
  TextAreaCore,
} from "@/shared/components";
import { ACADEMIC_DEGREE_OPTIONS } from "@/modules/admin/constants/options";
import { EXPERIENCE_YEARS_LIMIT } from "@/modules/admin/constants/numeric-limits";
import FormSection from "@/modules/admin/modules/people/shared/form/form-section.vue";
import FieldGroup from "@/modules/admin/components/ui/field-group.vue";

import type { UserBodyDTO } from "../../dto/user.dto";

/** Ficha de docente: se muestra cuando el usuario tiene el rol TEACHER. */
defineProps<{
  fields: { [K in keyof UserBodyDTO]: Ref<UserBodyDTO[K]> };
  errors: Partial<Record<string, string | undefined>>;
}>();
</script>

<template>
  <FormSection title="Perfil de docente">
    <FieldGroup>
      <InputTextCore
        v-model="fields.specialty.value"
        label="Especialidad"
        :invalid="!!errors.specialty"
        :message-error="errors.specialty"
      />
      <InputNumberCore
        v-model="fields.experience_years.value"
        label="Años de experiencia"
        :min="EXPERIENCE_YEARS_LIMIT.min"
        :max="EXPERIENCE_YEARS_LIMIT.max"
        :invalid="!!errors.experience_years"
        :message-error="errors.experience_years"
      />
    </FieldGroup>
    <SelectCore
      v-model="fields.academic_degree.value"
      label="Título académico"
      :options="ACADEMIC_DEGREE_OPTIONS"
      option-label="label"
      option-value="value"
      placeholder="Selecciona un título"
      :invalid="!!errors.academic_degree"
      :message-error="errors.academic_degree"
    />
    <InputTextCore
      v-if="fields.academic_degree.value === 'other'"
      v-model="fields.other_academic_degree.value"
      label="Especifica el título académico"
      :invalid="!!errors.other_academic_degree"
      :message-error="errors.other_academic_degree"
    />
    <TextAreaCore
      v-model="fields.description.value"
      label="Descripción"
      :rows="3"
      :invalid="!!errors.description"
      :message-error="errors.description"
    />
  </FormSection>
</template>
