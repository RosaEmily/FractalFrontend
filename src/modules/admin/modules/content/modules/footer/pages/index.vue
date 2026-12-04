<script setup lang="ts">
/**
 * Pie de página del sitio público.
 *
 * Registro único (`GET`/`PUT landing/footer`). Los textos de marca y de la
 * página de Contacto van en el formulario; las columnas de enlaces, que son una
 * lista anidada, en su propio editor (`CrudForm` no valida shapes anidados, así
 * que esa validación vive acá y se dispara al guardar).
 */
import { onMounted, ref } from "vue";
import { Tabs, TabList, Tab, TabPanels, TabPanel } from "primevue";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import { InputTextCore, TextAreaCore } from "@/shared/components";
import FieldPreview from "../../../components/field-preview.vue";
import FooterColumnsField from "../components/footer-columns-field.vue";
import FooterSection from "../components/footer-section.vue";
import FooterPreview from "../../../components/footer-preview.vue";
import ContactIntroPreview from "../../../components/contact-intro-preview.vue";
import ContactFormNotePreview from "../components/contact-form-note-preview.vue";
import { useLoadingStore } from "@/shared/stores/useLoadingStore";
import { useToastStore } from "@/shared/stores/useToastStore";
import footerService from "../services/footer.service";
import pageService from "../../pages/services/page.service";
import type { FooterBodyDTO, FooterColumnDTO } from "../dto/footer.dto";
import { emptyForm, formSchema, validateColumns } from "../utils/footer-form";

const toast = useToastStore();

const TABS = [
  {
    id: "marca",
    label: "Marca",
    fields: [
      "brand_text",
      "legal_name",
      "location_text",
      "ruc",
      "legal_address",
    ],
  },
  { id: "enlaces", label: "Enlaces", fields: [] },
  {
    id: "contacto-textos",
    label: "Contacto",
    fields: [
      "cp_eyebrow",
      "cp_title",
      "cp_title_accent",
      "cp_description",
      "cp_email_note",
      "cp_phone_note",
      "cp_address_note",
      "cp_whatsapp_note",
    ],
  },
  { id: "contacto-formulario", label: "Formulario", fields: ["cp_form_note"] },
];
const activeTab = ref("marca");

/** Una pestaña oculta con un error de validación debe avisarlo. */
const tabHasError = (
  tab: (typeof TABS)[number],
  errors: Record<string, string | undefined>,
) =>
  tab.id === "enlaces"
    ? Object.keys(columnErrors.value).length > 0
    : tab.fields.some((f) => !!errors[f]);

const initialValues = ref<FooterBodyDTO>(emptyForm());
const columns = ref<FooterColumnDTO[]>([]);
const pageOptions = ref<{ slug: string; title: string }[]>([]);
const columnErrors = ref<Record<string, string>>({});

const save = async (form: FooterBodyDTO) => {
  columnErrors.value = validateColumns(columns.value);
  if (Object.keys(columnErrors.value).length) {
    toast.showToastError({
      detail: "Revisa las columnas de enlaces: hay datos incompletos.",
    });
    // safeRequest lo toma como fallo y CrudForm no redirige.
    throw new Error("Columnas incompletas");
  }
  return footerService.update(form, columns.value);
};

onMounted(async () => {
  const loading = useLoadingStore();
  loading.start();
  const [footer, pages] = await Promise.all([
    footerService.show(),
    pageService.all(),
  ]);
  loading.finish();

  initialValues.value = footer.form;
  columns.value = footer.columns;
  pageOptions.value = (pages ?? []).map((p) => ({
    slug: p.slug,
    title: p.title,
  }));
});
</script>

