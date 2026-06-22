import { Group, Image as KonvaImage } from 'react-konva'
import { useImage } from '@/hooks/useImage'
import { deviceSvgDataUrl } from '@/lib/icons'
import type { DeviceType } from '@/types'

interface Props {
  type: DeviceType
  color: string
  size: number
  rotation: number
}

/**
 * Renderiza el icono de un dispositivo sobre el lienzo de Konva.
 * Se rasteriza el SVG a 96px y se reescala para mantener nitidez en zoom.
 * El icono rota sobre su propio centro; la posición la fija el grupo padre.
 */
export function IconImage({ type, color, size, rotation }: Props) {
  const img = useImage(deviceSvgDataUrl(type, color, 96))
  return (
    <Group rotation={rotation} listening={false}>
      <KonvaImage
        image={img}
        width={size}
        height={size}
        x={-size / 2}
        y={-size / 2}
      />
    </Group>
  )
}
