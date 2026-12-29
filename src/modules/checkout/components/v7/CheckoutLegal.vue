<script setup lang="ts">
/** Franja legal de la compra, bajo la barra de acciones. */
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useSiteContact } from "@/modules/landing/composables/useSiteContact";

const { footer, whatsappHref } = useSiteContact();
const owner = computed(() => (footer.value?.legalName ?? "Fractal Studio").replace(/\.$/, ""));
/* Solo las páginas legales que el pie publicado enlaza: nada lleva a un 404. */
const published = (match: RegExp) =>
  footer.value?.columns
    .flatMap((column) => column.links)
    .find((link) => link.href.startsWith("/info/") && match.test(`${link.label} ${link.href}`))?.href ?? null;
const terms = computed(() => published(/t[eé]rminos|condiciones/i));
const privacy = computed(() => published(/privacidad|privacy/i));
const help = computed(() => whatsappHref());
const year = new Date().getFullYear();
</script>

<template>
  <footer class="cp-legal">
    <p>© {{ year }} {{ owner }}<template v-if="footer?.locationText"> · {{ footer.locationText }}</template></p>
    <nav aria-label="Legal y ayuda">
      <RouterLink v-if="terms" :to="terms">Términos y condiciones</RouterLink>
      <RouterLink v-if="privacy" :to="privacy">Política de privacidad</RouterLink>
      <RouterLink :to="{ name: 'complaints-book' }">Libro de reclamaciones</RouterLink>
      <a v-if="help" :href="help" target="_blank" rel="noopener noreferrer">Ayuda por WhatsApp</a>
    </nav>
  </footer>
</template>
