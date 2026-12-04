<script setup lang="ts">
/* eslint-disable vue/no-mutating-props -- `fields` son los Ref de vee-validate del slot de CrudForm: se escribe en `.value`, no se reasigna la prop. */
import type { Ref } from "vue";
import {
  InputPhoneCore,
  InputTextCore,
  InputPasswordCore,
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

import ImageField from "@/modules/admin/components/ui/image-field.vue";
import RoleChips from "@/modules/admin/components/ui/role-chips.vue";

import type { UserBodyDTO } from "../../dto/user.dto";
import type { Role } from "../../../roles/models/role.model";

/**
 * Campos compartidos por las pantallas de crear y actualizar usuario. Recibe
 * los `fields`/`errors` del slot de `CrudForm` y notifica los cambios por
 * eventos; no muta ninguna prop.
 */
defineProps<{
  fields: { [K in keyof UserBodyDTO]: Ref<UserBodyDTO[K]> };
  errors: Partial<Record<string, string | undefined>>;
  roles: Role[];
  isTeacher: boolean;
  isStudent: boolean;
  documentRule: DocumentRule;
  initials: string;
  photoHint: string;
  currentPhoto?: string | null;
  passwordPlaceholder?: string;
}>();

const emit = defineEmits<{
  (e: "select-photo", file: File): void;
  (e: "clear-photo"): void;
  (e: "roles-change", value: unknown): void;
  (e: "document-type-change", value: string | null): void;
}>();
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <InputTextCore
      v-model="fields.email.value"
      label="Correo"
      :invalid="!!errors.email"
      :message-error="errors.email"
    />
    <InputPasswordCore
      v-model="fields.password.value"
      label="Contraseña"
      :placeholder="passwordPlaceholder"
      :invalid="!!errors.password"
      :message-error="errors.password"
    />
  </div>

  <ImageField
    label="Foto de perfil"
    variant="avatar"
    :current="currentPhoto"
    :fallback-text="initials"
    :max-kb="500"
    accept="image/jpeg,image/png"
    :hint="photoHint"
    @select="emit('select-photo', $event)"
    @clear="emit('clear-photo')"
  />

  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
  </div>

  <!-- Los roles van a ancho completo: son chips en fila, no un campo. -->
  <RoleChips
    v-model="fields.roles.value"
    label="Roles · define qué datos adicionales se piden"
    :options="roles"
    hint="Un usuario puede tener más de un rol. TEACHER y STUDENT abren campos adicionales abajo."
    :invalid="!!errors.roles"
    :message-error="errors.roles"
    @update:model-value="emit('roles-change', $event)"
  />

  <!-- Datos comunes a las fichas de docente y alumno -->
  <template v-if="isTeacher || isStudent">
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <SelectCore
        v-model="fields.document_type.value"
        label="Tipo de documento"
        :options="DOCUMENT_TYPE_OPTIONS"
        option-label="label"
        option-value="value"
        placeholder="Selecciona un tipo"
        :invalid="!!errors.document_type"
        :message-error="errors.document_type"
        @update:model-value="emit('document-type-change', ($event as string) ?? null)"
      />
      <InputTextCore
        v-model="fields.document_number.value"
        label="Número de documento"
        :hint-label="documentRule.hint"
        :maxlength="documentRule.length ?? documentRule.max"
        :invalid="!!errors.document_number"
        :message-error="errors.document_number"
        v-keyfilter="documentRule.numericOnly ? /^\d+$/ : /^[A-Za-z0-9]+$/"
      />
      <InputPhoneCore
        v-model="fields.phone.value"
        name="phone"
        label="Teléfono"
        :invalid="!!errors.phone"
        :message-error="errors.phone"
      />
    </div>
  </template>

  <!-- Ficha de docente -->
  <template v-if="isTeacher">
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
    </div>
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
  </template>

  <!-- Ficha de alumno -->
  <template v-if="isStudent">
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
    </div>
    <InputTextCore
      v-if="fields.career.value === 'other'"
      v-model="fields.other_career.value"
      label="Especifica la carrera"
      :invalid="!!errors.other_career"
      :message-error="errors.other_career"
    />
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
    </div>
  </template>
</template>
