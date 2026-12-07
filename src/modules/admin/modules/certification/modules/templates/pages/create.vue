<script setup lang="ts">
import { z } from "zod";
import { ref } from "vue";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import TemplateFormFields from "../components/template-form-fields.vue";
import { DEFAULT_CERTIFICATE_DESIGN } from "../constants/designs";
import templateService from "../services/template.service";
import type { CertificateTemplateBodyDTO } from "../dto/template.dto";

const initialValues = ref<CertificateTemplateBodyDTO>({
  name: null,
  font_family: null,
  design: DEFAULT_CERTIFICATE_DESIGN,
  kicker: null,
  signer_name: null,
  signer_role: null,
  city: null,
  accent: null,
  is_default: false,
});

const backgroundImage = ref<File | null>(null);
const signatureImage = ref<File | null>(null);
const currentBackground = ref<string | null>(null);
const currentSignature = ref<string | null>(null);

const text = (max: number, label: string) =>
  z
    .string()
    .max(max, { message: `${label} no puede tener más de ${max} caracteres` })
    .nullable()
    .optional();

const formSchema = z.object({
  name: z
    .string({ message: "El nombre es obligatorio" })
    .min(3, { message: "Debe tener al menos 3 caracteres" })
    .max(255, { message: "No puede tener más de 255 caracteres" }),
  font_family: z
    .string({ message: "La tipografía es obligatoria" })
    .max(255, { message: "No puede tener más de 255 caracteres" }),
  design: z.string().nullable().optional(),
  is_default: z.boolean().nullable().optional(),
  kicker: text(80, "El texto superior"),
  signer_name: text(80, "El nombre del firmante"),
  signer_role: text(80, "El cargo"),
  city: text(60, "La ciudad"),
  accent: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, { message: "Color inválido" })
    .nullable()
    .optional(),
});
</script>

<template>
  <CrudForm
    title="Crear plantilla"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="certificateTemplates.list"
    :service="
      (body) =>
        templateService.create({
          ...body,
          background_image: backgroundImage,
          signature_image: signatureImage,
        })
    "
  >
    <template #default="{ fields, errors }">
      <TemplateFormFields
        :fields="fields"
        :errors="errors"
        :current-background="currentBackground"
        :current-signature="currentSignature"
        background-hint="JPG, PNG o WEBP."
        signature-hint="PNG con fondo transparente."
        @background="(file) => (backgroundImage = file)"
        @signature="(file) => (signatureImage = file)"
      />
    </template>
  </CrudForm>
</template>
