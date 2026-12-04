<script setup lang="ts">
/**
 * Vista previa de un contacto en edición: el mismo dato aparece en el pie de
 * la web y en las tarjetas de Contacto. Se muestra una a la vez (con selector)
 * para no montar dos bloques completos de la landing en el formulario.
 */
import { ref } from "vue";
import FieldPreview from "./field-preview.vue";
import FooterPreview from "./footer-preview.vue";
import ContactIntroPreview from "./contact-intro-preview.vue";

defineProps<{ contact: { type: string | null; value: string | null } }>();

const VIEWS = [
  { id: "footer", label: "Pie de página", hint: "así se ve al pie de la web" },
  { id: "contact", label: "Página de Contacto", hint: "así se ve en las tarjetas de contacto" },
] as const;
const view = ref<(typeof VIEWS)[number]["id"]>("footer");
</script>

<template>
  <div class="space-y-2">
    <div class="inline-flex gap-1 p-1 rounded-adm-md bg-admin-bg border border-line" role="tablist">
      <button
        v-for="v in VIEWS"
        :key="v.id"
        type="button"
        role="tab"
        :aria-selected="view === v.id"
        class="px-3 py-1 rounded-adm-sm text-adm-sm transition-colors cursor-pointer"
        :class="view === v.id ? 'bg-white text-primary-500 font-semibold shadow-sm' : 'text-secondary-500 hover:text-secondary-900'"
        @click="view = v.id"
      >{{ v.label }}</button>
    </div>
    <FieldPreview v-if="view === 'footer'" label="Vista previa" :hint="VIEWS[0].hint">
      <FooterPreview :contact="contact" />
    </FieldPreview>
    <FieldPreview v-else label="Vista previa" :hint="VIEWS[1].hint">
      <ContactIntroPreview :contact="contact" />
    </FieldPreview>
  </div>
</template>
