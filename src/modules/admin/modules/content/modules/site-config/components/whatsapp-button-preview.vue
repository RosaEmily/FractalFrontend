<script setup lang="ts">
import FinalCtaBlock from "@/modules/landing/components/blocks/FinalCtaBlock.vue";
import FieldPreview from "../../../components/field-preview.vue";
import LandingFrame from "../../../components/landing-frame.vue";

/** Cierre del home con el botón de WhatsApp tal como lo recibe la landing. */
defineProps<{
  phone: string | null;
  href: string | null;
  /** Enlace legible, solo para lectores de pantalla. */
  linkLabel: string;
}>();
</script>

<template>
  <FieldPreview
    label="Botón de WhatsApp"
    hint="así se ve en el cierre del home"
  >
    <LandingFrame :width="1280">
      <FinalCtaBlock :phone="phone" :whatsapp-href="href" />
    </LandingFrame>
    <span class="sr-only">{{ linkLabel }}</span>
  </FieldPreview>
</template>
