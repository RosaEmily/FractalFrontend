import { z } from 'zod'
import { isValidPhone } from '@/shared/components/core/input/phone/countries'
import { getDocumentRule } from '@/modules/admin/constants/documents'
import type { ComplaintType, ContractedType } from '../dto/complaint.dto'

export const blankComplaintForm = () => ({
  type: 'claim' as ComplaintType,
  firstName: '',
  lastName: '',
  documentType: 'DNI',
  documentNumber: '',
  email: '',
  phone: '',
  address: '',
  isMinor: false,
  guardianName: '',
  guardianDocumentType: 'DNI',
  guardianDocument: '',
  contractedType: 'service' as ContractedType,
  offerId: null as number | null,
  goodDescription: '',
  amount: null as number | null,
  currencyId: null as number | null,
  detail: '',
  consumerRequest: '',
  consent: false,
})

export const COMPLAINT_TYPES: { value: ComplaintType; title: string; text: string }[] = [
  { value: 'claim', title: 'Reclamo', text: 'Disconformidad con el producto o servicio contratado.' },
  { value: 'complaint', title: 'Queja', text: 'Malestar o descontento por la atención, sin pedido concreto.' },
]
export const CONTRACTED_TYPES: { value: ContractedType; title: string }[] = [
  { value: 'service', title: 'Servicio' },
  { value: 'product', title: 'Producto' },
]

export const complaintObject = z.object({
    firstName: z.string().trim().min(2, 'Escribe tu nombre').max(100, 'Máximo 100 caracteres'),
    lastName: z.string().trim().min(2, 'Escribe tu apellido').max(100, 'Máximo 100 caracteres'),
    documentType: z.string().min(1, 'Elige el tipo de documento'),
    documentNumber: z.string().trim().min(1, 'Escribe tu número de documento'),
    email: z.string().trim().min(1, 'Escribe tu correo').email('Escribe un correo válido').max(150, 'Máximo 150 caracteres'),
    // El campo de teléfono devuelve `null` al vaciarlo.
    phone: z.string().nullable().refine((v) => !v || isValidPhone(v), 'Escribe un celular válido'),
    address: z.string().trim().min(5, 'Escribe tu domicilio').max(255, 'Máximo 255 caracteres'),
    isMinor: z.boolean(),
    guardianName: z.string().trim().max(200, 'Máximo 200 caracteres'),
    guardianDocumentType: z.string(),
    guardianDocument: z.string().trim().max(20, 'Máximo 20 caracteres'),
    goodDescription: z.string().trim().min(3, 'Describe el bien contratado').max(255, 'Máximo 255 caracteres'),
    amount: z.number().min(0, 'El monto no puede ser negativo').nullable(),
    currencyId: z.number().nullable(),
    detail: z.string().trim().min(20, 'Cuéntanos con más detalle (mínimo 20 caracteres)').max(3000, 'Máximo 3000 caracteres'),
    consumerRequest: z.string().trim().min(10, 'Indica qué solicitas (mínimo 10 caracteres)').max(2000, 'Máximo 2000 caracteres'),
    consent: z.boolean().refine((v) => v, 'Debes aceptar para que podamos atender tu reclamo'),
})

type ComplaintValues = z.infer<typeof complaintObject>
export interface ComplaintIssue { path: ComplaintFieldName[]; message: string }

/**
 * Reglas que cruzan campos (documento según su tipo, tutor, moneda). Van aparte
 * del objeto porque Zod no corre los `superRefine` mientras otro campo tenga
 * error: con la hoja a medio llenar, el formato del documento no se avisaba.
 */
export function crossIssues(v: ComplaintValues): ComplaintIssue[] {
  const issues: ComplaintIssue[] = []
  const ctx = { addIssue: (i: { path: ComplaintFieldName[]; message: string }) => issues.push(i) }

    // El documento se valida según su tipo: DNI son 8 dígitos, CE y pasaporte tienen rango.
    const docIssue = (type: string, number: string) => {
      const rule = getDocumentRule(type)
      const n = number.trim()
      if (!n) return null
      const len = rule.length
      const bad =
        (len && n.length !== len) ||
        (!len && rule.min && n.length < rule.min) ||
        (!len && rule.max && n.length > rule.max) ||
        (rule.numericOnly && !/^\d+$/.test(n)) ||
        (!rule.numericOnly && !/^[A-Za-z0-9]+$/.test(n))
      return bad ? rule.hint : null
    }
    const ownIssue = docIssue(v.documentType, v.documentNumber)
    if (ownIssue) ctx.addIssue({ path: ['documentNumber'], message: ownIssue })
    if (v.isMinor) {
      if (v.guardianName.trim().length < 3) ctx.addIssue({ path: ['guardianName'], message: 'Escribe el nombre del padre, madre o tutor' })
      if (!v.guardianDocument.trim()) ctx.addIssue({ path: ['guardianDocument'], message: 'Escribe su documento' })
      else {
        const guardianIssue = docIssue(v.guardianDocumentType, v.guardianDocument)
        if (guardianIssue) ctx.addIssue({ path: ['guardianDocument'], message: guardianIssue })
        else if (v.guardianDocumentType === v.documentType && v.guardianDocument.trim().toUpperCase() === v.documentNumber.trim().toUpperCase()) {
          ctx.addIssue({ path: ['guardianDocument'], message: 'El documento del tutor no puede ser el del menor' })
        }
      }
    }
    if (v.amount != null && v.amount > 0 && !v.currencyId) {
      ctx.addIssue({ path: ['currencyId'], message: 'Elige la moneda' })
    }
  return issues
}

export const complaintSchema = complaintObject.superRefine((v, ctx) => {
  for (const i of crossIssues(v)) ctx.addIssue({ code: 'custom', ...i })
})

export type ComplaintFieldName = keyof z.infer<typeof complaintObject>

export const formatComplaintDate = (iso?: string) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' }) : ''
