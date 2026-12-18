<script setup lang="ts">
import { IMAGE_SPECS } from "@/modules/admin/constants/image-specs";
/* eslint-disable vue/no-mutating-props -- `fields` son los Ref de vee-validate del slot de CrudForm: se escribe en `.value`, no se reasigna la prop. */
import type { Ref } from "vue";
import { initialsFromParts } from "@/shared/utils/initials";
import {
  InputPhoneCore,
  InputTextCore,
  InputNumberCore,
  SelectCore,
  DatePicketCore,
  TextAreaCore,
} from "@/shared/components";
import {
  AGE_LIMIT,
  birthDateMax,
  birthDateMin,
} from "@/modules/admin/constants/age-limits";
import {
  GENDER_OPTIONS,
  MAX_SESSIONS_OPTIONS,
  DOCUMENT_TYPE_OPTIONS,
  ACADEMIC_DEGREE_OPTIONS,
  CAREER_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
} from "@/modules/admin/constants/options";
import { EXPERIENCE_YEARS_LIMIT } from "@/modules/admin/constants/numeric-limits";
import type { DocumentRule } from "@/modules/admin/constants/documents";

import FormSection from "@/modules/admin/modules/people/shared/form/form-section.vue";
import PasswordField from "@/modules/admin/modules/people/shared/form/password-field.vue";
import FieldGroup from "@/modules/admin/components/ui/field-group.vue";
import { useDuplicateCheck } from "@/modules/admin/modules/people/shared/form/useDuplicateCheck";
import {
  findStudentByDocument,
  findTeacherByDocument,
  findUserByEmail,
} from "@/modules/admin/modules/people/shared/form/duplicate-finders";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import RoleChips from "@/modules/admin/components/ui/role-chips.vue";

import type { UserBodyDTO } from "../../dto/user.dto";
import type { Role } from "../../../roles/models/role.model";

/**
 * Campos compartidos por las pantallas de crear y actualizar usuario. Recibe
 * los `fields`/`errors` del slot de `CrudForm` y notifica los cambios por
 * eventos; no muta ninguna prop.
 */
const props = defineProps<{
  fields: { [K in keyof UserBodyDTO]: Ref<UserBodyDTO[K]> };
  errors: Partial<Record<string, string | undefined>>;
  roles: Role[];
  isTeacher: boolean;
  isStudent: boolean;
  documentRule: DocumentRule;
  photoHint: string;
  currentPhoto?: string | null;
  passwordPlaceholder?: string;
  /** Correo guardado al editar: no se avisa como duplicado de sí mismo. */
  originalEmail?: string | null;
  /** Al editar, el documento no llega en el usuario y no se puede comparar con el original. */
  skipDocumentCheck?: boolean;
}>();

const emit = defineEmits<{
  (e: "select-photo", file: File): void;
  (e: "clear-photo"): void;
  (e: "roles-change", value: unknown): void;
  (e: "document-type-change", value: string | null): void;
}>();

const {
  duplicates,
  check: checkDuplicate,
  clear: clearDuplicate,
} = useDuplicateCheck();

/** El documento vive en la ficha de docente o de alumno, según los roles elegidos. */
const checkDocument = async (value: string | null | undefined) => {
  if (props.skipDocumentCheck) return;
  await checkDuplicate(
    "document_number",
    value,
    async (doc) =>
      (props.isTeacher ? await findTeacherByDocument(doc) : null) ??
      (props.isStudent ? await findStudentByDocument(doc) : null),
  );
};
</script>

<template>
  <FormSection title="Acceso">
    <FieldGroup>
      <InputTextCore
        v-model="fields.email.value"
        label="Correo"
        :invalid="!!errors.email || !!duplicates.email"
        :message-error="errors.email || duplicates.email || undefined"
        @update:model-value="clearDuplicate('email')"
        @focusout="
          checkDuplicate(
            'email',
            fields.email.value,
            findUserByEmail,
            originalEmail,
          )
        "
      />
      <PasswordField
        v-model="fields.password.value"
        label="Contraseña"
        :placeholder="passwordPlaceholder"
        :invalid="!!errors.password"
        :message-error="errors.password"
      />
    </FieldGroup>

    <!-- Los roles van a ancho completo: son chips en fila, no un campo. -->
    <RoleChips
      v-model="fields.roles.value"
      label="Roles de acceso"
      :options="roles"
      hint="Un usuario puede tener varios roles. TEACHER y STUDENT piden datos adicionales más abajo."
      :invalid="!!errors.roles"
      :message-error="errors.roles"
      @update:model-value="emit('roles-change', $event)"
    />

    <!--
      Select y no input numérico: el rango es 1-4 y el usuario elige un
      dispositivo, no teclea un número. Mismo control que en el perfil.
    -->
    <SelectCore
      v-model="fields.max_sessions.value"
      label="Sesiones simultáneas permitidas"
      :options="MAX_SESSIONS_OPTIONS"
      option-label="label"
      option-value="value"
      placeholder="Selecciona un máximo"
      :invalid="!!errors.max_sessions"
      :message-error="errors.max_sessions"
    />
  </FormSection>

  <FormSection title="Datos personales">
    <FieldGroup>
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
      :current="currentPhoto"
      :fallback-text="initialsFromParts(fields.first_name.value, fields.last_name.value)"
      :max-kb="500"
      accept="image/jpeg,image/png"
      :hint="photoHint"
      @select="emit('select-photo', $event)"
      @clear="emit('clear-photo')"
    />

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

    <!-- Datos comunes a las fichas de docente y alumno -->
    <FieldGroup v-if="isTeacher || isStudent" :cols="3">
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
        @focusout="checkDocument(fields.document_number.value)"
      />
      <InputPhoneCore
        v-model="fields.phone.value"
        name="phone"
        label="Teléfono"
        :invalid="!!errors.phone"
        :message-error="errors.phone"
      />
    </FieldGroup>
  </FormSection>

  <!-- Ficha de docente -->
  <FormSection v-if="isTeacher" title="Perfil de docente">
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

  <!-- Ficha de alumno -->
  <FormSection v-if="isStudent" title="Perfil de alumno">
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
