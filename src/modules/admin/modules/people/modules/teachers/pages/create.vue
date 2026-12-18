<script setup lang="ts">
import { initialsFromParts } from "@/shared/utils/initials";
import { IMAGE_SPECS } from "@/modules/admin/constants/image-specs";
import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import {
  InputPhoneCore,
  InputTextCore,
  InputNumberCore,
  SelectCore,
  TextAreaCore,
} from "@/shared/components";
import {
  GENDER_OPTIONS,
  DOCUMENT_TYPE_OPTIONS,
  ACADEMIC_DEGREE_OPTIONS,
} from "@/modules/admin/constants/options";
import { EXPERIENCE_YEARS_LIMIT } from "@/modules/admin/constants/numeric-limits";
import FormSection from "@/modules/admin/modules/people/shared/form/form-section.vue";
import PasswordField from "@/modules/admin/modules/people/shared/form/password-field.vue";
import FieldGroup from "@/modules/admin/components/ui/field-group.vue";
import { useEmailSuggestion } from "@/modules/admin/modules/people/shared/form/useEmailSuggestion";
import { useDuplicateCheck } from "@/modules/admin/modules/people/shared/form/useDuplicateCheck";
import {
  findTeacherByDocument,
  findUserByEmail,
} from "@/modules/admin/modules/people/shared/form/duplicate-finders";
import { useTeacherCreate } from "../composables/useTeacherCreate";

/**
 * Alta de instructores.
 *
 * ⚠️ **Crea un USUARIO con rol TEACHER, no una fila suelta en `teachers`.**
 * El perfil es 1:1 con `users`: sin usuario no hay correo ni acceso, y
 * `academic/teachers` solo escribe su propia tabla. `security/users` crea ambos
 * registros en una sola petición —foto incluida— y es ADMIN-only.
 */
const {
  photo,
  documentType,
  documentRule,
  initialValues,
  formSchema,
  onSubmit,
} = useTeacherCreate();
const { suggest: suggestEmail } = useEmailSuggestion();
const {
  duplicates,
  check: checkDuplicate,
  clear: clearDuplicate,
} = useDuplicateCheck();
</script>

<template>
  <CrudForm
    title="Crear Instructor"
    :schema="formSchema"
    :initial-values="initialValues"
    redirect="teachers.list"
    :service="onSubmit"
  >
    <template #default="{ fields, errors }">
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
          @select="photo = $event"
          @clear="photo = null"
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
          <InputPhoneCore
            v-model="fields.phone.value"
            name="phone"
            label="Teléfono"
            :invalid="!!errors.phone"
            :message-error="errors.phone"
          />
        </FieldGroup>

        <FieldGroup>
          <!--
            El tipo se replica en `documentType` porque de él dependen la
            longitud válida, el tope de caracteres y el texto de ayuda del
            número; `CrudForm` guarda los campos en su propio estado.
          -->
          <SelectCore
            v-model="fields.document_type.value"
            label="Tipo de documento"
            :options="DOCUMENT_TYPE_OPTIONS"
            option-label="label"
            option-value="value"
            placeholder="Selecciona un tipo"
            :invalid="!!errors.document_type"
            :message-error="errors.document_type"
            @update:model-value="documentType = ($event as string) ?? null"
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
                findTeacherByDocument,
              )
            "
          />
        </FieldGroup>
      </FormSection>

      <FormSection
        title="Acceso"
        description="Con estos datos la persona inicia sesión."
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

      <FormSection title="Perfil profesional">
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

        <FieldGroup>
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
          <!-- La API lo exige solo cuando el título es "other". -->
          <InputTextCore
            v-if="fields.academic_degree.value === 'other'"
            v-model="fields.other_academic_degree.value"
            label="Especifica el título"
            :invalid="!!errors.other_academic_degree"
            :message-error="errors.other_academic_degree"
          />
        </FieldGroup>

        <TextAreaCore
          v-model="fields.description.value"
          label="Biografía"
          hint-label="Se muestra en la web pública"
          :rows="4"
          :invalid="!!errors.description"
          :message-error="errors.description"
        />
      </FormSection>
    </template>
  </CrudForm>
</template>
