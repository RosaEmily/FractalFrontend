<script setup lang="ts">
/* eslint-disable vue/no-mutating-props -- `fields` son los Ref de vee-validate del slot de CrudForm: se escribe en `.value`, no se reasigna la prop. */
import type { Ref } from "vue";
import {
  InputPhoneCore,
  InputTextCore,
  SelectCore,
} from "@/shared/components";
import { DOCUMENT_TYPE_OPTIONS } from "@/modules/admin/constants/options";
import type { DocumentRule } from "@/modules/admin/constants/documents";
import FieldGroup from "@/modules/admin/components/ui/field-group.vue";
import { useDuplicateCheck } from "@/modules/admin/modules/people/shared/form/useDuplicateCheck";
import {
  findStudentByDocument,
  findTeacherByDocument,
} from "@/modules/admin/modules/people/shared/form/duplicate-finders";

import type { UserBodyDTO } from "../../dto/user.dto";

/** Documento y teléfono, comunes a las fichas de docente y alumno. */
const props = defineProps<{
  fields: { [K in keyof UserBodyDTO]: Ref<UserBodyDTO[K]> };
  errors: Partial<Record<string, string | undefined>>;
  isTeacher: boolean;
  isStudent: boolean;
  documentRule: DocumentRule;
  /** Al editar, el documento no llega en el usuario y no se puede comparar con el original. */
  skipDocumentCheck?: boolean;
}>();

const emit = defineEmits<{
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
  <FieldGroup :cols="3">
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
</template>
