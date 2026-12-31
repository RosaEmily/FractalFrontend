import { computed } from 'vue'
import { useComplaintFormContext } from '../../../composables/complaintForm'
import { complaintObject, crossIssues, type ComplaintFieldName } from '../../../composables/complaintSchema'

const GUARDIAN: ComplaintFieldName[] = ['guardianName', 'guardianDocumentType', 'guardianDocument']
export const STEP_FIELDS: Record<'data' | 'good' | 'detail', ComplaintFieldName[]> = {
  data: ['firstName', 'lastName', 'documentNumber', 'email', 'phone', 'address', ...GUARDIAN],
  good: ['goodDescription', 'amount', 'currencyId'],
  detail: ['detail', 'consumerRequest'],
}
/* Lo que hace falta escribir para completar cada paso. */
const REQUIRED: typeof STEP_FIELDS = {
  data: ['firstName', 'lastName', 'documentNumber', 'email', 'address', 'guardianName', 'guardianDocument'],
  good: ['goodDescription'],
  detail: ['detail', 'consumerRequest'],
}

/** Avance de la hoja: marca lo bien escrito sin mostrar errores ni tocar los datos. */
export function useComplaintProgress() {
  const { form, errors } = useComplaintFormContext()
  const bad = computed(() => {
    const result = complaintObject.safeParse(form.value)
    return new Set<unknown>([
      ...(result.success ? [] : result.error.issues.map((i) => i.path[0])),
      ...crossIssues(form.value).map((i) => i.path[0]),
    ])
  })
  const ok = (key: ComplaintFieldName) => !!String(form.value[key] ?? '').trim() && !bad.value.has(key)
  const required = (step: keyof typeof REQUIRED) =>
    REQUIRED[step].filter((key) => form.value.isMinor || !GUARDIAN.includes(key))
  const ratio = (step: keyof typeof REQUIRED) => required(step).filter(ok).length / required(step).length
  const total = computed(() => {
    const all = (['data', 'good', 'detail'] as const).flatMap(required)
    return all.filter(ok).length / all.length
  })
  /** Atributos del `fieldset` y de su título. */
  const stepClass = (step: keyof typeof REQUIRED) => ({
    class: { 'lr-full': ratio(step) === 1 },
    style: { '--done': ratio(step) },
  })
  const errorCount = (step: keyof typeof STEP_FIELDS) =>
    STEP_FIELDS[step].filter((key) => errors.value[key]).length || undefined

  return { ok, total, stepClass, errorCount }
}
