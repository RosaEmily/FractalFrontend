<script setup lang="ts">
import { useToastStore } from "@/shared/stores/useToastStore";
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
  isValidBirthDate,
} from "@/modules/admin/constants/age-limits";
import { withRefinements } from "@/shared/utils/zod/withRefinements";
import { lettersSpaces } from "@/shared/utils/zod/shortcuts";
import StudentFormFields from "../components/student-form-fields.vue";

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
    // Rechazar (no resolver null): CrudForm lo tomaría como éxito y redirigiría sin crear nada.
    return Promise.reject(new Error("Rol no cargado"));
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
      <StudentFormFields
        :fields="fields as never"
        :errors="errors"
        :document-rule="documentRule"
        @select-photo="photo = $event"
        @clear-photo="photo = null"
        @document-type-change="documentType = $event"
      />
    </template>
  </CrudForm>
</template>
