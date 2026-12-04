<script setup lang="ts">
/**
 * Campos de la zona elegida en el lienzo. Los valores viven en el formulario
 * de la página (`fields`), así que cambiar de zona no pierde lo escrito.
 */
import { computed, type Ref } from "vue";
import { RouterLink } from "vue-router";
import { InputTextCore, TextAreaCore } from "@/shared/components";
import FooterColumnsField from "./footer-columns-field.vue";
import type { FooterColumnDTO } from "../dto/footer.dto";

type Field = Ref<string | null>;

const props = defineProps<{
  zone: string;
  fields: Record<string, Field>;
  errors: Record<string, string | undefined>;
  pageOptions: { slug: string; title: string }[];
  columnErrors: Record<string, string>;
}>();
const columns = defineModel<FooterColumnDTO[]>("columns", { required: true });

interface NoteMeta {
  key: string;
  label: string;
  placeholder: string;
  max: number;
  help: string;
  examples: string[];
}

const NOTES: Record<string, NoteMeta> = {
  "note-mail": {
    key: "cp_email_note",
    label: "Nota bajo el correo",
    placeholder: "Respondemos en menos de 24h",
    max: 80,
    help: "Aparece debajo del correo en la tarjeta de contacto.",
    examples: ["Respondemos en menos de 24h", "Escríbenos cuando quieras"],
  },
  "note-phone": {
    key: "cp_phone_note",
    label: "Nota bajo el teléfono",
    placeholder: "Lun a Vie · 9am – 7pm",
    max: 80,
    help: "Aparece debajo del teléfono. Ideal para el horario de atención.",
    examples: ["Lun a Vie · 9am – 7pm", "Lun a Sáb · 9am – 6pm"],
  },
  "note-pin": {
    key: "cp_address_note",
    label: "Nota bajo la dirección",
    placeholder: "Ver en el mapa",
    max: 80,
    help: "Aparece debajo de la dirección.",
    examples: ["Ver en el mapa", "Atención con cita previa"],
  },
  "note-whatsapp": {
    key: "cp_whatsapp_note",
    label: "Nota bajo el WhatsApp",
    placeholder: "Atención 24/7",
    max: 80,
    help: "Aparece debajo del WhatsApp en la tarjeta de contacto.",
    examples: ["Atención 24/7", "Respuesta en minutos"],
  },
  note: {
    key: "cp_form_note",
    label: "Nota al pie del formulario",
    placeholder: "Te responderemos en menos de 24 horas hábiles.",
    max: 120,
    help: "Se muestra bajo el botón de enviar del formulario público.",
    examples: ["Te responderemos en menos de 24 horas hábiles."],
  },
};

const noteMeta = computed(() => NOTES[props.zone] ?? NOTES.note!);
const noteKey = computed(() => noteMeta.value.key);
const noteField = computed(() => f[noteKey.value]!);
/** Contador "23/80" junto al label. */
const count = (value: string | null | undefined, max: number) =>
  `${(value ?? "").length}/${max}`;

/** Los refs del formulario: se editan por `v-model`, no son estado propio del panel. */
type KnownKey =
  | "brand_text"
  | "legal_name"
  | "location_text"
  | "ruc"
  | "legal_address"
  | "cp_eyebrow"
  | "cp_title"
  | "cp_title_accent"
  | "cp_description";
const f = props.fields as Record<KnownKey, Field> & Record<string, Field>;
const columnFocus = () =>
  props.zone.startsWith("col-") ? Number(props.zone.slice(4)) : null;
/** El RUC solo admite dígitos: se limpia al teclear o pegar. */
function onRucInput(event: Event) {
  const el = event.target as HTMLInputElement;
  const digits = el.value.replace(/\D/g, "").slice(0, 11);
  if (el.value !== digits) el.value = digits;
  f.ruc.value = digits;
}
const err = (key: string) => props.errors[key];
</script>

