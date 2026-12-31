/**
 * Directorio de docentes: la URL (`?search=&specialty=&page=`) manda, así que
 * se comparte y responde a atrás/adelante.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter, type LocationQuery } from 'vue-router'
import { useLatestRequest } from '@/shared/composables/useLatestRequest'
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import { safeRequest } from '@/shared/utils/request'
import { teacherService } from '../../services/teacher.service'
import type { Teacher, TeacherList } from '../../models/teacher.model'

export const INSTRUCTORS_PER_PAGE = 12

const text = (value: unknown) => (typeof value === 'string' ? value : '')

export function instructorsQuery(query: LocationQuery) {
  const page = Number(text(query.page))
  return {
    search: text(query.search).trim().slice(0, 100),
    specialty: text(query.specialty).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

export function useInstructorsDirectory() {
  const route = useRoute()
  const router = useRouter()
  const path = route.path
  const query = computed(() => instructorsQuery(route.query))

  const teachers = ref<Teacher[]>([])
  const stats = ref<TeacherList['stats']>()
  const specialties = ref<string[]>([])
  const total = ref(0)
  const totalPages = ref(1)
  const loading = ref(true)
  const failed = ref(false)
  /** Ya hubo una respuesta buena: al filtrar se conserva lo que se ve. */
  const ready = ref(false)
  const search = ref(query.value.search)
  const latest = useLatestRequest()
  let timer: ReturnType<typeof setTimeout> | undefined

  function go(next: Partial<ReturnType<typeof instructorsQuery>>, replace = false) {
    const to = { ...query.value, ...next }
    const location = {
      query: {
        ...route.query,
        search: to.search || undefined,
        specialty: to.specialty || undefined,
        page: to.page > 1 ? String(to.page) : undefined,
      },
    }
    return replace ? router.replace(location) : router.push(location)
  }

  async function load() {
    const isCurrent = latest.begin()
    const { search: term, specialty, page } = query.value
    loading.value = true
    failed.value = false
    const { data, status } = await safeRequest(
      () => teacherService.get(false, {
        page, limit: INSTRUCTORS_PER_PAGE, search: term || undefined, specialty: specialty || undefined,
      }),
      { showAlert: false },
    )
    if (!isCurrent()) return
    if (status && data) {
      const pages = Math.max(1, data.meta?.pageCount ?? 1)
      if (page > pages) {
        void go({ page: pages }, true)
        return
      }
      teachers.value = data.teachers
      total.value = data.meta?.total ?? data.teachers.length
      totalPages.value = pages
      if (data.stats) stats.value = data.stats
      specialties.value = data.specialties ?? []
      ready.value = true
    } else {
      failed.value = true
      ready.value = false
      teachers.value = []
    }
    loading.value = false
  }

  watch(
    () => [query.value.search, query.value.specialty, query.value.page],
    () => {
      /* Al salir de la página la ruta cambia antes de desmontar. */
      if (route.path !== path) return
      if (search.value.trim() !== query.value.search) search.value = query.value.search
      void load()
    },
    { immediate: true },
  )

  watch(search, (value) => {
    clearTimeout(timer)
    if (value.trim() === query.value.search) return
    timer = setTimeout(() => void go({ search: value.trim(), page: 1 }, true), 300)
  })

  useServiceReload(() => (failed.value ? load() : undefined))
  onBeforeUnmount(() => {
    clearTimeout(timer)
    latest.cancel()
  })

  return {
    query, search, teachers, stats, specialties, total, totalPages, loading, failed, ready, load,
    setSpecialty: (specialty: string) => go({ specialty, page: 1 }),
    setPage: (page: number) => go({ page }),
    clearSearch() {
      clearTimeout(timer)
      search.value = ''
      return go({ search: '', page: 1 })
    },
    clearAll() {
      clearTimeout(timer)
      search.value = ''
      return go({ search: '', specialty: '', page: 1 })
    },
  }
}
