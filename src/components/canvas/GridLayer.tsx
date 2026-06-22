import { Layer, Line } from 'react-konva'
import type { ViewState } from '@/types'

interface Props {
  width: number
  height: number
  view: ViewState
  /** Tamaño de celda en world px (metros × pixelsPerMeter). */
  gridPx: number
  color?: string
}

/**
 * Rejilla técnica "infinita". Solo dibuja las líneas visibles en el viewport
 * actual, recalculadas a partir de la transformación de zoom/paneo. El grosor
 * se divide por la escala para mantener 1px aparente en cualquier nivel de zoom.
 */
export function GridLayer({ width, height, view, gridPx, color = '#2a2f3a' }: Props) {
  const { scale, x, y } = view

  // Si la rejilla queda demasiado densa en pantalla, se oculta para no saturar.
  if (gridPx * scale < 7) return <Layer listening={false} />

  const left = -x / scale
  const top = -y / scale
  const right = (width - x) / scale
  const bottom = (height - y) / scale

  const startX = Math.floor(left / gridPx) * gridPx
  const startY = Math.floor(top / gridPx) * gridPx
  const stroke = 1 / scale
  const lines: JSX.Element[] = []

  for (let gx = startX; gx <= right; gx += gridPx) {
    const major = Math.round(gx / gridPx) % 5 === 0
    lines.push(
      <Line
        key={`v${gx}`}
        points={[gx, top, gx, bottom]}
        stroke={color}
        strokeWidth={(major ? 1.5 : 1) * stroke}
        opacity={major ? 0.55 : 0.3}
      />,
    )
  }
  for (let gy = startY; gy <= bottom; gy += gridPx) {
    const major = Math.round(gy / gridPx) % 5 === 0
    lines.push(
      <Line
        key={`h${gy}`}
        points={[left, gy, right, gy]}
        stroke={color}
        strokeWidth={(major ? 1.5 : 1) * stroke}
        opacity={major ? 0.55 : 0.3}
      />,
    )
  }

  return <Layer listening={false}>{lines}</Layer>
}
