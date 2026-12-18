<script setup lang="ts">
/**
 * Pie de página del sitio público, editado sobre la vista previa.
 *
 * Registro único (`GET`/`PUT landing/footer`). Se ve la landing tal como se
 * publica; al pulsar una parte (o su botón) se abren sus campos debajo, y lo que
 * se escribe se refleja en el lienzo. Las columnas de enlaces, que son una lista
 * anidada, viven en un `ref` de la página (`CrudForm` no valida shapes anidados,
 * así que esa validación se hace aquí y se dispara al guardar).
 */
import { computed, nextTick, onMounted, ref, watch } from "vue";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import ContactFormNotePreview from "../components/contact-form-note-preview.vue";
import ContactIntroPreview from "../../../components/contact-intro-preview.vue";
import FooterPreview from "../../../components/footer-preview.vue";
import FooterZonePanel from "../components/footer-zone-panel.vue";
import { useLoadingStore } from "@/shared/stores/useLoadingStore";
import { useToastStore } from "@/shared/stores/useToastStore";
import footerService from "../services/footer.service";
import pageService from "../../pages/services/page.service";
import type { FooterBodyDTO, FooterColumnDTO } from "../dto/footer.dto";
import { emptyForm, formSchema, validateColumns } from "../utils/footer-form";

const toast = useToastStore();

type ViewId = "footer" | "contact" | "form";
interface Zone {
  id: string;
  label: string;
  view: ViewId;
  /** Campos del formulario que edita, para marcar errores. */
  fields: string[];
}

const VIEWS: { id: ViewId; label: string }[] = [
  { id: "footer", label: "Pie de página" },
  { id: "contact", label: "Página de Contacto" },
  { id: "form", label: "Formulario de contacto" },
];

const ZONES: Zone[] = [
  { id: "brand", label: "Marca", view: "footer", fields: ["brand_text"] },
  { id: "columns", label: "Columnas de enlaces", view: "footer", fields: [] },
  { id: "contact", label: "Contacto", view: "footer", fields: [] },
  { id: "social", label: "Redes", view: "footer", fields: [] },
  {
    id: "legal",
    label: "Datos legales",
    view: "footer",
    fields: ["legal_name", "location_text", "ruc", "legal_address"],
  },
  {
    id: "intro",
    label: "Encabezado",
    view: "contact",
    fields: ["cp_eyebrow", "cp_title", "cp_title_accent", "cp_description"],
  },
  {
    id: "note-mail",
    label: "Nota del correo",
    view: "contact",
    fields: ["cp_email_note"],
  },
  {
    id: "note-phone",
    label: "Nota del teléfono",
    view: "contact",
    fields: ["cp_phone_note"],
  },
  {
    id: "note-pin",
    label: "Nota de la dirección",
    view: "contact",
    fields: ["cp_address_note"],
  },
  {
    id: "note-whatsapp",
    label: "Nota del WhatsApp",
    view: "contact",
    fields: ["cp_whatsapp_note"],
  },
  {
    id: "note",
    label: "Nota del formulario",
    view: "form",
    fields: ["cp_form_note"],
  },
];

const view = ref<ViewId>("footer");
const zone = ref<string | null>(null);

const zonesOfView = computed(() => ZONES.filter((z) => z.view === view.value));
const zoneLabel = computed(() => {
  if (zone.value?.startsWith("col-")) {
    const column = columns.value[Number(zone.value.slice(4))];
    return `Columna: ${column?.title || "sin título"}`;
  }
  return ZONES.find((z) => z.id === zone.value)?.label ?? "";
});

const initialValues = ref<FooterBodyDTO>(emptyForm());
const columns = ref<FooterColumnDTO[]>([]);
const pageOptions = ref<{ slug: string; title: string }[]>([]);
const columnErrors = ref<Record<string, string>>({});

