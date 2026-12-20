<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { ref } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";

import userService from "../services/user.service";
import UserResetFactors from "../components/user-reset-factors.vue";
import UserFormFields from "../components/form/user-form-fields.vue";
import { useUserFormState } from "../composables/useUserFormState";
import { useUserFormSchema } from "../composables/useUserFormSchema";

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const {
  roles,
  loadingRoles,
  rolesFailed,
  selectedRoles,
  loadRoles,
  isTeacher,
  isStudent,
  photo,
  initialValues,
  documentType,
  documentRule,
  onRolesChange,
} = useUserFormState();

/*
 * `currentPhoto` guarda la foto que ya está en S3 para mostrarla como vista
 * previa; si no se elige otra, no se envía nada y el servidor la conserva.
 */
const currentPhoto = ref<string | null>(null);
/** Correo guardado: no se avisa como duplicado de sí mismo. */
const originalEmail = ref<string | null>(null);

const onSubmit = (body: Record<string, unknown>) =>
  userService.update(identifier.value, {
    // El correo no se cambia: la API lo ignora, así que ni se envía.
    ...Object.fromEntries(Object.entries(body).filter(([key]) => key !== "email")),
    ...(photo.value ? { photo_url: photo.value } : {}),
  } as never);

const { loadingData, loadFailed, load } = useEditLoad(
  async () => {
    // Si la lista de roles falla, el formulario igual abre (los ids vienen en `resp.roleIds`).
    const [resp] = await Promise.all([
      userService.edit(identifier.value),
      loadRoles().catch(() => []),
    ]);
    return resp;
  },
  (resp) => {

    /*
     * Los ids vienen resueltos por la API (`role_ids`); el cruce por nombre
     * queda como respaldo para no depender de que el Resource los exponga.
     */
    const roleIds = resp.roleIds?.length
      ? resp.roleIds
      : roles.value
          .filter((role) => resp.roles.includes(role.description))
          .map((role) => role.id);

    selectedRoles.value = roleIds;
    currentPhoto.value = resp.photo_url ?? null;
    originalEmail.value = resp.email;
    initialValues.value = {
      ...initialValues.value,
      first_name: resp.first_name,
      last_name: resp.last_name,
      email: resp.email,
      // Vacía a propósito: la contraseña no se recupera, solo se reemplaza.
      password: null,
      // El select necesita la clave cruda, no el `gender_name` formateado: sin
      // esto el campo salía vacío y pedía elegir el género otra vez.
      gender: resp.gender,
      // `?? 1` por si el usuario es anterior a que la API expusiera el campo.
      max_sessions: resp.max_sessions ?? 1,
      roles: roleIds,
    };
  },
);

const formSchema = useUserFormSchema({
  isTeacher,
  isStudent,
  documentType,
  passwordOptional: true,
});
</script>

<template>
  <div class="flex flex-col gap-4">
  <CrudForm
    title="Actualizar Usuario"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="users.list"
    :service="onSubmit"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="7"
    skeleton-textarea
    submit-label="Actualizar"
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
        :current-photo="currentPhoto"
        :original-email="originalEmail"
        skip-document-check
        email-readonly
        password-placeholder="Déjala vacía para no cambiarla"
        password-notice="Opcional. Si la cambias, se cierran todas las sesiones de este usuario y tendrá que entrar con la nueva."
        photo-hint="JPG o PNG, hasta 500 KB. Si no eliges una, se conserva la actual."
        @select-photo="photo = $event"
        @clear-photo="photo = null"
        @roles-change="onRolesChange"
        @roles-retry="loadRoles"
        @document-type-change="documentType = $event"
      />
    </template>
  </CrudForm>
  <UserResetFactors v-if="!loadingData && !loadFailed" :user-id="identifier" />
  </div>
</template>
