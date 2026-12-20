<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { ButtonCore, DatePicketCore, SelectCore } from "@/shared/components";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import { mdiCertificateOutline } from "@mdi/js";
import coordinatorService from "../../services/coordinator.service";
import type { PendingCertificateOfferDTO } from "../../dto/coordinator.dto";
import { AulaCard, AulaPill } from "../ui";
import { formatScore } from "../../utils/format";

/**
 * Emisión de los certificados de UNA cohorte: cada curso lleva su plantilla y
 * su fecha, y se tildan los alumnos. Son los mismos criterios del panel: el
 * servidor vuelve a validar nota aprobatoria y duplicados.
 */
const props = defineProps<{
  offer: PendingCertificateOfferDTO;
  templates: { id: number; name: string }[];
}>();
const emit = defineEmits<{ issued: [ids: number[]] }>();

const toast = useToastStore();
const saving = ref(false);

interface CourseState {
  templateId: number | null;
  issuedDate: string | null;
  excluded: Set<number>;
}

const state = reactive<Record<number, CourseState>>(
  Object.fromEntries(
    props.offer.courses.map((course) => [
      course.offer_course_id,
      {
        templateId:
          props.templates.length === 1
            ? (props.templates[0]?.id ?? null)
            : null,
        issuedDate: null,
        excluded: new Set<number>(),
      },
    ]),
  ),
);

/** Estado de un curso (siempre existe: se siembra con los cursos de la oferta). */
const st = (courseId: number) => state[courseId] as CourseState;

const selected = (courseId: number) =>
  props.offer.courses
    .find((c) => c.offer_course_id === courseId)!
    .students.filter((s) => !st(courseId).excluded.has(s.enrollment_course_id));

const total = computed(() =>
  props.offer.courses.reduce(
    (n, c) => n + selected(c.offer_course_id).length,
    0,
  ),
);

const toggle = (courseId: number, id: number, on: boolean) =>
  on ? st(courseId).excluded.delete(id) : st(courseId).excluded.add(id);

const issue = async () => {
  const courses = props.offer.courses.filter(
    (c) => selected(c.offer_course_id).length,
  );
  const missing = courses.filter((c) => !st(c.offer_course_id).templateId);
  if (missing.length) {
    toast.showToastError({
      summary: "Falta la plantilla",
      detail: `Elige una plantilla en: ${missing.map((c) => c.course_name).join(" · ")}`,
    });
    return;
  }

  saving.value = true;
  const { data } = await safeRequest(() =>
    coordinatorService.issueCertificates({
      items: courses.map((c) => ({
        certificate_template_id: st(c.offer_course_id).templateId as number,
        issued_date: st(c.offer_course_id).issuedDate,
        enrollment_course_ids: selected(c.offer_course_id).map(
          (s) => s.enrollment_course_id,
        ),
      })),
    }),
  );
  saving.value = false;
  if (!data) return;

  if (data.skipped.length) {
    toast.showToastError({
      summary: "Algunos certificados no se emitieron",
      detail: `${data.issued} emitido(s). ${data.skipped.length} omitido(s) por estar ya certificados o sin nota aprobatoria.`,
    });
  } else {
    toast.showToastSuccess({
      summary: "Certificados emitidos",
      detail: `Se emitieron ${data.issued} certificado(s) de ${props.offer.offer_name}.`,
    });
  }
  emit("issued", data.ids ?? []);
};
</script>

<template>
  <AulaCard>
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <p
        class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight"
      >
        {{ offer.offer_name }}
      </p>
      <ButtonCore
        :label="
          total
            ? `Emitir ${total} certificado${total === 1 ? '' : 's'}`
            : 'Emitir certificados'
        "
        :icon="mdiCertificateOutline"
        :loading="saving"
        :disabled="!total"
        @click="issue"
      />
    </div>

    <div class="flex flex-col gap-5">
      <section v-for="course in offer.courses" :key="course.offer_course_id">
        <p class="text-secondary-900 font-semibold mb-2">
          {{ course.course_name }}
          <AulaPill tone="success" size="sm" class="ml-1.5">
            {{ course.students.length }}
          </AulaPill>
        </p>

        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 mb-3">
          <SelectCore
            v-model="st(course.offer_course_id).templateId"
            :options="templates"
            option-label="name"
            option-value="id"
            placeholder="Selecciona una plantilla"
          />
          <DatePicketCore
            v-model="st(course.offer_course_id).issuedDate"
            dayjs-format-value="YYYY-MM-DD"
            placeholder="Fecha de emisión (hoy si se deja vacía)"
          />
        </div>

        <div class="flex flex-col gap-2">
          <div
            v-for="student in course.students"
            :key="student.enrollment_course_id"
            class="flex items-center gap-3.5"
          >
            <ToggleCheck
              :label="student.student_name"
              :on="
                !st(course.offer_course_id).excluded.has(
                  student.enrollment_course_id,
                )
              "
              class="flex-1"
              @toggle="
                toggle(
                  course.offer_course_id,
                  student.enrollment_course_id,
                  $event,
                )
              "
            />
            <span class="font-display font-bold text-secondary-900">
              {{ formatScore(student.final_score) }}
            </span>
          </div>
        </div>
      </section>
    </div>
  </AulaCard>
</template>
