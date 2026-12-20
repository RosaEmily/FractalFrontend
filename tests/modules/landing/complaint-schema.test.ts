import { describe, expect, it } from 'vitest'
import { blankComplaintForm, complaintSchema } from '@/modules/landing/composables/complaintSchema'

const valid = () => ({
  ...blankComplaintForm(),
  firstName: 'Ana',
  lastName: 'Pérez',
  documentNumber: '12345678',
  email: 'ana@example.com',
  address: 'Av. Lima 123',
  goodDescription: 'Curso BIM',
  detail: 'El curso no empezó en la fecha anunciada.',
  consumerRequest: 'Devolución del pago',
  consent: true,
})
const paths = (v: ReturnType<typeof valid>) => {
  const r = complaintSchema.safeParse(v)
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'))
}

describe('complaintSchema: tutor del menor', () => {
  const minor = { isMinor: true, guardianName: 'Rosa Pérez', guardianDocumentType: 'DNI', guardianDocument: '87654321' }

  it('acepta una hoja de menor con tutor completo', () => {
    expect(paths({ ...valid(), ...minor })).toEqual([])
  })
  it('sin menor no pide datos del tutor', () => {
    expect(paths(valid())).toEqual([])
  })
  it('exige nombre y documento del tutor', () => {
    expect(paths({ ...valid(), ...minor, guardianName: 'Ro', guardianDocument: '' })).toEqual(['guardianName', 'guardianDocument'])
  })
  it('valida el documento del tutor según su tipo', () => {
    expect(paths({ ...valid(), ...minor, guardianDocument: '123' })).toEqual(['guardianDocument'])
    expect(paths({ ...valid(), ...minor, guardianDocument: '8765432A' })).toEqual(['guardianDocument'])
    expect(paths({ ...valid(), ...minor, guardianDocumentType: 'CE', guardianDocument: 'A12345678' })).toEqual([])
    expect(paths({ ...valid(), ...minor, guardianDocumentType: 'Pasaporte', guardianDocument: 'P1234567' })).toEqual([])
  })
  it('el tutor no puede ser el propio menor', () => {
    expect(paths({ ...valid(), ...minor, guardianDocument: '12345678' })).toEqual(['guardianDocument'])
    expect(paths({ ...valid(), ...minor, guardianDocumentType: 'CE', guardianDocument: '12345678A' })).toEqual([])
  })
})
