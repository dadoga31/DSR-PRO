import type { BackgroundImage } from '@/types'

/**
 * Presupuesto máximo (en caracteres ≈ bytes) para el data-URL de la imagen de
 * fondo. Firestore limita cada documento a 1 MiB; el resto del plano y un margen
 * de seguridad ocupan lo demás. Si la imagen original cabe, se conserva intacta
 * (máxima nitidez); si no, se reescala/recomprime automáticamente.
 */
const MAX_DATAURL_CHARS = 780 * 1024

/** Escalones de dimensión máxima (px) que se prueban al reescalar. */
const STEPS = [3200, 2600, 2200, 1800, 1500, 1200, 1000]

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error ?? new Error('No se pudo leer el archivo.'))
    r.readAsDataURL(file)
  })
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('No se pudo cargar la imagen.'))
    img.src = src
  })
}

/** Reescala la imagen a `maxDim` (lado más largo) y la codifica como JPEG. */
function encodeScaled(img: HTMLImageElement, w: number, h: number, maxDim: number, quality: number) {
  const scale = Math.min(1, maxDim / Math.max(w, h))
  const cw = Math.max(1, Math.round(w * scale))
  const ch = Math.max(1, Math.round(h * scale))
  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(img, 0, 0, cw, ch)
  return canvas.toDataURL('image/jpeg', quality)
}

/**
 * Carga una imagen de fondo desde un archivo. Si supera el presupuesto para
 * Firestore, la reescala/recomprime progresivamente conservando la mayor
 * nitidez posible. Las dimensiones (`width`/`height`) que devuelve son siempre
 * las ORIGINALES, para no alterar la escala/calibración del plano: solo cambia
 * la resolución del mapa de bits subyacente.
 */
export async function loadBackgroundFromFile(file: File): Promise<BackgroundImage> {
  const original = await readAsDataURL(file)
  const img = await loadImage(original)
  const width = img.naturalWidth || img.width
  const height = img.naturalHeight || img.height

  // Si ya cabe, se conserva el original tal cual (máxima fidelidad: PNG nítido).
  if (original.length <= MAX_DATAURL_CHARS) {
    return { src: original, width, height, opacity: 1 }
  }

  // Si no, se reescala hacia abajo hasta entrar en el presupuesto.
  for (const maxDim of STEPS) {
    const out = encodeScaled(img, width, height, maxDim, 0.82)
    if (out && out.length <= MAX_DATAURL_CHARS) {
      return { src: out, width, height, opacity: 1 }
    }
  }

  // Último recurso: la versión más pequeña y comprimida posible.
  const fallback = encodeScaled(img, width, height, 1000, 0.7) ?? original
  return { src: fallback, width, height, opacity: 1 }
}
