import { nextTick, onMounted, ref, watch } from 'vue'
import { z } from 'zod'
import { isValidPhone } from '@/shared/components/core/input/phone/countries'
import { safeRequest } from '@/shared/utils/request'
import { useCaptcha } from '@/shared/composables/useCaptcha'
import { ErrorCode } from '@/shared/constants/error-code'
import { loadProgramCatalog } from './programCatalog'
import { contactMessageService } from '../services/contact-message.service'

/*
 * Validación del formulario. El teléfono es un celular peruano (9 dígitos que
 * empiezan con 9), que es lo que fuerza la máscara; es opcional, pero si se
 * escribe tiene que estar completo.
 */
const schema = z.object({
  firstName: z.string().trim().min(2, 'Escribe tu nombre').max(100, 'Máximo 100 caracteres'),
  lastName: z.string().trim().min(2, 'Escribe tu apellido').max(100, 'Máximo 100 caracteres'),
  email: z.string().trim().min(1, 'Escribe tu correo').email('Escribe un correo válido').max(150, 'Máximo 150 caracteres'),
  // El campo de teléfono devuelve `null` al vaciarlo.
  phone: z.string().nullable().refine((v) => !v || isValidPhone(v), 'Escribe un celular válido'),
  profession: z.string().trim().max(100, 'Máximo 100 caracteres'),
  program: z.string().nullable().optional(),
  message: z.string().trim().min(10, 'Cuéntanos un poco más (mínimo 10 caracteres)').max(2000, 'Máximo 2000 caracteres'),
  consent: z.boolean().refine((v) => v, 'Debes aceptar para que podamos contactarte'),
})
export type FieldName = keyof z.infer<typeof schema>

export function useContactForm() {
  const form = ref({
    firstName: '',
    lastName:  '',
    email:     '',
    phone:     '',
    profession:'',
    program:   '',
    message:   '',
    consent:   false,
  })
  const sent = ref(false)
  const sending = ref(false)
  const sendError = ref<string | null>(null)
  /* Señuelo anti-bots: un visitante real nunca lo ve, así que nunca lo llena. */
  const website = ref('')
  const captcha = useCaptcha()
  const captchaError = ref<string | null>(null)

  const errors = ref<Partial<Record<FieldName, string>>>({})
  const touched = ref<Partial<Record<FieldName, boolean>>>({})

  function validate(only?: FieldName): boolean {
    const result = schema.safeParse(form.value)
    const found: Partial<Record<FieldName, string>> = {}
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path[0] as FieldName
        if (!found[key]) found[key] = issue.message
      }
    }
    if (only) {
      errors.value = { ...errors.value, [only]: found[only] }
    } else {
      errors.value = found
    }
    return result.success
  }
  /** Valida un campo al salir de él, sin gritarle al visitante mientras todavía escribe. */
  function onBlur(field: FieldName) {
    touched.value[field] = true
    validate(field)
  }
  /** Una vez que el campo tuvo error, se revalida al escribir para que desaparezca al corregirlo. */
  watch(form, () => {
    for (const key of Object.keys(errors.value) as FieldName[]) {
      if (errors.value[key] || touched.value[key]) validate(key)
    }
  }, { deep: true })

  async function submit() {
    if (sending.value) return
    // Todos los campos se marcan, así el visitante ve de una vez lo que le falta.
    if (!validate()) {
      await nextTick()
      document.querySelector<HTMLElement>('form .p-invalid, form .p-inputtext[aria-invalid="true"]')?.focus()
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
    const { error } = await safeRequest(
      () => contactMessageService.send({
        first_name: f.firstName.trim(),
        last_name: f.lastName.trim(),
        email: f.email.trim(),
        phone: f.phone || null,
        profession: f.profession.trim() || null,
        program_interest: f.program || null,
        message: f.message.trim(),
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
      // Un campo mal llenado trae el detalle por campo; si no, el mensaje general.
      const details = error.details && !Array.isArray(error.details)
        ? Object.values(error.details as Record<string, string[]>)[0]?.[0]
        : null
      sendError.value = details ?? error.message ?? 'No pudimos enviar tu mensaje. Inténtalo de nuevo.'
      return
    }
    sent.value = true
  }
  function resetForm() {
    form.value = { firstName: '', lastName: '', email: '', phone: '', profession: '', program: '', message: '', consent: false }
    errors.value = {}
    touched.value = {}
    sendError.value = null
    sent.value = false
    website.value = ''
  }

  /* Los programas del selector son los que están a la venta, más "Otro". */
  const programOptions = ref<{ label: string; value: string }[]>([])
  const programsLoading = ref(true)
  const programsFailed = ref(false)
  async function loadPrograms() {
    programsLoading.value = true
    const { programs } = await loadProgramCatalog()
    programsFailed.value = !programs
    programOptions.value = [
      ...(programs ?? []).map((p) => ({ label: p.name, value: p.name })),
      { label: 'Otro / aún no decido', value: 'Otro / aún no decido' },
    ]
    programsLoading.value = false
  }
  onMounted(loadPrograms)

  return { captcha, captchaError, form, sent, sending, sendError, website, errors, onBlur, submit, resetForm, programOptions, programsLoading, programsFailed, loadPrograms }
}