const select = async (id: string, target?: ViewId) => {
  if (target) view.value = target;
  zone.value = id;
  await nextTick();
  document
    .getElementById("zone-panel")
    ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
};
/** Las zonas de columna (`col-0`…) solo existen en el lienzo del pie. */
const onCanvasZone = (id: string) => select(id);
const changeView = (id: ViewId) => {
  view.value = id;
  zone.value = null;
};

/* Si se quita la columna abierta, el panel no puede seguir apuntando a ella. */
watch(
  () => columns.value.length,
  (count) => {
    if (zone.value?.startsWith("col-") && Number(zone.value.slice(4)) >= count)
      zone.value = "columns";
  },
);

const hasError = (z: Zone, errors: Record<string, string | undefined>) =>
  z.id === "columns"
    ? Object.keys(columnErrors.value).length > 0
    : z.fields.some((f) => !!errors[f]);
const viewHasError = (id: ViewId, errors: Record<string, string | undefined>) =>
  ZONES.some((z) => z.view === id && hasError(z, errors));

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

const loadError = ref(false);

const load = async () => {
  const loading = useLoadingStore();
  loading.start();
  loadError.value = false;
  try {
    // Por separado: si falla la lista de páginas, el formulario igual se carga.
    const [footerResult, pagesResult] = await Promise.allSettled([
      footerService.show(),
      pageService.all(),
    ]);
    if (footerResult.status === "fulfilled") {
      initialValues.value = footerResult.value.form;
      columns.value = footerResult.value.columns;
    } else {
      loadError.value = true;
    }
    if (pagesResult.status === "fulfilled") {
      pageOptions.value = (pagesResult.value ?? []).map((p) => ({
        slug: p.slug,
        title: p.title,
      }));
    } else {
      toast.showToastError({
        detail: "No se pudo cargar la lista de páginas para los enlaces.",
      });
    }
  } finally {
    loading.finish();
  }
};

onMounted(load);
</script>

