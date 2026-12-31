<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useServiceReload } from "@/shared/composables/useServiceStatus";
import { applyPageMeta, excerpt } from "@/shared/utils/meta";
import ClosingSection from "../../components/home/ClosingSection.vue";
import PageEmpty from "../../components/v7/page/PageEmpty.vue";
import PageShell from "../../components/v7/page/PageShell.vue";
import type { PageAction } from "../../components/v7/page/types";
import CourseList from "../../components/v7/detail/CourseList.vue";
import DetailSection from "../../components/v7/detail/DetailSection.vue";
import DetailSkeleton from "../../components/v7/detail/DetailSkeleton.vue";
import ProgramBuyBar from "../../components/v7/detail/ProgramBuyBar.vue";
import ProgramBuyCard from "../../components/v7/detail/ProgramBuyCard.vue";
import ProgramHero from "../../components/v7/detail/ProgramHero.vue";
import ProgramRoute from "../../components/v7/detail/ProgramRoute.vue";
import ProgramTeacherCard from "../../components/v7/detail/ProgramTeacherCard.vue";
import ScheduleSection from "../../components/v7/detail/ScheduleSection.vue";
import { teacherName } from "../../components/v7/detail/detail-format";
import { useSiteContact } from "../../composables/useSiteContact";
import { useGeneralStore } from "../../stores/useGeneralStore";
import { useOfferDetailStore } from "../../stores/useOfferDetailStore";
import "../../components/v7/detail/detail.css";

const route = useRoute();
const store = useOfferDetailStore();
const general = useGeneralStore();
const { whatsappHref } = useSiteContact();

const badId = ref(false);
const openCourses = reactive(new Set<number>([0]));

function load() {
  const id = Number(route.params.id);
  badId.value = !Number.isInteger(id) || id <= 0;
  openCourses.clear();
  openCourses.add(0);
  if (!badId.value) store.fetch(id);
}
load();
// Al salir de la ficha no hay `id`: no se vuelve a pedir nada.
watch(() => route.params.id, (id) => { if (id) load(); });
useServiceReload(() => (store.error && !store.notFound ? load() : undefined));

const missing = computed(() => badId.value || store.notFound);
const offer = computed(() => (missing.value || store.loading ? null : store.data));
const failed = computed(() => !missing.value && !store.loading && !!store.error);
const isPath = computed(() => (offer.value?.courses.length ?? 0) > 1);

/** Un docente por persona, en el orden en que dicta. */
const team = computed(() => [
  ...new Map(
    (offer.value?.courses ?? []).map((c) => [c.teacher_detail?.public_id || teacherName(c) || "sin", c]),
  ).values(),
]);

const courses = ref<InstanceType<typeof CourseList> | null>(null);
const buy = ref<InstanceType<typeof ProgramBuyCard> | null>(null);
const toggle = (index: number, open: boolean) => (open ? openCourses.add(index) : openCourses.delete(index));

const catalog: PageAction = { label: "Volver al catálogo", to: "/programs" };

/* El cierre habla del programa y abre WhatsApp con el mensaje escrito; sin programa, el del catálogo. */
const closing = computed<InstanceType<typeof ClosingSection>["$props"]>(() => {
  const name = offer.value?.name;
  if (!name) {
    return {
      title: "¿No sabes cuál elegir?",
      text: "Cuéntanos en qué trabajas y qué días tienes libres. Un asesor te dice por dónde empezar.",
      primary: { label: "Quiero que me llamen", to: "/contact" },
      compact: true,
    };
  }
  const chat = whatsappHref(`Hola, quiero información sobre ${name}`);
  const contact = { label: "Ir a contacto", to: "/contact" };
  return {
    title: name.length > 40 ? "¿Hablamos?" : `${name}: hablemos.`,
    text: "Escríbenos y un asesor te cuenta lo que necesitas saber.",
    primary: chat ? { label: "Escribir por WhatsApp", href: chat } : contact,
    secondary: chat ? contact : null,
    compact: true,
  };
});

// Después del título general que pone el layout.
watch(
  [offer, () => general.data],
  () => {
    if (!offer.value) return;
    const about = offer.value.learning_path?.description || offer.value.courses?.[0]?.description;
    applyPageMeta({
      base: { title: offer.value.name, description: excerpt(about) || general.data?.meta_description || undefined },
    });
  },
  { flush: "post" },
);
</script>

<template>
  <PageShell>
    <div>
      <div v-if="missing" class="wrap dt-alone">
        <PageEmpty
          :level="1" title="Este programa ya no está aquí"
          text="Puede que se haya retirado o que el enlace esté mal escrito. Mira los programas disponibles."
          :actions="[catalog]"
        />
      </div>
      <div v-else-if="failed" class="wrap dt-alone">
        <PageEmpty
          :level="1" role="alert" title="No se pudo cargar el programa" text="Revisa tu conexión y vuelve a intentarlo."
          :actions="[{ label: 'Reintentar', key: 'retry' }, catalog]" @action="load"
        />
      </div>
      <template v-else-if="offer">
        <ProgramHero :offer="offer" />
        <div class="wrap dt-main">
          <div class="dt-content">
            <template v-if="isPath">
              <DetailSection
                title="La ruta, paso a paso"
                :sub="`${offer.courses.length} cursos en orden: cada uno se apoya en el anterior. Toca un paso para ver su detalle.`"
              >
                <ProgramRoute :offer="offer" :open="openCourses" @go="courses?.show($event)" />
              </DetailSection>
              <DetailSection title="Lo que verás en cada curso" sub="Cada curso tiene su docente, su horario y sus fechas.">
                <CourseList ref="courses" :offer="offer" @toggle="toggle" />
              </DetailSection>
              <DetailSection title="Quiénes te van a enseñar">
                <div class="dt-team" :class="{ solo: team.length === 1 }">
                  <ProgramTeacherCard v-for="(c, i) in team" :key="i" :course="c" :index="i" />
                </div>
              </DetailSection>
            </template>
            <template v-else-if="offer.courses.length">
              <ScheduleSection :offer="offer" />
              <DetailSection title="Tu docente">
                <div class="dt-team solo"><ProgramTeacherCard :course="offer.courses[0]!" :index="0" /></div>
              </DetailSection>
            </template>
          </div>
          <ProgramBuyCard ref="buy" :offer="offer" />
        </div>
        <ProgramBuyBar :offer="offer" :anchor="buy?.root" />
      </template>
      <DetailSkeleton v-else />
    </div>
    <ClosingSection v-bind="closing" />
  </PageShell>
</template>
