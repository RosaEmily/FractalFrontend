<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import {
  mdiCertificateOutline,
  mdiDownload,
  mdiStar,
} from "@mdi/js";
import type { StudentCertificate } from "../models/classroom.model";
import type { StudentTestimonial } from "../models/testimonial.model";
import { AulaCard, AulaPill } from "./ui";
import { formatDate } from "../utils/format";

defineProps<{
  certificate: StudentCertificate;
  /** Testimonio propio sobre este curso, si ya lo dejó. */
  testimonial: StudentTestimonial | null | undefined;
  downloading: boolean;
}>();

const emit = defineEmits<{
  download: [certificate: StudentCertificate];
  testimonial: [certificate: StudentCertificate];
}>();
</script>

<template>
  <AulaCard>
    <div class="flex items-start gap-3.5">
      <span
        class="size-9 shrink-0 rounded-adm-sm bg-success-soft text-success-DEFAULT inline-flex items-center justify-center"
      >
        <HeroCore :path="mdiCertificateOutline" class="size-4" />
      </span>
      <div class="min-w-0 flex-1">
        <span
          class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em]"
        >
          {{ certificate.offerPrefix ?? certificate.offerName }}
        </span>
        <p
          class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mt-1"
        >
          {{ certificate.courseName }}
        </p>
        <p class="text-adm-sm text-secondary-500 mt-1">
          {{ certificate.templateName ?? "Certificado del curso" }}
        </p>

        <div
          class="mt-3 pt-3 border-t border-line-soft flex flex-wrap items-center justify-between gap-2"
        >
          <div>
            <span
              class="font-mono text-adm-xs text-secondary-400 uppercase block"
            >
              Código de verificación
            </span>
            <span class="font-mono text-adm-base text-secondary-900">
              {{ certificate.code }}
            </span>
          </div>
          <AulaPill tone="success" size="sm">
            {{ formatDate(certificate.issuedDate, true) }}
          </AulaPill>
        </div>

        <button
          type="button"
          class="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-pill bg-primary-500 px-3.5 py-1.5 text-adm-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-60"
          :disabled="downloading"
          @click="emit('download', certificate)"
        >
          <HeroCore :path="mdiDownload" class="size-3.5" />
          Descargar certificado (PDF)
        </button>

        <div class="mt-3 flex items-center gap-2.5">
          <span
            v-if="testimonial"
            class="inline-flex items-center gap-1 text-amber-DEFAULT"
          >
            <HeroCore
              v-for="star in 5"
              :key="star"
              :path="mdiStar"
              class="size-3"
              :class="
                star <=
                Math.round(
                  testimonial.rating,
                )
                  ? 'text-amber-DEFAULT'
                  : 'text-line'
              "
            />
          </span>
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 text-adm-xs font-semibold text-primary-600"
            @click="emit('testimonial', certificate)"
          >
            <HeroCore :path="mdiStar" class="size-3" />
            {{
              testimonial
                ? "Editar testimonio"
                : "Deja tu testimonio"
            }}
          </button>
        </div>
      </div>
    </div>
  </AulaCard>
</template>
