<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import { applyPageMeta, excerpt } from '@/shared/utils/meta'
import PageEmpty from '../../components/v7/page/PageEmpty.vue'
import PageShell from '../../components/v7/page/PageShell.vue'
import ClosingSection from '../../components/home/ClosingSection.vue'
import InstructorCourseCard from '../../components/v7/teacher/InstructorCourseCard.vue'
import InstructorHero from '../../components/v7/teacher/InstructorHero.vue'
import { useGeneralStore } from '../../stores/useGeneralStore'
import { useTeacherDetailStore } from '../../stores/useTeacherDetailStore'
import '../../components/v7/teacher/teacher.css'

const route = useRoute()
const store = useTeacherDetailStore()
const general = useGeneralStore()
const publicId = computed(() => String(route.params.publicId ?? ''))
/* El store guarda la última ficha: no mostrarla bajo la URL de otro docente. */
const teacher = computed(() => (store.data?.public_id === publicId.value ? store.data : null))
const failed = computed(() => !store.loading && !!store.error)
const loading = computed(() => !teacher.value && !failed.value)

watch(publicId, (id) => { if (id) void store.fetch(id) }, { immediate: true })
/* También al llegar los datos del sitio: su título pisaba el del docente. */
watch([teacher, () => general.data], ([t]) => {
  if (!t) return
  applyPageMeta({ base: { title: `${t.first_name} ${t.last_name}`, description: excerpt(t.description) || general.data?.meta_description || undefined } })
}, { flush: 'post' }) // después del layout, que es hijo de esta vista
useServiceReload(() => (failed.value && !store.notFound ? store.fetch(publicId.value) : undefined))

const back = { label: 'Volver a instructores', to: '/instructors' }
</script>

<template>
  <PageShell class="in-teacher">
    <div v-if="loading" aria-busy="true">
      <p class="vh" role="status">Cargando la ficha del docente</p>
      <section class="pg-head dt-head dc-head" aria-hidden="true">
        <div class="wrap">
          <div class="dt-crumbs"><i class="hv-sk" style="height: 1rem; width: 12rem" /></div>
          <div class="dc-photo"><i class="hv-sk" style="height: 100%; width: 100%; border-radius: 0" /></div>
          <div class="dc-intro dt-skc">
            <i class="hv-sk" style="height: 2rem; width: 10rem; border-radius: 99px" />
            <i class="hv-sk" style="height: 3.5rem; width: 75%" />
            <i class="hv-sk" style="height: 2rem; width: 60%; border-radius: 99px" />
            <i class="hv-sk" style="height: 1rem" />
            <i class="hv-sk" style="height: 1rem; width: 85%" />
            <i class="hv-sk" style="height: 3rem; width: 16rem; border-radius: 99px" />
          </div>
          <div class="dc-figs" style="--cols: 3">
            <i v-for="n in 3" :key="n" class="hv-sk" style="height: 9rem; border-radius: 1.25rem" />
          </div>
        </div>
      </section>
      <div class="wrap dc-main" aria-hidden="true">
        <i class="hv-sk" style="height: 2.5rem; width: 18rem; max-width: 100%" />
        <div class="dc-wrap">
          <div class="dc-grid">
            <div v-for="n in 3" :key="n" class="dc-skc">
              <i class="hv-sk" style="border-radius: 0" />
              <div class="dt-skc">
                <i class="hv-sk" style="height: .9rem; width: 60%" />
                <i class="hv-sk" style="height: 1.5rem; width: 85%" />
                <i class="hv-sk" style="height: 3.5rem" />
                <i class="hv-sk" style="height: 3rem; width: 9rem; border-radius: 99px" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="!teacher" class="wrap dt-alone">
      <PageEmpty
        :level="1"
        :kind="store.notFound ? 'missing' : 'error'"
        :title="store.notFound ? 'No encontramos a este docente' : 'No se pudo cargar el docente'"
        :text="store.notFound ? 'Puede que su ficha ya no esté publicada o que el enlace esté mal escrito.' : 'Revisa tu conexión y vuelve a intentarlo.'"
        :actions="store.notFound ? [back] : [{ label: 'Reintentar' }, back]"
        @action="store.fetch(publicId)"
      >
        <template #art>
          <svg viewBox="0 0 320 190" aria-hidden="true">
            <path class="ground" d="M14 172H306" />
            <path class="ghost-line" d="M112 110c0-34 22-56 48-56s48 22 48 56" />
            <path class="ghost-line" d="M100 110h120v16H100z" />
            <path class="thin" d="M122 172l10-46M198 172l-10-46" />
          </svg>
        </template>
      </PageEmpty>
    </div>

    <template v-else>
      <InstructorHero :key="teacher.public_id" :teacher="teacher" />
      <div class="wrap dc-main">
        <template v-if="teacher.courses?.length">
          <h2>Dónde enseña {{ teacher.first_name }}</h2>
          <p class="dt-sub">Cursos, horarios y el programa al que pertenece cada uno. Las horas se muestran según tu dispositivo.</p>
          <div class="dc-wrap">
            <div class="dc-grid">
              <InstructorCourseCard v-for="(c, i) in teacher.courses" :key="i" :course="c" :index="i" />
            </div>
          </div>
        </template>
        <PageEmpty
          v-else title="Sin cursos programados por ahora"
          :text="`Cuando se publique un curso con ${teacher.first_name} lo verás aquí. Mientras tanto, mira los programas con matrícula abierta.`"
          :actions="[{ label: 'Ver programas', to: '/programs' }]"
        >
          <template #art>
            <svg viewBox="0 0 320 190" aria-hidden="true">
              <path class="ground" d="M14 172H306" />
              <path class="ghost-line" d="M62 112l52-26 52 26-52 26zM62 112v34l52 26 52-26v-34M114 138v34" />
              <g class="mast"><path d="M248 172V26M234 172h28M248 26H104M248 12l-62 14M248 12v14M248 12l30 14h-30" /></g>
            </svg>
          </template>
        </PageEmpty>
      </div>
    </template>

    <ClosingSection
      v-if="!loading" compact title="Ya conoces a quién enseña."
      text="Ahora mira qué programa dicta cada uno y cuándo empieza."
      :primary="{ label: 'Ver programas', to: '/programs' }"
    />
  </PageShell>
</template>
