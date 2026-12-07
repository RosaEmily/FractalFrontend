<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { HeroCore } from "@/shared/components";
import { useFileDownload } from "@/shared/composables/useFileDownload";
import { safeRequest } from "@/shared/utils/request";
import {
  mdiCertificateOutline,
  mdiCheckCircleOutline,
  mdiClockOutline,
  mdiDownload,
  mdiFolderZipOutline,
  mdiStar,
} from "@mdi/js";
import studentService from "../../services/student.service";
import type {
  StudentCertificate,
  StudentCourse,
} from "../../models/classroom.model";
import type { StudentTestimonial } from "../../models/testimonial.model";
import {
  AulaCard,
  AulaEmpty,
  AulaNotice,
  AulaPageHeader,
  AulaSkeleton,
  AulaPill,
  AulaStat,
} from "../../components/ui";
import AulaTestimonialModal from "../../components/aula-testimonial-modal.vue";
import { formatDate, formatScore } from "../../utils/format";

const router = useRouter();
const { downloading, download } = useFileDownload();

const downloadPdf = (certificate: StudentCertificate) =>
  download(
    `classroom/me/certificates/${certificate.id}/pdf`,
    `certificado-${certificate.code}.pdf`,
  );

const downloadAll = () =>
  download("classroom/me/certificates/zip", "mis-certificados.zip");

const certificates = ref<StudentCertificate[]>([]);
const courses = ref<StudentCourse[]>([]);

/**
 * Testimonio propio por `enrollment_course_id`. Se resuelve uno por
 * certificado al cargar la pantalla (mismo patrón que `student2.jsx`, que
 * hoy lo simula con `localStorage['aula_testimonios']`), acá contra el
 * endpoint real.
 */
const testimonials = ref<Record<number, StudentTestimonial | null>>({});
const testimonialOffer = ref<{
  enrollmentCourseId: number;
  name: string;
  existing: StudentTestimonial | null;
} | null>(null);

async function loadTestimonials(list: StudentCertificate[]) {
  const results = await Promise.all(
    list.map((certificate) =>
      safeRequest(
        () =>
          studentService.testimonial({
            enrollmentCourseId: certificate.enrollmentCourseId,
          }),
        { showAlert: false },
      ),
    ),
  );

  results.forEach((result, index) => {
    const certificate = list[index];
    if (certificate) testimonials.value[certificate.enrollmentCourseId] = result.data;
  });
}

function openTestimonial(certificate: StudentCertificate) {
  testimonialOffer.value = {
    enrollmentCourseId: certificate.enrollmentCourseId,
    name: certificate.courseName,
    existing: testimonials.value[certificate.enrollmentCourseId] ?? null,
  };
}

function onTestimonialSaved(testimonial: StudentTestimonial) {
  if (testimonial.enrollmentCourseId !== null) {
    testimonials.value[testimonial.enrollmentCourseId] = testimonial;
  }
}
const loading = ref(true);

const approved = computed(
  () => courses.value.filter((c) => c.finalGrade?.approved).length,
);

/** Aprobado pero sin certificado emitido: está en cola de emisión. */
const pending = computed(() =>
  courses.value.filter((c) => c.finalGrade?.approved && !c.certificate),
);

/** Promedio de los cursos cerrados. Null si ninguno tiene nota final. */
const average = computed(() => {
  const scores = courses.value
    .map((c) => c.finalGrade?.score)
    .filter((s): s is number => s !== null && s !== undefined);

  if (!scores.length) return null;
  return scores.reduce((a, b) => a + b, 0) / scores.length;
});