<template>
  <div
    v-if="loadError"
    role="alert"
    class="flex flex-col items-center gap-3 rounded-adm-md border border-line bg-white p-8 text-center"
  >
    <p class="text-adm-base text-secondary-500">
      No se pudo cargar el pie de página. Guardar ahora borraría su contenido.
    </p>
    <button
      type="button"
      class="px-4 py-1.5 rounded-full border border-line text-adm-sm cursor-pointer hover:border-primary-500"
      @click="load"
    >
      Reintentar
    </button>
  </div>
  <CrudForm
    v-else
    title="Pie de página"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="footer"
    :service="(body) => save(body as FooterBodyDTO)"
    submit-label="Guardar"
  >
    <template #default="{ fields, errors }">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-adm-base text-secondary-500">
          Así se ve en la web.
          <strong class="font-semibold text-secondary-900"
            >Pulsa una parte</strong
          >
          para editarla.
        </p>
        <div
          class="inline-flex p-1 rounded-full bg-secondary-100 border border-line"
          role="tablist"
          aria-label="Pantallas"
        >
          <button
            v-for="v in VIEWS"
            :key="v.id"
            type="button"
            role="tab"
            :aria-selected="view === v.id"
            class="px-4 py-1.5 rounded-full text-adm-sm font-medium cursor-pointer transition-colors inline-flex items-center gap-2"
            :class="
              view === v.id
                ? 'bg-white text-secondary-900 shadow-sm'
                : 'text-secondary-500 hover:text-secondary-900'
            "
            @click="changeView(v.id)"
          >
            {{ v.label }}
            <span
              v-if="viewHasError(v.id, errors)"
              class="size-2 rounded-full bg-red-500"
              title="Hay campos por revisar"
            />
          </button>
        </div>
      </div>

      <!-- Marco tipo navegador: deja claro que lo de adentro es la web publicada. -->
      <div
        class="rounded-adm-md border border-line bg-white shadow-sm overflow-hidden"
      >
        <div
          class="flex items-center gap-3 px-4 py-2.5 border-b border-line bg-secondary-50"
        >
          <span class="flex gap-1.5" aria-hidden="true">
            <span class="size-2.5 rounded-full bg-secondary-300" />
            <span class="size-2.5 rounded-full bg-secondary-300" />
            <span class="size-2.5 rounded-full bg-secondary-300" />
          </span>
          <span
            class="flex-1 max-w-xs truncate rounded-full bg-white border border-line px-3 py-0.5 text-adm-xs text-secondary-500"
          >
            {{
              view === "footer"
                ? "Todas las páginas · pie"
                : view === "contact"
                  ? "/contact"
                  : "/contact · formulario"
            }}
          </span>
          <span class="ml-auto text-adm-xs text-secondary-400 hidden sm:inline"
            >Vista previa en vivo</span
          >
        </div>
        <div class="p-3 bg-secondary-50/60">
          <div v-if="view === 'footer'">
            <FooterPreview
              editable
              :active="zone"
              :brand-text="fields.brand_text.value"
              :legal-name="fields.legal_name.value"
              :location-text="fields.location_text.value"
              :columns="columns"
              @zone="onCanvasZone"
            />
          </div>
          <ContactIntroPreview
            v-else-if="view === 'contact'"
            editable
            :active="zone"
            :eyebrow="fields.cp_eyebrow.value"
            :title="fields.cp_title.value"
            :title-accent="fields.cp_title_accent.value"
            :description="fields.cp_description.value"
            :email-note="fields.cp_email_note.value"
            :phone-note="fields.cp_phone_note.value"
            :address-note="fields.cp_address_note.value"
            :whatsapp-note="fields.cp_whatsapp_note.value"
            @zone="onCanvasZone"
          />
          <ContactFormNotePreview
            v-else
            editable
            :active="zone"
            :note="fields.cp_form_note.value"
            @zone="onCanvasZone"
          />
        </div>
      </div>

      <!-- Atajos a las mismas zonas, para teclado y para las que el lienzo no muestra. -->
      <div
        class="flex flex-wrap items-center gap-2"
        aria-label="Partes editables"
      >
        <span
          class="text-adm-xs font-semibold uppercase tracking-wide text-secondary-400 mr-1"
          >Partes</span
        >
        <button
          v-for="z in zonesOfView"
          :key="z.id"
          type="button"
          class="px-3 py-1 rounded-full border text-adm-sm cursor-pointer transition-colors inline-flex items-center gap-2"
          :class="
            zone === z.id
              ? 'border-primary-500 text-primary-500 bg-primary-500/10'
              : 'border-line bg-white text-secondary-600 hover:border-primary-500'
          "
          @click="select(z.id)"
        >
          {{ z.label }}
          <span
            v-if="hasError(z, errors)"
            class="size-2 rounded-full bg-red-500"
          />
        </button>
      </div>

      <section
        id="zone-panel"
        class="scroll-mt-24 border border-line border-l-4 border-l-primary-500 rounded-adm-md bg-white p-5 space-y-4 shadow-sm"
        aria-live="polite"
      >
        <template v-if="zone">
          <header class="flex items-center justify-between gap-3">
            <div>
              <p
                class="text-adm-xs font-semibold uppercase tracking-wide text-primary-500"
              >
                Editando
              </p>
              <h2 class="text-adm-md font-semibold text-secondary-900">
                {{ zoneLabel }}
              </h2>
            </div>
            <button
              type="button"
              class="text-adm-sm text-secondary-400 hover:text-secondary-900 cursor-pointer"
              @click="zone = null"
            >
              Cerrar
            </button>
          </header>
          <FooterZonePanel
            v-model:columns="columns"
            :zone="zone"
            :fields="fields as never"
            :errors="errors"
            :page-options="pageOptions"
            :column-errors="columnErrors"
          />
        </template>
        <p v-else class="text-adm-base text-secondary-400">
          Elige una parte del lienzo para editar sus textos.
        </p>
      </section>
    </template>
  </CrudForm>
</template>
