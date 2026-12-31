<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { z } from "zod";
import { ref } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import { InputTextCore, SelectCore, DatePicketCore } from "@/shared/components";
import CertificateLivePreview from "../components/certificate-live-preview.vue";
import certificateService from "../services/certificate.service";
import { issuedDateSchema } from "../constants/issued-date";
import templateService from "../../templates/services/template.service";
import type { CertificateBodyDTO } from "../dto/certificate.dto";

/** Lo único editable: la API descarta alumno, curso y código. */
type CertificateUpdateValues = Omit<CertificateBodyDTO, "enrollment_course_id">;

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<CertificateUpdateValues>({
  certificate_template_id: null,
  issued_date: null,
});

const formSchema = z.object({
  certificate_template_id: z.number({ message: "Selecciona la plantilla" }),
  // Vacía borraría la fecha guardada: al emitir significa "hoy", acá no.
  issued_date: issuedDateSchema.refine((value) => !!value, "Ingresa la fecha de emisión."),
});

/*
 * Alumno, curso y código son de solo lectura. Un diploma de línea no tiene
 * `enrollment_course_id`, así que el formulario no lo exige ni lo envía.
 */
const studentLabel = ref<string>("—");
const subjectLabel = ref<string>("—");
const code = ref<string>("—");

const { loadingData, loadFailed, load } = useEditLoad(
  () => certificateService.edit(identifier.value),
  (resp) => {
    studentLabel.value =
      [resp.studentName, resp.studentDocument].filter(Boolean).join(" · ") || "—";
    subjectLabel.value = resp.subjectName ?? "—";
    code.value = resp.code || "—";

    initialValues.value = {
      certificate_template_id: resp.certificateTemplateId,
      issued_date: resp.issuedDate,
    };
  },
);
</script>

<template>
  <CrudForm
    title="Actualizar certificado"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="certificates.list"
    :service="(body) => certificateService.update(identifier, body as never)"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="4"
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <!-- Datos a la izquierda, el certificado a la derecha; en pantallas chicas va debajo. -->
      <div class="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div class="flex min-w-0 flex-col gap-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputTextCore :model-value="studentLabel" label="Alumno" disabled />
            <InputTextCore
              :model-value="subjectLabel"
              :label="'Curso o línea de carrera'"
              disabled
            />
          </div>

          <InputTextCore
            :model-value="code"
            label="Código"
            disabled
            hint-label="Identifica públicamente al certificado: no se puede cambiar."
          />

          <SelectCore
            v-model="fields.certificate_template_id.value"
            label="Plantilla"
            required
            option-label="name"
            option-value="id"
            placeholder="Selecciona una plantilla"
            :service="() => templateService.all()"
            auto-load
            :invalid="!!errors.certificate_template_id"
            :message-error="errors.certificate_template_id"
          />

          <DatePicketCore
            v-model="fields.issued_date.value"
            label="Fecha de emisión"
          required
            dayjs-format-value="YYYY-MM-DD"
            :max-date="new Date()"
            :invalid="!!errors.issued_date"
            :message-error="errors.issued_date"
          />
        </div>

        <CertificateLivePreview
          :certificate-id="identifier"
          :template-id="fields.certificate_template_id.value"
          :issued-date="fields.issued_date.value"
        />
      </div>
    </template>
  </CrudForm>
</template>
