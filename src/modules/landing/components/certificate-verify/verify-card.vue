<script setup lang="ts">
/**
 * Constancia de un certificado válido: lo que un tercero (empleador, otra
 * institución) necesita para contrastar el papel. El apellido llega abreviado
 * desde la API; no se expone nada más del alumno.
 */
import { computed, onBeforeUnmount, ref } from "vue";
import {
  mdiCalendarCheckOutline,
  mdiCheckDecagram,
  mdiContentCopy,
  mdiCheck,
  mdiLinkVariant,
  mdiDomain,
  mdiSchoolOutline,
} from "@mdi/js";
import { HeroCore } from "@/shared/components";
import type { CertificateVerifyDTO } from "../../dto/certificate-verify.dto";

const props = defineProps<{ certificate: CertificateVerifyDTO }>();

const isPath = computed(() => props.certificate.type === "learning_path");
const copied = ref<"code" | "link" | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;

onBeforeUnmount(() => clearTimeout(timer));

const formatDate = (value?: string | null) =>
  value
    ? new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "UTC" }).format(new Date(value))
    : "—";

const checkedAt = new Intl.DateTimeFormat("es-PE", {
  dateStyle: "long",
  timeStyle: "short",
}).format(new Date());

const copy = async (kind: "code" | "link") => {
  const text = kind === "code" ? props.certificate.code : window.location.href;
  try {
    await navigator.clipboard.writeText(text);
    copied.value = kind;
    clearTimeout(timer);
    timer = setTimeout(() => (copied.value = null), 2000);
  } catch {
    copied.value = null;
  }
};
</script>

<template>
  <article class="overflow-hidden rounded-xl border border-line bg-surface-paper shadow-lg">
    <header class="flex items-center gap-4 border-b border-success-line bg-success-soft px-6 py-5 sm:px-8">
      <span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-paper text-success-DEFAULT shadow-sm">
        <HeroCore :path="mdiCheckDecagram" size="30" />
      </span>
      <div class="min-w-0">
        <p class="font-display text-xl font-bold text-success-deep">Certificado auténtico</p>
        <p class="text-adm-sm text-success-deep/80">Registrado y vigente en {{ certificate.issuer }}</p>
      </div>
    </header>

    <div class="px-6 py-8 text-center sm:px-10 sm:py-10">
      <p class="font-mono text-adm-xs uppercase tracking-widest text-secondary-400">
        Se certifica que
      </p>
      <h1 class="mt-2 font-display text-3xl font-bold text-secondary-900 sm:text-4xl">
        {{ certificate.student ?? "—" }}
      </h1>

      <p class="mt-6 font-mono text-adm-xs uppercase tracking-widest text-secondary-400">
        {{ isPath ? "completó la línea de carrera" : "aprobó el curso" }}
      </p>
      <h2 class="mt-2 font-display text-xl font-bold text-primary-600 sm:text-2xl">
        {{ certificate.subject }}
      </h2>
      <p v-if="certificate.program" class="mt-1 text-adm-sm text-secondary-500">
        Cohorte: {{ certificate.program }}
      </p>
    </div>

    <dl class="grid grid-cols-1 gap-px border-y border-line bg-line sm:grid-cols-3">
      <div class="bg-surface-paper px-6 py-4">
        <dt class="flex items-center gap-1.5 font-mono text-adm-xs uppercase tracking-wider text-secondary-400">
          <HeroCore :path="mdiCalendarCheckOutline" size="14" /> Emisión
        </dt>
        <dd class="mt-1 font-semibold text-secondary-900">{{ formatDate(certificate.issued_date) }}</dd>
      </div>
      <div class="bg-surface-paper px-6 py-4">
        <dt class="flex items-center gap-1.5 font-mono text-adm-xs uppercase tracking-wider text-secondary-400">
          <HeroCore :path="mdiDomain" size="14" /> Emitido por
        </dt>
        <dd class="mt-1 font-semibold text-secondary-900">{{ certificate.issuer }}</dd>
      </div>
      <div class="bg-surface-paper px-6 py-4">
        <dt class="flex items-center gap-1.5 font-mono text-adm-xs uppercase tracking-wider text-secondary-400">
          <HeroCore :path="mdiSchoolOutline" size="14" /> Tipo
        </dt>
        <dd class="mt-1 font-semibold text-secondary-900">
          {{ isPath ? "Diploma de línea de carrera" : "Certificado de curso" }}
        </dd>
      </div>
    </dl>

    <div class="flex flex-col items-center gap-4 bg-surface-sand px-6 py-6 sm:flex-row sm:justify-between sm:px-8">
      <div class="text-center sm:text-left">
        <p class="font-mono text-adm-xs uppercase tracking-wider text-secondary-400">Código de verificación</p>
        <p class="font-mono text-lg font-bold tracking-wide text-primary-600">{{ certificate.code }}</p>
      </div>
      <div class="flex gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-paper px-3 py-2 text-adm-sm font-semibold text-secondary-700 transition-colors hover:border-primary-500 hover:text-primary-600"
          @click="copy('code')"
        >
          <HeroCore :path="copied === 'code' ? mdiCheck : mdiContentCopy" size="16" />
          {{ copied === "code" ? "Copiado" : "Copiar código" }}
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-paper px-3 py-2 text-adm-sm font-semibold text-secondary-700 transition-colors hover:border-primary-500 hover:text-primary-600"
          @click="copy('link')"
        >
          <HeroCore :path="copied === 'link' ? mdiCheck : mdiLinkVariant" size="16" />
          {{ copied === "link" ? "Copiado" : "Copiar enlace" }}
        </button>
      </div>
    </div>

    <p class="border-t border-line px-6 py-3 text-center text-adm-xs text-secondary-400">
      Verificado en tiempo real contra el registro oficial el {{ checkedAt }}
    </p>
  </article>
</template>
