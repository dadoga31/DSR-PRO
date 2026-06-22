import { deviceSvg } from '@/lib/icons'
import type { DeviceType } from '@/types'

interface Props {
  type: DeviceType
  color: string
  size?: number
  className?: string
}

/**
 * Renderiza el icono SVG de un dispositivo como markup inline.
 * Se usa en la librería lateral, el panel de propiedades y la leyenda PDF.
 */
export function DeviceGlyph({ type, color, size = 28, className }: Props) {
  return (
    <span
      className={className}
      style={{ display: 'inline-flex', width: size, height: size, lineHeight: 0 }}
      // El SVG es generado por nosotros a partir de un registro estático: seguro.
      dangerouslySetInnerHTML={{ __html: deviceSvg(type, color, size) }}
    />
  )
}
