<script setup lang="ts">
import { IMAGE_SPECS } from "@/modules/admin/constants/image-specs";
/* eslint-disable vue/no-mutating-props -- `fields` son los Ref de vee-validate del slot de CrudForm: se escribe en `.value`, no se reasigna la prop. */
import type { Ref } from "vue";
import { initialsFromParts } from "@/shared/utils/initials";
import {
  mdiAccountKeyOutline,
  mdiCardAccountDetailsOutline,
  mdiInformationOutline,
  mdiLockOutline,
} from "@mdi/js";
import { HeroCore, InputTextCore, SelectCore } from "@/shared/components";
import {
  GENDER_OPTIONS,
  MAX_SESSIONS_OPTIONS,
} from "@/modules/admin/constants/options";
import type { DocumentRule } from "@/modules/admin/constants/documents";

import FormSection from "@/modules/admin/modules/people/shared/form/form-section.vue";
import PasswordField from "@/modules/admin/modules/people/shared/form/password-field.vue";
import FieldGroup from "@/modules/admin/components/ui/field-group.vue";
import { useDuplicateCheck } from "@/modules/admin/modules/people/shared/form/useDuplicateCheck";
import { findUserByEmail } from "@/modules/admin/modules/people/shared/form/duplicate-finders";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import RoleChips from "@/modules/admin/components/ui/role-chips.vue";

import CommonProfileFields from "./common-profile-fields.vue";
import TeacherProfileFields from "./teacher-profile-fields.vue";
import StudentProfileFields from "./student-profile-fields.vue";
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
  rolesLoading?: boolean;
  rolesFailed?: boolean;
  isTeacher: boolean;
  isStudent: boolean;
  documentRule: DocumentRule;
  photoHint: string;
  currentPhoto?: string | null;
  passwordPlaceholder?: string;
  /** Aviso bajo la contraseña (al editar: qué pasa si se cambia). */
  passwordNotice?: string;
  /** Al editar el correo no se cambia: es con lo que el usuario entra. */
  emailReadonly?: boolean;
  /** Correo guardado al editar: no se avisa como duplicado de sí mismo. */
  originalEmail?: string | null;
  /** Al editar, el documento no llega en el usuario y no se puede comparar con el original. */
  skipDocumentCheck?: boolean;
}>();

const emit = defineEmits<{
  (e: "select-photo", file: File): void;
  (e: "clear-photo"): void;
  (e: "roles-change", value: unknown): void;
  (e: "roles-retry"): void;
  (e: "document-type-change", value: string | null): void;
}>();

const {
  duplicates,
  check: checkDuplicate,
  clear: clearDuplicate,
} = useDuplicateCheck();
</script>

<template>
  <FormSection
    title="Acceso"
    :description="
      emailReadonly
        ? 'Su correo de acceso no se cambia. Aquí defines qué puede hacer.'
        : 'Con qué correo entra y qué puede hacer.'
    "
    :icon="mdiAccountKeyOutline"
  >
    <FieldGroup>
      <InputTextCore
        v-model="fields.email.value"
        label="Correo"
        :disabled="emailReadonly"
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
    </FieldGroup>

    <!-- Los roles van a ancho completo: son chips en fila, no un campo. -->
    <RoleChips
      v-model="fields.roles.value"
      label="Roles de acceso"
      :options="roles"
      :loading="rolesLoading"
      :failed="rolesFailed"
      @retry="emit('roles-retry')"
      hint="Un usuario puede tener varios roles. TEACHER y STUDENT piden datos adicionales más abajo."
      :invalid="!!errors.roles"
      :message-error="errors.roles"
      @update:model-value="emit('roles-change', $event)"
    />
  </FormSection>

  <FormSection
    title="Contraseña"
    description="Como administrador puedes fijarla tú."
    :icon="mdiLockOutline"
  >
    <div class="max-w-xl">
      <PasswordField
        v-model="fields.password.value"
        label="Contraseña"
        :placeholder="passwordPlaceholder"
        :invalid="!!errors.password"
        :message-error="errors.password"
      />
    </div>
    <p
      v-if="passwordNotice"
      class="flex items-start gap-2 rounded-adm-md border border-line-soft bg-surface-sand px-3.5 py-2.5 text-adm-sm leading-relaxed text-secondary-500"
    >
      <HeroCore :path="mdiInformationOutline" class="mt-0.5 size-4 shrink-0 text-secondary-400" />
      {{ passwordNotice }}
    </p>
  </FormSection>

  <FormSection
    title="Datos personales"
    description="Quién es y cómo se le muestra."
    :icon="mdiCardAccountDetailsOutline"
  >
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

    <CommonProfileFields
      v-if="isTeacher || isStudent"
      :fields="fields"
      :errors="errors"
      :is-teacher="isTeacher"
      :is-student="isStudent"
      :document-rule="documentRule"
      :skip-document-check="skipDocumentCheck"
      @document-type-change="emit('document-type-change', $event)"
    />
  </FormSection>

  <TeacherProfileFields v-if="isTeacher" :fields="fields" :errors="errors" />

  <StudentProfileFields v-if="isStudent" :fields="fields" :errors="errors" />
</template>
