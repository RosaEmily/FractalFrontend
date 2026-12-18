<script setup lang="ts">
import { initialsFromParts } from "@/shared/utils/initials";
import { useToastStore } from "@/shared/stores/useToastStore";
import { IMAGE_SPECS } from "@/modules/admin/constants/image-specs";
import { z } from "zod";
import { strongPassword } from "@/shared/utils/password-schema";
import {
  documentNumberSchema,
  phoneSchema,
} from "@/modules/admin/utils/document-schema";
import { getDocumentRule } from "@/modules/admin/constants/documents";
import { computed, ref } from "vue";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import {
  AGE_LIMIT,
  birthDateMax,
  birthDateMin,
  isValidBirthDate,
} from "@/modules/admin/constants/age-limits";
import ImageField from "@/modules/admin/components/ui/image-field.vue";
import { withRefinements } from "@/shared/utils/zod/withRefinements";
import { lettersSpaces } from "@/shared/utils/zod/shortcuts";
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

import FormSection from "@/modules/admin/modules/people/shared/form/form-section.vue";
import PasswordField from "@/modules/admin/modules/people/shared/form/password-field.vue";
import FieldGroup from "@/modules/admin/components/ui/field-group.vue";
import { useEmailSuggestion } from "@/modules/admin/modules/people/shared/form/useEmailSuggestion";
import { useDuplicateCheck } from "@/modules/admin/modules/people/shared/form/useDuplicateCheck";
import {
  findStudentByDocument,
  findUserByEmail,
} from "@/modules/admin/modules/people/shared/form/duplicate-finders";
import userService from "@/modules/admin/modules/security/modules/users/services/user.service";
import type { UserBodyDTO } from "@/modules/admin/modules/security/modules/users/dto/user.dto";
import { useCreateRole } from "@/modules/admin/modules/people/shared/form/useCreateRole";

/**
 * Alta de estudiantes.
 *
 * ⚠️ **Crea un USUARIO con rol STUDENT, no una fila suelta en `students`.**
 * El perfil es 1:1 con `users`: sin usuario no hay correo ni acceso, y
 * `academic/students` solo escribe su propia tabla. `security/users` crea ambos
 * registros en una sola petición —foto incluida— y es ADMIN-only.
 */
const { suggest: suggestEmail } = useEmailSuggestion();
const {
  duplicates,
  check: checkDuplicate,
  clear: clearDuplicate,
} = useDuplicateCheck();

/** Id del rol STUDENT, necesario para el alta. Se resuelve al montar. */
const { roleId } = useCreateRole("STUDENT", { name: "students.list" });
const photo = ref<File | null>(null);

const initialValues = ref<UserBodyDTO>({
  first_name: null,
  last_name: null,
  // El rol lo fija el submit con el id resuelto al montar.
  roles: [],
  email: null,
  password: null,
  gender: null,
  // Como el alta de docente: la API aplica el default si no se expone.
  max_sessions: 1,
  document_type: null,
  document_number: null,
  phone: null,
  education_level: null,
  career: null,
  other_career: null,
  birth_date: null,
  address: null,
  // Campos de la ficha de docente: este formulario no los pide.
  specialty: null,
  experience_years: null,
  description: null,
  academic_degree: null,
  other_academic_degree: null,
});

/*
 * Tipo de documento elegido: de él dependen la longitud válida, el tope de
 * caracteres, el filtro de teclas y el texto de ayuda del número.
 */
const documentType = ref<string | null>(null);
const documentRule = computed(() => getDocumentRule(documentType.value));

const formSchema = computed(() => z.object({
  first_name: withRefinements(
    z
      .string({ message: "El nombre es obligatorio" })
      .min(2, { message: "Debe tener al menos 2 caracteres" })
      .max(100, { message: "No puede tener más de 100 caracteres" }),
    lettersSpaces,
  ),
  last_name: withRefinements(
    z
      .string({ message: "El apellido es obligatorio" })
      .min(2, { message: "Debe tener al menos 2 caracteres" })
      .max(100, { message: "No puede tener más de 100 caracteres" }),
    lettersSpaces,
  ),
  email: z
    .string({ message: "El correo es obligatorio" })
    .email({ message: "Debes ingresar un correo válido" })
    .max(150),
  password: strongPassword(),
  gender: z.enum(["m", "f", "o"], { message: "Debes seleccionar un género" }),
  document_type: z.string({ message: "El tipo de documento es obligatorio" }),
  document_number: documentNumberSchema(documentType.value),
  phone: phoneSchema(),
  education_level: z.string({ message: "El nivel educativo es obligatorio" }),
  career: z.string({ message: "La carrera es obligatoria" }),
  other_career: z.string().max(100).nullable().optional(),
  // El calendario ya bloquea las fechas fuera de rango, pero el input
  // acepta texto: sin esta regla se podría teclear una edad inválida.
  birth_date: z
    .string({ message: "La fecha de nacimiento es obligatoria" })
    .refine(isValidBirthDate, {
      message: `La edad debe estar entre ${AGE_LIMIT.min} y ${AGE_LIMIT.max} años`,
    }),
  address: z
    .string({ message: "La dirección es obligatoria" })
    .min(3, { message: "Debe tener al menos 3 caracteres" })
    .max(255, { message: "No puede tener más de 255 caracteres" }),
}));

/** Manda el rol y la foto junto al resto: `BaseRepository` arma el multipart. */
const onSubmit = (body: Record<string, unknown>) => {
  // El rol llega por una petición aparte: sin él se enviaría `roles: [null]`.
  if (!roleId.value) {
    useToastStore().showToastError({ detail: "Aún se está cargando el rol. Inténtalo de nuevo en un momento." });
    return Promise.resolve(null as never);
  }
  return userService.create({
    ...body,
    roles: [roleId.value],
    ...(photo.value ? { photo_url: photo.value } : {}),
  } as never);
};
</script>

<template>
  <CrudForm
    title="Crear Estudiante"
    :schema="formSchema"
    :initial-values="initialValues"
    redirect="students.list"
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
  </CrudForm>
</template>
