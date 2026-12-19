<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { z } from "zod";
import { InputTextCore, TextAreaCore } from "@/shared/components";
import PermissionPicker from "../components/permission-picker.vue";
import CrudForm from "@/modules/admin/components/Section/crud-form.vue";

import { withRefinements } from "@/shared/utils/zod/withRefinements";
import { lettersSpaces } from "@/shared/utils/zod/shortcuts";
import roleService from "../services/role.service";
import permissionService from "../../permissions/services/permission.service";
import { ref } from "vue";
import type { RoleBodyDTO } from "../dto/role.dto";

import { useRoute } from "vue-router";

const route = useRoute();

const initialValues = ref<Required<RoleBodyDTO>>({
  name: null,
  description: null,
  permissions: [],
});

const identifier = ref<string>(String(route.params.id));

const formSchema = z.object({
  name: withRefinements(
    z
      .string({
        message: "El campo nombre es obligatorio",
      })
      .min(4, { message: "Debe tener al menos 4 caracteres" })
      .max(200, { message: "No puede tener más de 200 caracteres" })
      .regex(/^[A-Z](?:[A-Z_]*[A-Z])?$/, {
        message:
          "Solo letras mayúsculas y guion bajo, sin empezar ni terminar en _",
      }),
  ),
  description: withRefinements(
    z
      .string({
        message: "El campo descripción es obligatorio",
      })
      .min(6, { message: "Debe tener al menos 6 caracteres" })
      .max(200, { message: "No puede tener más de 200 caracteres" }),
    lettersSpaces,
  ),
  permissions: z
    .array(
      z.number({
        invalid_type_error: "Cada permiso debe ser un número",
      }),
    )
    .min(1, { message: "Debe seleccionar al menos un permiso" })
    .optional(),
});

const { loadingData, loadFailed, load } = useEditLoad(
  () => roleService.edit(identifier.value),
  (resp) => {
    initialValues.value = {
      name: resp.name,
      description: resp.description,
      permissions: resp.permissionIds ?? [],
    };
  },
);
</script>
<template>
  <CrudForm
    title="Actualizar Rol"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="roles.list"
    :service="(body) => roleService.update(identifier, body)"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="2"
    skeleton-textarea
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <InputTextCore
        v-model="fields.name.value"
        label="Nombre"
        :invalid="!!errors.name"
        :message-error="errors.name"
        v-keyfilter="/^[A-Za-z_]+$/"
      />
      <TextAreaCore
        v-model="fields.description.value"
        label="Descripción"
        :invalid="!!errors.description"
        :message-error="errors.description"
        v-keyfilter.lettersSpaces
      />
      <PermissionPicker
        v-model="fields.permissions.value"
        label="Permisos"
        :invalid="!!errors.permissions"
        :message-error="errors.permissions"
        :service="() => permissionService.all()"
      />
    </template>
  </CrudForm>
</template>