<template>
  <div class="space-y-4">
    <template v-if="zone === 'brand'">
      <TextAreaCore
        v-model="f.brand_text.value"
        label="Descripción de la marca"
        :rows="4"
        :hint-label="count(f.brand_text.value, 500)"
        placeholder="Centro Autodesk Authorized Training Center en Perú..."
        :invalid="!!err('brand_text')"
        :message-error="err('brand_text')"
      />
    </template>

    <template v-else-if="zone === 'legal'">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputTextCore
          v-model="f.legal_name.value"
          label="Razón social"
          placeholder="FRACTAL STUDIO S.A.C."
          :invalid="!!err('legal_name')"
          :message-error="err('legal_name')"
        />
        <InputTextCore
          v-model="f.location_text.value"
          label="Texto de ubicación"
          placeholder="HECHO EN LIMA · PERÚ"
          :invalid="!!err('location_text')"
          :message-error="err('location_text')"
        />
      </div>
      <p class="text-adm-sm text-secondary-400 pt-1">
        Datos del Libro de reclamaciones (no se ven en el pie).
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-4">
        <InputTextCore
          v-model="f.ruc.value"
          label="RUC"
          placeholder="20123456789"
          :maxlength="11"
          inputmode="numeric"
          hint-label="11 dígitos"
          @input="onRucInput"
          :invalid="!!err('ruc')"
          :message-error="err('ruc')"
        />
        <InputTextCore
          v-model="f.legal_address.value"
          label="Domicilio legal"
          :maxlength="255"
          hint-label="Calle o avenida, número y distrito"
          placeholder="Av. Ejemplo 123, Lima, Perú"
          :invalid="!!err('legal_address')"
          :message-error="err('legal_address')"
        />
      </div>
    </template>

    <FooterColumnsField
      v-else-if="zone === 'columns' || zone.startsWith('col-')"
      v-model="columns"
      :page-options="pageOptions"
      :errors="columnErrors"
      :focus="columnFocus()"
    />

    <template v-else-if="zone === 'contact' || zone === 'social'">
      <p class="text-adm-base text-secondary-500">
        {{
          zone === "contact"
            ? "La columna de Contacto se arma con los canales de Sitio web → Contactos."
            : "Los íconos de redes salen de Sitio web → Redes sociales."
        }}
      </p>
      <RouterLink
        :to="{
          name: zone === 'contact' ? 'contacts.list' : 'socialNetworks.list',
        }"
        class="inline-block text-adm-base font-semibold text-primary-500 hover:underline"
        >{{
          zone === "contact" ? "Ir a Contactos →" : "Ir a Redes sociales →"
        }}</RouterLink
      >
    </template>

    <template v-else-if="zone === 'intro'">
      <!-- Así queda el encabezado: el título resaltado va en naranja. -->
      <div class="rounded-adm-md bg-secondary-50 border border-line px-4 py-3">
        <p
          class="text-adm-xs font-semibold uppercase tracking-wide text-secondary-400"
        >
          {{ f.cp_eyebrow.value || "CONTACTO · LIMA · PERÚ" }}
        </p>
        <p
          class="mt-1 text-adm-xl font-semibold text-secondary-900 leading-tight"
        >
          {{ f.cp_title.value || "Conversa con un" }}
          <span class="text-primary-500">{{
            f.cp_title_accent.value || "asesor académico"
          }}</span>
        </p>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-[1fr_1fr_1fr] gap-4">
        <InputTextCore
          v-model="f.cp_eyebrow.value"
          label="Texto superior"
          placeholder="CONTACTO · LIMA · PERÚ"
          :maxlength="80"
          :hint-label="count(f.cp_eyebrow.value, 80)"
          :invalid="!!err('cp_eyebrow')"
          :message-error="err('cp_eyebrow')"
        />
        <InputTextCore
          v-model="f.cp_title.value"
          label="Título"
          placeholder="Conversa con un"
          :maxlength="80"
          :hint-label="count(f.cp_title.value, 80)"
          :invalid="!!err('cp_title')"
          :message-error="err('cp_title')"
        />
        <InputTextCore
          v-model="f.cp_title_accent.value"
          label="Título resaltado"
          placeholder="asesor académico"
          :maxlength="80"
          :hint-label="count(f.cp_title_accent.value, 80)"
          :invalid="!!err('cp_title_accent')"
          :message-error="err('cp_title_accent')"
        />
      </div>
      <TextAreaCore
        v-model="f.cp_description.value"
        label="Descripción"
        :rows="3"
        :hint-label="count(f.cp_description.value, 300)"
        placeholder="Cuéntanos sobre tu rol, experiencia y meta profesional..."
        :invalid="!!err('cp_description')"
        :message-error="err('cp_description')"
      />
    </template>

    <template v-else-if="NOTES[zone] || zone === 'note'">
      <InputTextCore
        v-model="noteField.value"
        :label="noteMeta.label"
        :placeholder="noteMeta.placeholder"
        :maxlength="noteMeta.max"
        :hint-label="count(noteField.value, noteMeta.max)"
        :invalid="!!err(noteKey)"
        :message-error="err(noteKey)"
      />
      <p class="text-adm-sm text-secondary-500">{{ noteMeta.help }}</p>
      <div
        v-if="noteMeta.examples.length"
        class="flex flex-wrap items-center gap-2"
      >
        <span
          class="text-adm-xs font-semibold uppercase tracking-wide text-secondary-400"
          >Ejemplos</span
        >
        <button
          v-for="example in noteMeta.examples"
          :key="example"
          type="button"
          class="px-3 py-1 rounded-full border border-line bg-white text-adm-sm text-secondary-600 hover:border-primary-500 hover:text-primary-500 cursor-pointer transition-colors"
          @click="noteField.value = example"
        >
          {{ example }}
        </button>
      </div>
    </template>
  </div>
</template>