<template>
  <CrudForm
    title="Pie de página"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="footer"
    :service="(body) => save(body as FooterBodyDTO)"
    submit-label="Guardar"
  >
    <template #default="{ fields, errors }">
      <Tabs v-model:value="activeTab" scrollable>
        <TabList>
          <Tab v-for="tab in TABS" :key="tab.id" :value="tab.id">
            <span class="inline-flex items-center gap-2">
              {{ tab.label }}
              <span
                v-if="tabHasError(tab, errors)"
                class="size-2 rounded-full bg-red-500"
                title="Hay campos por revisar"
              />
            </span>
          </Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="marca">
            <FooterSection
              id="marca"
              :step="1"
              title="Marca y datos legales"
              description="Lo que aparece junto al logo y en la franja de derechos al pie, y los datos legales del Libro de reclamaciones."
            >
              <TextAreaCore
                v-model="fields.brand_text.value"
                label="Descripción de la marca"
                :rows="3"
                placeholder="Centro Autodesk Authorized Training Center en Perú..."
                :invalid="!!errors.brand_text"
                :message-error="errors.brand_text"
              />
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputTextCore
                  v-model="fields.legal_name.value"
                  label="Razón social"
                  placeholder="FRACTAL STUDIO S.A.C."
                  :invalid="!!errors.legal_name"
                  :message-error="errors.legal_name"
                />
                <InputTextCore
                  v-model="fields.location_text.value"
                  label="Texto de ubicación"
                  placeholder="HECHO EN LIMA · PERÚ"
                  :invalid="!!errors.location_text"
                  :message-error="errors.location_text"
                />
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-4">
                <InputTextCore
                  v-model="fields.ruc.value"
                  label="RUC"
                  hint-label="Libro de reclamaciones"
                  placeholder="20123456789"
                  :max-length="11"
                  inputmode="numeric"
                  :invalid="!!errors.ruc"
                  :message-error="errors.ruc"
                />
                <InputTextCore
                  v-model="fields.legal_address.value"
                  label="Domicilio legal"
                  hint-label="Libro de reclamaciones"
                  placeholder="Av. Ejemplo 123, Lima, Perú"
                  :invalid="!!errors.legal_address"
                  :message-error="errors.legal_address"
                />
              </div>
              <FieldPreview v-if="activeTab === 'marca'" hint="así se ve al pie de la web">
                <FooterPreview
                  :brand-text="fields.brand_text.value"
                  :legal-name="fields.legal_name.value"
                  :location-text="fields.location_text.value"
                />
              </FieldPreview>
            </FooterSection>
          </TabPanel>

          <TabPanel value="enlaces">
            <FooterSection
              id="enlaces"
              :step="2"
              title="Columnas de enlaces"
              description="Los enlaces a páginas informativas, preguntas frecuentes o sitios externos."
            >
              <FooterColumnsField
                v-model="columns"
                :page-options="pageOptions"
                :errors="columnErrors"
              />
              <FieldPreview v-if="activeTab === 'enlaces'" hint="así se ve al pie de la web">
                <FooterPreview
                  :brand-text="fields.brand_text.value"
                  :legal-name="fields.legal_name.value"
                  :location-text="fields.location_text.value"
                  :columns="columns"
                />
              </FieldPreview>
            </FooterSection>
          </TabPanel>

          <TabPanel value="contacto-textos">
            <FooterSection
              id="contacto-textos"
              :step="3"
              title="Contacto"
              description="Encabezado y notas de la página de Contacto. El correo, el teléfono y la dirección salen de Sitio web → Contactos."
            >
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputTextCore
                  v-model="fields.cp_eyebrow.value"
                  label="Texto superior"
                  placeholder="CONTACTO · LIMA · PERÚ"
                  :invalid="!!errors.cp_eyebrow"
                  :message-error="errors.cp_eyebrow"
                />
                <div class="hidden sm:block" />
                <InputTextCore
                  v-model="fields.cp_title.value"
                  label="Título"
                  placeholder="Conversa con un"
                  :invalid="!!errors.cp_title"
                  :message-error="errors.cp_title"
                />
                <InputTextCore
                  v-model="fields.cp_title_accent.value"
                  label="Título resaltado (naranja)"
                  placeholder="asesor académico"
                  :invalid="!!errors.cp_title_accent"
                  :message-error="errors.cp_title_accent"
                />
              </div>
              <TextAreaCore
                v-model="fields.cp_description.value"
                label="Descripción"
                :rows="3"
                :invalid="!!errors.cp_description"
                :message-error="errors.cp_description"
              />
              <h3 class="text-adm-md font-semibold text-secondary-900 pt-2">Notas de las tarjetas de contacto</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputTextCore
                  v-model="fields.cp_email_note.value"
                  label="Nota bajo el correo"
                  placeholder="Respondemos en menos de 24h"
                  :invalid="!!errors.cp_email_note"
                  :message-error="errors.cp_email_note"
                />
                <InputTextCore
                  v-model="fields.cp_phone_note.value"
                  label="Nota bajo el teléfono"
                  placeholder="Lun a Vie · 9am – 7pm"
                  :invalid="!!errors.cp_phone_note"
                  :message-error="errors.cp_phone_note"
                />
                <InputTextCore
                  v-model="fields.cp_address_note.value"
                  label="Nota bajo la dirección"
                  placeholder="Ver en el mapa"
                  :invalid="!!errors.cp_address_note"
                  :message-error="errors.cp_address_note"
                />
                <InputTextCore
                  v-model="fields.cp_whatsapp_note.value"
                  label="Nota bajo el WhatsApp"
                  placeholder="Atención 24/7"
                  :invalid="!!errors.cp_whatsapp_note"
                  :message-error="errors.cp_whatsapp_note"
                />
              </div>
              <FieldPreview v-if="activeTab === 'contacto-textos'" hint="así se ve en la página de Contacto">
                <ContactIntroPreview
                  :eyebrow="fields.cp_eyebrow.value"
                  :title="fields.cp_title.value"
                  :title-accent="fields.cp_title_accent.value"
                  :description="fields.cp_description.value"
                  :email-note="fields.cp_email_note.value"
                  :phone-note="fields.cp_phone_note.value"
                  :address-note="fields.cp_address_note.value"
                  :whatsapp-note="fields.cp_whatsapp_note.value"
                />
              </FieldPreview>
            </FooterSection>
          </TabPanel>

          <TabPanel value="contacto-formulario">
            <FooterSection
              id="contacto-formulario"
              :step="4"
              title="Contacto · formulario"
              description="Texto al pie del formulario de mensajes."
            >
              <InputTextCore
                v-model="fields.cp_form_note.value"
                label="Nota al pie del formulario"
                placeholder="Te responderemos en menos de 24 horas hábiles."
                :invalid="!!errors.cp_form_note"
                :message-error="errors.cp_form_note"
              />
              <FieldPreview v-if="activeTab === 'contacto-formulario'" hint="así se ve bajo el botón de enviar">
                <ContactFormNotePreview :note="fields.cp_form_note.value" />
              </FieldPreview>
            </FooterSection>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </template>
  </CrudForm>
</template>
