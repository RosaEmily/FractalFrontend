import { computed, inject, onMounted, provide, ref, watch, type InjectionKey } from 'vue'
import { safeRequest } from '@/shared/utils/request'
import { useCaptcha } from '@/shared/composables/useCaptcha'
import { ErrorCode } from '@/shared/constants/error-code'
import { getDocumentRule } from '@/modules/admin/constants/documents'
import { loadProgramCatalog } from './programCatalog'
import { complaintService } from '../services/complaint.service'
import type { ComplaintReceiptDTO } from '../dto/complaint.dto'
import { blankComplaintForm, complaintObject, crossIssues, type ComplaintFieldName } from './complaintSchema'

export function useComplaintForm() {
  const form = ref(blankComplaintForm())
  /* Señuelo anti-bots: un visitante real nunca lo ve, así que nunca lo llena. */
  const website = ref('')

  const sending = ref(false)
  const sendError = ref<string | null>(null)
  const captcha = useCaptcha()
  const captchaError = ref<string | null>(null)
  const receipt = ref<ComplaintReceiptDTO | null>(null)
  const submitted = ref(false)

  const errors = ref<Partial<Record<ComplaintFieldName, string>>>({})
  const touched = ref<Partial<Record<ComplaintFieldName, boolean>>>({})

  function validate(only?: ComplaintFieldName): boolean {
    const result = complaintObject.safeParse(form.value)
    const found: Partial<Record<ComplaintFieldName, string>> = {}
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path[0] as ComplaintFieldName
        if (!found[key]) found[key] = issue.message
      }
    }
    // Las reglas cruzadas corren siempre, aunque otro campo esté mal.
    const cross = crossIssues(form.value)
    for (const issue of cross) {
      const key = issue.path[0]!
      if (!found[key]) found[key] = issue.message
    }
    errors.value = only ? { ...errors.value, [only]: found[only] } : found
    return result.success && cross.length === 0
  }
  function onBlur(field: ComplaintFieldName) {
    touched.value[field] = true
    validate(field)
  }
  // Un campo que ya tuvo error se revalida al escribir, para que desaparezca al corregirlo.
  watch(form, () => {
    for (const key of Object.keys({ ...errors.value, ...touched.value }) as ComplaintFieldName[]) validate(key)
  }, { deep: true })

  // Cambiar el tipo de documento invalida el número ya escrito.
  watch(() => form.value.documentType, () => {
    form.value.documentNumber = ''
    delete errors.value.documentNumber
  })

  // Igual para el documento del tutor.
  watch(() => form.value.guardianDocumentType, () => {
    form.value.guardianDocument = ''
    delete errors.value.guardianDocument
  })

  const docRule = computed(() => getDocumentRule(form.value.documentType))
  const guardianDocRule = computed(() => getDocumentRule(form.value.guardianDocumentType))

  /* ───────── Opciones ───────── */
  const offerOptions = ref<{ label: string; value: number }[]>([])
  const currencyOptions = ref<{ label: string; value: number }[]>([])
  const optionsLoading = ref(true)
  const optionsFailed = ref(false)
  async function loadOptions() {
    optionsLoading.value = true
    const { filters, programs } = await loadProgramCatalog()
    optionsFailed.value = !filters || !programs
    offerOptions.value = (programs ?? []).map((p) => ({ label: p.name, value: p.id }))
    currencyOptions.value = (filters?.currencies ?? []).map((c) => ({ label: `${c.symbol} · ${c.name}`, value: c.id }))
    if (currencyOptions.value.length === 1) form.value.currencyId = currencyOptions.value[0]!.value
    optionsLoading.value = false
  }
  onMounted(loadOptions)

  // Elegir un programa propone su nombre como bien contratado, sin pisar lo que ya escribió.
  watch(() => form.value.offerId, (id) => {
    const name = offerOptions.value.find((o) => o.value === id)?.label
    if (name && !form.value.goodDescription.trim()) form.value.goodDescription = name
  })

  /* ───────── Envío ───────── */
  async function submit() {
    if (sending.value) return
    if (!validate()) {
      document.querySelector<HTMLElement>('form [aria-invalid="true"], form .p-invalid')?.focus()
      return
    }
    captchaError.value = null
    if (!captcha.filled.value) {
      captchaError.value = 'Escribe el código de la imagen.'
      return
    }
    sending.value = true
    sendError.value = null

    const f = form.value
    const { data, error } = await safeRequest(
      () => complaintService.send({
        type: f.type,
        first_name: f.firstName.trim(),
        last_name: f.lastName.trim(),
        document_type: f.documentType,
        document_number: f.documentNumber.trim(),
        email: f.email.trim(),
        // La API guarda el móvil de 9 dígitos, sin prefijo ni espacios (igual que los usuarios).
        phone: f.phone || null,
        address: f.address.trim(),
        is_minor: f.isMinor,
        guardian_name: f.isMinor ? f.guardianName.trim() : null,
        guardian_document_type: f.isMinor ? f.guardianDocumentType : null,
        guardian_document: f.isMinor ? f.guardianDocument.trim() : null,
        contracted_type: f.contractedType,
        offer_id: f.offerId,
        good_description: f.goodDescription.trim(),
        amount_claimed: f.amount && f.amount > 0 ? f.amount : null,
        currency_id: f.amount && f.amount > 0 ? f.currencyId : null,
        detail: f.detail.trim(),
        consumer_request: f.consumerRequest.trim(),
        consent: f.consent,
        website: website.value,
        ...captcha.payload(),
      }),
      { showAlert: false },
    )
    sending.value = false
    // La imagen sirve para un solo intento: se pide otra pase lo que pase.
    void captcha.load()

    if (error) {
      // Captcha vencido o mal escrito: se corrige en su campo y el formulario se conserva.
      if (error.code === ErrorCode.CAPTCHA_INVALID || error.code === ErrorCode.CAPTCHA_REQUIRED) {
        captchaError.value = error.message
        return
      }
      const details = error.details && !Array.isArray(error.details)
        ? Object.values(error.details as Record<string, string[]>)[0]?.[0]
        : null
      sendError.value = details ?? error.message ?? 'No pudimos registrar tu hoja. Inténtalo de nuevo.'
      return
    }
    receipt.value = data
    submitted.value = true
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function reset() {
    form.value = blankComplaintForm()
    errors.value = {}
    touched.value = {}
    sendError.value = null
    receipt.value = null
    submitted.value = false
  }

  return {
    captcha, captchaError, form, website, sending, sendError, receipt, submitted, errors, docRule, guardianDocRule,
    offerOptions, currencyOptions, optionsLoading, optionsFailed, loadOptions, onBlur, submit, reset,
  }
}

export type ComplaintFormContext = ReturnType<typeof useComplaintForm>

const COMPLAINT_FORM_KEY: InjectionKey<ComplaintFormContext> = Symbol('complaintForm')

export const provideComplaintForm = (ctx: ComplaintFormContext) => provide(COMPLAINT_FORM_KEY, ctx)

export function useComplaintFormContext(): ComplaintFormContext {
  const ctx = inject(COMPLAINT_FORM_KEY)
  if (!ctx) throw new Error('useComplaintFormContext requiere un ComplaintBookView padre')
  return ctx
}
