/** Utilidades geométricas puras (sin dependencias de React/Konva). */

export interface Point {
  x: number
  y: number
}

export const degToRad = (deg: number): number => (deg * Math.PI) / 180
export const radToDeg = (rad: number): number => (rad * 180) / Math.PI

/** Limita un valor a un rango cerrado. */
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)

/** Redondea un valor al múltiplo de `step` más cercano (snap-to-grid). */
export const snap = (value: number, step: number): number =>
  step > 0 ? Math.round(value / step) * step : value

/** Distancia euclídea entre dos puntos. */
export const distance = (a: Point, b: Point): number =>
  Math.hypot(b.x - a.x, b.y - a.y)

/** Normaliza un ángulo a [0, 360). */
export const normalizeDeg = (deg: number): number => ((deg % 360) + 360) % 360

/**
 * Ángulo en grados (0–360) del vector que va de `center` a `point`.
 * 0° = derecha (+X), 90° = abajo (+Y, sistema de pantalla).
 */
export const angleOf = (center: Point, point: Point): number =>
  normalizeDeg(radToDeg(Math.atan2(point.y - center.y, point.x - center.x)))

/** Diferencia angular mínima con signo entre dos ángulos (−180, 180]. */
export const angleDelta = (from: number, to: number): number => {
  let d = normalizeDeg(to - from)
  if (d > 180) d -= 360
  return d
}

/** Formatea metros con una precisión legible. */
export const formatMeters = (m: number): string =>
  `${m.toFixed(m < 10 ? 1 : 0)} m`

/** Convierte una posición local de un nodo a coordenadas polares (r, θ). */
export const toPolar = (local: Point): { r: number; deg: number } => ({
  r: Math.hypot(local.x, local.y),
  deg: normalizeDeg(radToDeg(Math.atan2(local.y, local.x))),
})

/**
 * Polígono de cobertura "pasillo" (eje +X, ápice en el origen):
 * un abanico de apertura `fovDeg` que se abre hasta `halfW` (semiancho) y a
 * partir de ahí continúa PARALELO hasta `R`. Todo en px. Devuelve la lista
 * plana de puntos [x0,y0, x1,y1, …] lista para una Line cerrada de Konva.
 */
export const corridorPoints = (fovDeg: number, R: number, halfW: number): number[] => {
  const tan = Math.tan(degToRad(fovDeg / 2))
  const d = tan > 0.001 ? halfW / tan : R // distancia donde el abanico alcanza el ancho
  if (d >= R) {
    const wAtR = R * tan // el haz no llega a ensancharse: abanico simple
    return [0, 0, R, wAtR, R, -wAtR]
  }
  return [0, 0, d, halfW, R, halfW, R, -halfW, d, -halfW]
}
