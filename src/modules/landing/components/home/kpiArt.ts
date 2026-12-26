/** Lógica de las cifras: formato del administrador, dibujo a escala y reparto por páginas. */
import type { Kpi } from '../../models/general.model'

export interface KpiAffix {
  text: string
  /** Los símbolos van al tamaño del número; las palabras, más chicas. */
  symbol: boolean
  /** Las monedas se separan un poco del número. */
  gap: boolean
}

export function kpiAffix(value?: string): KpiAffix | null {
  const text = String(value ?? '').trim()
  if (!text) return null
  return {
    text,
    symbol: /^([+%]|\/\d+|\d+\/|x|k|h|\.?º|°|S\/|\$|€)$/i.test(text),
    gap: /^(S\/|\$|€)$/.test(text),
  }
}

const isYear = (kpi: Kpi) => {
  const v = Number(kpi.value)
  return !kpi.prefix && !kpi.suffix && v >= 1900 && v <= 2100
}

/** El conteo animado redondea: solo en enteros, y los años no se cuentan desde cero. */
export const kpiCounts = (kpi: Kpi) => Number.isInteger(Number(kpi.value)) && !isYear(kpi)

export type KpiArt =
  | { kind: 'solo'; note: string }
  | { kind: 'pct'; note: string; full: number }
  | { kind: 'cubes'; note: string; value: number; total: number; per: number; rows: number }
  | { kind: 'marks'; note: string; path: string; box: string }

/*
 * Porcentaje = cuadros de 100; cantidad chica = bloques; cantidad grande = una marca por unidad.
 * Lo que no se puede contar (año, moneda, decimal, más de 100 %) lleva solo una cota de plano.
 */
export function kpiArt(kpi: Kpi): KpiArt {
  const v = Number(kpi.value)
  const pre = String(kpi.prefix ?? '').trim()
  const suf = String(kpi.suffix ?? '').trim()
  const rule: KpiArt = { kind: 'solo', note: '' }
  if (suf.startsWith('%') && v >= 0 && v <= 100) return { kind: 'pct', note: 'Cada cuadro es 1\u00a0%', full: Math.floor(v) }
  if (!Number.isInteger(v) || v < 1 || v > 1e9 || !/^\+?$/.test(pre) || /^(%|k$|m$|mm$|mil|b$|bn|\/|:|x$)/i.test(suf) || isYear(kpi)) return rule
  const more = pre === '+' || suf === '+'
  if (v <= 24) {
    const total = v + (more ? 1 : 0)
    const per = total > 13 ? Math.ceil(total / 2) : total
    return { kind: 'cubes', note: more ? 'y sumando' : '', value: v, total, per, rows: Math.ceil(total / per) }
  }
  let unit = 1
  while (v / unit > 600) unit *= 10
  const marks = Math.floor(v / unit)
  const rows = Math.ceil(marks / Math.ceil(Math.sqrt(marks * 6)))
  const wide = Math.ceil(marks / rows)
  return {
    kind: 'marks',
    note: unit > 1 ? `Cada marca son ${unit.toLocaleString('es-PE')}` : 'Cada marca es 1',
    path: Array.from({ length: marks }, (_, i) => `M${Math.floor(i / rows)} ${rows - 1 - (i % rows)}h.68v.68h-.68z`).join(''),
    box: `0 0 ${wide - 0.32} ${rows - 0.32}`,
  }
}

/** Secundarias por página según el ancho. */
export const kpisPerPage = () =>
  ([[125, 7], [90, 6], [75, 5], [60, 4], [44, 3]] as const).find(([w]) => window.matchMedia(`(min-width:${w}rem)`).matches)?.[1] ?? 5

/** Las páginas se reparten parejas para que ninguna fila quede coja. */
export function chunkEven<T>(items: T[], per: number): T[][] {
  const pages = Math.ceil(items.length / per)
  const size = Math.floor(items.length / pages)
  const extra = items.length % pages
  let at = 0
  return Array.from({ length: pages }, (_, p) => items.slice(at, (at += size + (p < extra ? 1 : 0))))
}
