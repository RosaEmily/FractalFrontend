<script setup lang="ts">
/**
 * Vista previa de un contacto en edición: el mismo dato aparece en el pie de
 * la web y en las tarjetas de Contacto. Se muestra una a la vez (con selector)
 * para no montar dos bloques completos de la landing en el formulario.
 */
import { ref } from "vue";
import { TabsCore } from "@/shared/components/core";
import FieldPreview from "./field-preview.vue";
import FooterPreview from "./footer-preview.vue";
import ContactIntroPreview from "./contact-intro-preview.vue";

defineProps<{ contact: { type: string | null; value: string | null } }>();

const VIEWS = [
  { value: "footer", label: "Pie de página", hint: "así se ve al pie de la web" },
  { value: "contact", label: "Página de Contacto", hint: "así se ve en las tarjetas de contacto" },
] as const;
const view = ref<(typeof VIEWS)[number]["value"]>("footer");
</script>

<template>
  <div class="space-y-2">
    <TabsCore v-model="view" :items="VIEWS" variant="segmented" />
    <FieldPreview v-if="view === 'footer'" label="Vista previa" :hint="VIEWS[0].hint">
      <FooterPreview :contact="contact" />
    </FieldPreview>
    <FieldPreview v-else label="Vista previa" :hint="VIEWS[1].hint">
      <ContactIntroPreview :contact="contact" />
    </FieldPreview>
  </div>
</template>
