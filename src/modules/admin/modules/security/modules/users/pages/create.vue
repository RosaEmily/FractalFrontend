<script setup lang="ts">
import { onMounted } from "vue";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";

import userService from "../services/user.service";
import UserFormFields from "../components/form/user-form-fields.vue";
import { useUserFormState } from "../composables/useUserFormState";
import { useUserFormSchema } from "../composables/useUserFormSchema";

const {
  roles,
  loadingRoles,
  rolesFailed,
  loadRoles,
  isTeacher,
  isStudent,
  photo,
  initialValues,
  documentType,
  documentRule,
  onRolesChange,
} = useUserFormState();

// Los chips los pinta el propio formulario, así que la carga ya no la dispara
// el `auto-load` del multiselect que había antes.
onMounted(loadRoles);

/**
 * Adjunta la foto al body. Se hace acá y no en el template para que quede
 * explícito que `photo` es un ref y que el archivo solo viaja si se eligió uno.
 */
const onSubmit = (body: Record<string, unknown>) =>
  userService.create({
    ...body,
    ...(photo.value ? { photo_url: photo.value } : {}),
  } as never);

const formSchema = useUserFormSchema({ isTeacher, isStudent, documentType });
</script>

<template>
  <CrudForm
    title="Crear Usuario"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="users.list"
    :service="onSubmit"
  >
    <template #default="{ fields, errors }">
      <UserFormFields
        :fields="fields"
        :errors="errors"
        :roles="roles"
        :roles-loading="loadingRoles"
        :roles-failed="rolesFailed"
        :is-teacher="isTeacher"
        :is-student="isStudent"
        :document-rule="documentRule"
        photo-hint="JPG o PNG, hasta 500 KB. Opcional."
        @select-photo="photo = $event"
        @clear-photo="photo = null"
        @roles-change="onRolesChange"
        @roles-retry="loadRoles"
        @document-type-change="documentType = $event"
      />
    </template>
  </CrudForm>
</template>
