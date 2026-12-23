import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useServiceReload } from '@/shared/composables/useServiceStatus'
import { useLatestRequest } from '@/shared/composables/useLatestRequest'
import { safeRequest } from '@/shared/utils/request'
import { teacherService } from '@/modules/landing/services/teacher.service'
import type { Teacher } from '@/modules/landing/models/teacher.model'

const PAGE_SIZE = 8

const PALETTES = [
  { bg: '#FFE3D3', fg: '#E94E1B' },
  { bg: '#FFF0D6', fg: '#A56E00' },
  { bg: '#DBF1E9', fg: '#2D9A7D' },
  { bg: '#DCEAFA', fg: '#2D6FCF' },
  { bg: '#F4EBD9', fg: '#1F1A14' },
  { bg: '#FFF1E8', fg: '#E94E1B' },
] as const

export function useInstructorsView() {
  const teachers     = ref<Teacher[]>([])
  const loading      = ref(false)
  const failed       = ref(false)
  const search       = ref('')
  const activeFilter = ref('Todos')
  const currentPage  = ref(1)

  const palette = (index: number) => PALETTES[(index + (currentPage.value - 1) * PAGE_SIZE) % PALETTES.length] ?? PALETTES[0]

  const stats = ref<{ teachers: number | string; specialties: number | string; avgYears: number | string }>({ teachers: '—', specialties: '—', avgYears: '—' })
  const SPECIALTY_FILTERS = ref<string[]>(['Todos'])
  const totalRecords = ref(0)
  const pageCount = ref(1)
  // El total de páginas lo calcula el backend (`meta.pageCount`).
  const totalPages = computed(() => Math.max(1, pageCount.value))
  const paginated = computed(() => teachers.value)
  let searchTimer: ReturnType<typeof setTimeout> | undefined
  const latest = useLatestRequest()

  async function loadTeachers() {
    const isCurrent = latest.begin()
    loading.value = true
    const { data, status } = await safeRequest(() => teacherService.get(false, {
      page: currentPage.value, limit: PAGE_SIZE,
      search: search.value.trim() || undefined,
      specialty: activeFilter.value === 'Todos' ? undefined : activeFilter.value,
    }), { showAlert: false })
    if (!isCurrent()) return
    failed.value = !status
    if (status && data) {
      teachers.value = data.teachers
      totalRecords.value = data.meta?.total ?? data.teachers.length
      pageCount.value = data.meta?.pageCount ?? 1
      if (data.stats) stats.value = { ...data.stats, avgYears: data.stats.avgYears ?? '—' }
      SPECIALTY_FILTERS.value = ['Todos', ...(data.specialties ?? [])]
    } else {
      teachers.value = []
      totalRecords.value = 0
      pageCount.value = 1
    }
    loading.value = false
  }

  useServiceReload(() => (failed.value ? loadTeachers() : undefined))

  watch(search, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => { currentPage.value = 1; loadTeachers() }, 300)
  })
  onBeforeUnmount(() => { clearTimeout(searchTimer); latest.cancel() })

  const pageNumbers = computed(() => {
    const total = totalPages.value
    const cur   = currentPage.value
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
    const pages: (number | string)[] = [1]
    if (cur > 3) pages.push('...')
    for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) pages.push(i)
    if (cur < total - 2) pages.push('...')
    pages.push(total)
    return pages
  })

  function setFilter(f: string) {
    activeFilter.value = f
    currentPage.value  = 1
    loadTeachers()
  }

  function goPage(n: number) {
    if (n < 1 || n > totalPages.value) return
    currentPage.value = n
    loadTeachers()
  }

  onMounted(loadTeachers)

  return {
    loading, failed, loadTeachers, search, activeFilter, currentPage, palette, stats, SPECIALTY_FILTERS,
    totalRecords, totalPages, paginated, pageNumbers, setFilter, goPage,
  }
}
