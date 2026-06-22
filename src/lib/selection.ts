import type { Device, Shape, TextAnnotation } from '@/types'
import type { Point } from './geometry'
import { degToRad } from './geometry'
import { DEVICE_SIZE } from './constants'

export type Hit = { kind: 'device' | 'text' | 'shape'; id: string }

const distToSegment = (p: Point, a: Point, b: Point): number => {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

function pointInText(p: Point, t: TextAnnotation): boolean {
  // Lleva el punto al sistema local del texto (deshace la rotación).
  const rad = -degToRad(t.rotation)
  const dx = p.x - t.x
  const dy = p.y - t.y
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad)
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad)
  const lines = t.text.split('\n')
  const maxChars = Math.max(1, ...lines.map((l) => l.length))
  const w = maxChars * t.fontSize * 0.62
  const h = lines.length * t.fontSize * 1.25
  const pad = t.fontSize * 0.3
  return lx >= -pad && lx <= w + pad && ly >= -pad && ly <= h + pad
}

function pointInShape(p: Point, sh: Shape, tol: number): boolean {
  if (sh.kind === 'line' || sh.kind === 'arrow') {
    return distToSegment(p, { x: sh.x, y: sh.y }, { x: sh.x2, y: sh.y2 }) <= sh.strokeWidth / 2 + tol
  }
  const minX = Math.min(sh.x, sh.x2)
  const maxX = Math.max(sh.x, sh.x2)
  const minY = Math.min(sh.y, sh.y2)
  const maxY = Math.max(sh.y, sh.y2)

  if (sh.kind === 'rect') {
    const outer = p.x >= minX - tol && p.x <= maxX + tol && p.y >= minY - tol && p.y <= maxY + tol
    if (!outer) return false
    if (sh.fill) return true
    const band = sh.strokeWidth / 2 + tol
    const inner = p.x >= minX + band && p.x <= maxX - band && p.y >= minY + band && p.y <= maxY - band
    return !inner // solo el borde si no tiene relleno
  }

  // círculo / elipse
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const rx = Math.max((maxX - minX) / 2, 0.001)
  const ry = Math.max((maxY - minY) / 2, 0.001)
  const nd = Math.hypot((p.x - cx) / rx, (p.y - cy) / ry)
  const avgR = (rx + ry) / 2
  if (sh.fill) return nd <= 1 + tol / avgR
  return Math.abs(nd - 1) <= (sh.strokeWidth / 2 + tol) / avgR
}

/**
 * Devuelve todos los elementos cuyo área de clic contiene el punto, ordenados
 * de ARRIBA (lo que se ve encima) a ABAJO, respetando el apilado real:
 * textos › dispositivos › formas, y dentro de cada grupo, el último dibujado primero.
 */
export function itemsAt(
  p: Point,
  scale: number,
  devices: Device[],
  texts: TextAnnotation[],
  shapes: Shape[],
): Hit[] {
  const tol = 7 / scale // tolerancia de ~7 px de pantalla
  const out: Hit[] = []

  for (let i = texts.length - 1; i >= 0; i--) {
    if (pointInText(p, texts[i])) out.push({ kind: 'text', id: texts[i].id })
  }
  for (let i = devices.length - 1; i >= 0; i--) {
    const d = devices[i]
    const r = Math.max(DEVICE_SIZE * d.scale * 0.6, 14 / scale)
    if (Math.hypot(p.x - d.x, p.y - d.y) <= r) out.push({ kind: 'device', id: d.id })
  }
  for (let i = shapes.length - 1; i >= 0; i--) {
    if (pointInShape(p, shapes[i], tol)) out.push({ kind: 'shape', id: shapes[i].id })
  }
  return out
}