onMounted(async () => {
  const [certs, list] = await Promise.all([
    safeRequest(() => studentService.certificates()),
    safeRequest(() => studentService.courses()),
  ]);

  certificates.value = certs.data ?? [];
  courses.value = list.data ?? [];
  loading.value = false;

  await loadTestimonials(certificates.value);
});
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="CERTIFICACIÓN"
      title="Mis certificados"
      sub="Cada curso aprobado genera su certificado con código verificable. Las líneas de carrera entregan además un diploma al completarse."
    />

    <AulaSkeleton v-if="loading" kind="cards" :cards="3" />

    <template v-else>
      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-3 mb-5">
        <AulaStat
          label="Certificados emitidos"
          :value="certificates.length || '—'"
          :icon="mdiCertificateOutline"
          tone="warning"
        />
        <AulaStat
          label="Cursos aprobados"
          :value="approved || '—'"
          :icon="mdiCheckCircleOutline"
          tone="success"
        />
        <AulaStat
          label="Promedio general"
          :value="formatScore(average)"
          :delta="average === null ? 'Sin cursos cerrados' : 'de tus notas finales'"
          tone="info"
        />
      </div>

      <AulaNotice v-if="pending.length" tone="info" class="mb-5">
        {{ pending.length }}
        {{ pending.length === 1 ? "curso aprobado está" : "cursos aprobados están" }}
        en cola de emisión. El certificado aparece acá cuando coordinación lo
        emite.
      </AulaNotice>

      <template v-if="certificates.length">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2
            class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight"
          >
            Mis certificados
          </h2>
          <button
            v-if="certificates.length > 1"
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-line bg-surface-paper px-3.5 py-1.5 text-adm-sm font-semibold text-secondary-700 hover:border-primary-500 hover:text-primary-600 disabled:opacity-60"
            :disabled="downloading"
            @click="downloadAll"
          >
            <HeroCore :path="mdiFolderZipOutline" class="size-3.5" />
            Descargar todos (ZIP)
          </button>
        </div>
        <div class="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
          <AulaCard v-for="certificate in certificates" :key="certificate.id">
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
                  @click="downloadPdf(certificate)"
                >
                  <HeroCore :path="mdiDownload" class="size-3.5" />
                  Descargar certificado (PDF)
                </button>

                <div class="mt-3 flex items-center gap-2.5">
                  <span
                    v-if="testimonials[certificate.enrollmentCourseId]"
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
                          testimonials[certificate.enrollmentCourseId]!.rating,
                        )
                          ? 'text-amber-DEFAULT'
                          : 'text-line'
                      "
                    />
                  </span>
                  <button
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-1.5 text-adm-xs font-semibold text-primary-600"
                    @click="openTestimonial(certificate)"
                  >
                    <HeroCore :path="mdiStar" class="size-3" />
                    {{
                      testimonials[certificate.enrollmentCourseId]
                        ? "Editar testimonio"
                        : "Deja tu testimonio"
                    }}
                  </button>
                </div>
              </div>
            </div>
          </AulaCard>
        </div>
      </template>

      <!-- Aprobados sin emitir: se listan aparte para que no parezcan perdidos -->
      <template v-if="pending.length">
        <h2
          class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mt-6 mb-3"
        >
          En trámite
        </h2>
        <AulaCard pad="sm">
          <button
            v-for="course in pending"
            :key="course.id"
            type="button"
            class="adm-row w-full flex items-center justify-between gap-4 px-2 py-2.5 border-b border-line-soft last:border-0 text-left cursor-pointer"
            @click="
              router.push({ name: 'classroom-course', params: { id: course.id } })
            "
          >
            <div class="min-w-0">
              <p class="text-secondary-900 truncate">{{ course.courseName }}</p>
              <p class="text-adm-sm text-secondary-500 truncate mt-0.5">
                {{ course.offerName }} · nota
                {{ formatScore(course.finalGrade?.score) }}
              </p>
            </div>
            <AulaPill tone="warning" size="sm">
              <HeroCore :path="mdiClockOutline" class="size-3" />
              En trámite
            </AulaPill>
          </button>
        </AulaCard>
      </template>

      <AulaEmpty
        v-if="!certificates.length && !pending.length"
        title="Aún no tienes certificados"
        sub="Cuando apruebes un curso y el docente cierre el acta, tu certificado aparecerá acá con su código verificable."
      />
    </template>

    <AulaTestimonialModal
      :offer="testimonialOffer"
      @close="testimonialOffer = null"
      @saved="onTestimonialSaved"
    />
  </div>
</template>
