import { Circle, Group } from 'react-konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import type { Device } from '@/types'
import { beginGesture, useEditorStore } from '@/store/useEditorStore'
import { DEVICE_SIZE } from '@/lib/constants'
import { snap } from '@/lib/geometry'
import { IconImage } from './IconImage'
import { DeviceLabel } from './DeviceLabel'

interface Props {
  device: Device
  color: string
  selected: boolean
  draggable: boolean
  invScale: number
  snapEnabled: boolean
  gridPx: number
  onSelect: (id: string) => void
}

/** Dispositivo genérico (intrusión, incendios, accesos) con icono rotable. */
export function DeviceNode({
  device,
  color,
  selected,
  draggable,
  invScale,
  snapEnabled,
  gridPx,
  onSelect,
}: Props) {
  const updateDevice = useEditorStore((s) => s.updateDevice)
  const showLabels = useEditorStore((s) => s.showLabels)
  const size = DEVICE_SIZE * device.scale
  const primary = device.color ?? color
  const glyph = device.iconColor ?? primary // color del icono (por defecto, el de la disciplina)

  // El guard evita que arrastrar la etiqueta (hijo) mueva el dispositivo.
  const handleDragMove = (e: KonvaEventObject<DragEvent>) => {
    if (e.target !== e.currentTarget) return
    updateDevice(device.id, { x: e.target.x(), y: e.target.y() })
  }
  const handleDragEnd = (e: KonvaEventObject<DragEvent>) => {
    if (e.target !== e.currentTarget) return
    let nx = e.target.x()
    let ny = e.target.y()
    if (snapEnabled) {
      nx = snap(nx, gridPx)
      ny = snap(ny, gridPx)
    }
    updateDevice(device.id, { x: nx, y: ny })
  }

  const stroke = 1.4 * invScale

  return (
    <Group
      x={device.x}
      y={device.y}
      draggable={draggable}
      onMouseDown={() => onSelect(device.id)}
      onTap={() => onSelect(device.id)}
      onDragStart={beginGesture}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
    >
      {/* Área de clic invisible (no ocupa espacio visual en el plano) */}
      <Circle radius={Math.max(size * 0.6, 14 * invScale)} fill="transparent" />
      <IconImage type={device.type} color={glyph} size={size} rotation={device.rotation} />

      {(showLabels || selected) && (
        <DeviceLabel device={device} color={primary} invScale={invScale} size={size} />
      )}

      {selected && (
        <Circle
          radius={size * 0.78}
          stroke="#4f8cff"
          strokeWidth={stroke}
          dash={[5 * invScale, 4 * invScale]}
          listening={false}
        />
      )}
    </Group>
  )
}
