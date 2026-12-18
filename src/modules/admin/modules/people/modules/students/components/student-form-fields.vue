<script setup lang="ts">
/* eslint-disable vue/no-mutating-props -- `fields` son los Ref de vee-validate del slot de CrudForm: se escribe en `.value`, no se reasigna la prop. */
import type { Ref } from "vue";
import { initialsFromParts } from "@/shared/utils/initials";
import { IMAGE_SPECS } from "@/modules/admin/constants/image-specs";
import {
  AGE_LIMIT,
  birthDateMax,
  birthDateMin,
} from "@/modules/admin/constants/age-limits";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import {
  InputPhoneCore,
  InputTextCore,
  DatePicketCore,
  SelectCore,
  TextAreaCore,
} from "@/shared/components";
import {
  GENDER_OPTIONS,
  DOCUMENT_TYPE_OPTIONS,
  CAREER_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
} from "@/modules/admin/constants/options";
import type { DocumentRule } from "@/modules/admin/constants/documents";

import FormSection from "@/modules/admin/modules/people/shared/form/form-section.vue";
import PasswordField from "@/modules/admin/modules/people/shared/form/password-field.vue";
import FieldGroup from "@/modules/admin/components/ui/field-group.vue";
import { useEmailSuggestion } from "@/modules/admin/modules/people/shared/form/useEmailSuggestion";
import { useDuplicateCheck } from "@/modules/admin/modules/people/shared/form/useDuplicateCheck";
import {
  findStudentByDocument,
  findUserByEmail,
} from "@/modules/admin/modules/people/shared/form/duplicate-finders";
import type { UserBodyDTO } from "@/modules/admin/modules/security/modules/users/dto/user.dto";

/**
 * Campos del alta de estudiante. Recibe los `fields`/`errors` del slot de
 * `CrudForm` y notifica foto y tipo de documento por eventos.
 */
defineProps<{
  fields: { [K in keyof UserBodyDTO]: Ref<UserBodyDTO[K]> };
  errors: Partial<Record<string, string | undefined>>;
  documentRule: DocumentRule;
}>();

const emit = defineEmits<{
  (e: "select-photo", file: File): void;
  (e: "clear-photo"): void;
  (e: "document-type-change", value: string | null): void;
}>();

const { suggest: suggestEmail } = useEmailSuggestion();
const {
  duplicates,
  check: checkDuplicate,
  clear: clearDuplicate,
} = useDuplicateCheck();
</script>

<template>
  <FormSection title="Datos personales">
    <!-- Al salir de los nombres se sugiere el correo institucional. -->
    <FieldGroup @focusout="suggestEmail(fields)">
      <InputTextCore
        v-model="fields.first_name.value"
        label="Nombres"
        :invalid="!!errors.first_name"
        :message-error="errors.first_name"
        v-keyfilter.lettersSpaces
      />
      <InputTextCore
        v-model="fields.last_name.value"
        label="Apellidos"
        :invalid="!!errors.last_name"
        :message-error="errors.last_name"
        v-keyfilter.lettersSpaces
      />
    </FieldGroup>

    <ImageField
      v-bind="IMAGE_SPECS.photo"
      label="Foto de perfil"
      variant="avatar"
      :fallback-text="initialsFromParts(fields.first_name.value, fields.last_name.value)"
      :max-kb="500"
      accept="image/jpeg,image/png"
      hint="JPG o PNG, hasta 500 KB. Opcional."
      @select="emit('select-photo', $event)"
      @clear="emit('clear-photo')"
    />

    <FieldGroup>
      <SelectCore
        v-model="fields.gender.value"
        label="Género"
        :options="GENDER_OPTIONS"
        option-label="label"
        option-value="value"
        placeholder="Selecciona un género"
        :invalid="!!errors.gender"
        :message-error="errors.gender"
      />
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
    </FieldGroup>

    <FieldGroup>
      <SelectCore
        v-model="fields.document_type.value"
        label="Tipo de documento"
        :options="DOCUMENT_TYPE_OPTIONS"
        option-label="label"
        option-value="value"
        placeholder="Selecciona un tipo"
        :invalid="!!errors.document_type"
        :message-error="errors.document_type"
        @update:model-value="
          emit('document-type-change', ($event as string) ?? null)
        "
      />
      <InputTextCore
        v-model="fields.document_number.value"
        label="Número de documento"
        :hint-label="documentRule.hint"
        :maxlength="documentRule.length ?? documentRule.max"
        :invalid="!!errors.document_number || !!duplicates.document_number"
        :message-error="
          errors.document_number || duplicates.document_number || undefined
        "
        v-keyfilter="documentRule.numericOnly ? /^\d+$/ : /^[A-Za-z0-9]+$/"
        @update:model-value="clearDuplicate('document_number')"
        @focusout="
          checkDuplicate(
            'document_number',
            fields.document_number.value,
            findStudentByDocument,
          )
        "
      />
    </FieldGroup>
  </FormSection>

  <FormSection
    title="Acceso"
    description="Con estos datos la persona inicia sesión en el aula."
  >
    <FieldGroup>
      <InputTextCore
        v-model="fields.email.value"
        label="Correo"
        hint-label="Con este correo iniciará sesión"
        :invalid="!!errors.email || !!duplicates.email"
        :message-error="errors.email || duplicates.email || undefined"
        @update:model-value="clearDuplicate('email')"
        @focusout="
          checkDuplicate('email', fields.email.value, findUserByEmail)
        "
      />
      <PasswordField
        v-model="fields.password.value"
        label="Contraseña temporal"
        :invalid="!!errors.password"
        :message-error="errors.password"
      />
    </FieldGroup>
  </FormSection>

  <FormSection title="Académico">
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
    <!-- La API lo exige solo cuando la carrera es "other". -->
    <InputTextCore
      v-if="fields.career.value === 'other'"
      v-model="fields.other_career.value"
      label="Especifica la carrera"
      :invalid="!!errors.other_career"
      :message-error="errors.other_career"
    />
  </FormSection>

  <FormSection title="Contacto">
    <InputPhoneCore
      v-model="fields.phone.value"
      name="phone"
      label="Teléfono"
      :invalid="!!errors.phone"
      :message-error="errors.phone"
    />
    <TextAreaCore
      v-model="fields.address.value"
      label="Dirección"
      :rows="2"
      :invalid="!!errors.address"
      :message-error="errors.address"
    />
  </FormSection>
</template>
