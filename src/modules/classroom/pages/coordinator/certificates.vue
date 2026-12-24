<script setup lang="ts">
import { onMounted, ref } from "vue";
import { mdiFolderZipOutline } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import { useFileDownload } from "@/shared/composables/useFileDownload";
import { useAsyncLoad } from "@/shared/composables/useAsyncLoad";
import coordinatorService from "../../services/coordinator.service";
import {
  AulaEmpty,
  AulaLoadError,
  AulaNotice,
  AulaPageHeader,
  AulaSkeleton,
} from "../../components/ui";
import CertificateOfferCard from "../../components/certificates/certificate-offer-card.vue";

const {
  data: pending,
  loading,
  failed,
  run: load,
  refresh,
} = useAsyncLoad(() => coordinatorService.pendingCertificates());

/*
 * Tras emitir se ofrece bajar justo lo emitido. La API limita el ZIP a 50, así
 * que un lote mayor se parte en varias descargas.
 */
const ZIP_MAX = 50;
const { downloading, download } = useFileDownload();
const lastIssued = ref<number[]>([]);

const onIssued = (ids: number[]) => {
  lastIssued.value = [...lastIssued.value, ...ids];
  refresh();
};

const downloadIssued = async () => {
  for (let i = 0; i < lastIssued.value.length; i += ZIP_MAX) {
    const part = lastIssued.value.slice(i, i + ZIP_MAX);
    await download(
      `certification/certificates/actions/download-zip?ids=${part.map((id) => encodeURIComponent(String(id))).join(",")}`,
      "certificados.zip",
    );
  }
};

onMounted(load);
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="CIERRES"
      title="Certificados"
      sub="Alumnos con nota final aprobada que todavía no tienen certificado. Elige la plantilla de cada curso, revisa a quién se emite y confirma."
    />

    <AulaNotice v-if="lastIssued.length" tone="success" class="mb-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <span>
          Se emitieron {{ lastIssued.length }}
          {{ lastIssued.length === 1 ? "certificado" : "certificados" }}. Puedes
          bajarlos en un ZIP, cada PDF con DNI, nombre, curso y fecha.
        </span>
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-pill bg-primary-500 px-3.5 py-1.5 text-adm-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-60"
          :disabled="downloading"
          @click="downloadIssued"
        >
          <HeroCore :path="mdiFolderZipOutline" class="size-3.5" />
          Descargar ZIP
        </button>
      </div>
    </AulaNotice>

    <AulaSkeleton v-if="loading" kind="page" :rows="4" />

    <AulaLoadError
      v-else-if="failed"
      title="No pudimos cargar los certificados"
      @retry="load"
    />

    <template v-else-if="pending?.offers.length">
      <div class="flex flex-col gap-4">
        <CertificateOfferCard
          v-for="offer in pending.offers"
          :key="offer.offer_id"
          :offer="offer"
          :templates="pending.templates"
          @issued="onIssued"
        />
      </div>

      <AulaNotice v-if="!pending.templates.length" tone="warning" class="mt-4">
        No hay plantillas activas. Pide a un administrador que cree una antes de
        emitir.
      </AulaNotice>
    </template>

    <AulaEmpty
      v-else
      title="No hay certificados por emitir"
      sub="Todos los alumnos con nota final aprobada ya tienen su certificado."
    />
  </div>
</template>
