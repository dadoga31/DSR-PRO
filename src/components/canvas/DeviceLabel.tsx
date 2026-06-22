import { Line, Text } from 'react-konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import type { Device } from '@/types'
import { beginGesture, useEditorStore } from '@/store/useEditorStore'

interface Props {
  device: Device
  color: string
  invScale: number
  /** Tamaño del icono (world) para la posición por defecto bajo él. */
  size: number
}

/**
 * Etiqueta (nombre) del dispositivo.
 *  · Halo blanco → legible sobre las líneas del plano.
 *  · Arrastrable → el usuario la separa para que no se pisen entre dispositivos.
 *    El offset se guarda en `device.labelX/labelY` (world, relativo al centro).
 */
export function DeviceLabel({ device, color, invScale, size }: Props) {
  const updateDevice = useEditorStore((s) => s.updateDevice)
  const font = 11 * invScale
  const width = 220 * invScale
  const x = device.labelX ?? 0
  const y = device.labelY ?? size / 2 + 6 * invScale

  // Línea guía: aparece solo cuando la etiqueta se aleja del icono.
  const moved =
    device.labelX !== undefined &&
    Math.hypot(x, y) > Math.max(size * 0.85, 26 * invScale)

  const onDragMove = (e: KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true
    updateDevice(device.id, { labelX: e.target.x(), labelY: e.target.y() })
  }

  return (
    <>
      {moved && (
        <Line
          points={[0, 0, x, y + font * 0.5]}
          stroke={color}
          strokeWidth={1 * invScale}
          opacity={0.55}
          listening={false}
        />
      )}
      <Text
        text={device.label}
        x={x}
        y={y}
        width={width}
        offsetX={width / 2}
        align="center"
        fontSize={font}
        fontStyle="bold"
        fill={color}
        stroke="#ffffff"
        strokeWidth={2.8 * invScale}
        fillAfterStrokeEnabled
        lineJoin="round"
        draggable
        onMouseDown={(e) => (e.cancelBubble = true)}
        onDragStart={(e) => {
          e.cancelBubble = true
          beginGesture()
        }}
        onDragMove={onDragMove}
        onDragEnd={(e) => (e.cancelBubble = true)}
      />
    </>
  )
}
