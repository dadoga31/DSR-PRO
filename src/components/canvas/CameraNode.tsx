import { Circle, Group, Line, Wedge } from 'react-konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import type { Device } from '@/types'
import { beginGesture, useEditorStore } from '@/store/useEditorStore'
import { DEVICE_SIZE } from '@/lib/constants'
import { angleDelta, angleOf, clamp, corridorPoints, degToRad, snap } from '@/lib/geometry'
import { IconImage } from './IconImage'
import { DeviceLabel } from './DeviceLabel'

interface Props {
  device: Device
  color: string
  selected: boolean
  draggable: boolean
  /** 1 / view.scale — mantiene handles y trazos a tamaño de pantalla constante. */
  invScale: number
  ppm: number
  snapEnabled: boolean
  gridPx: number
  onSelect: (id: string) => void
}

/**
 * Cámara CCTV con uno o varios campos de visión (FoV).
 *
 * Cada cono puede ser:
 *  · Abanico normal (Wedge): apertura + alcance divergente.
 *  · Modo pasillo: mini abanico de apertura + haz PARALELO hasta el alcance,
 *    para cubrir un pasillo sin tapar medio plano.
 *
 * El grupo se posiciona en el centro del dispositivo y NO rota; cada cono se
 * dibuja centrado en su propia `rotation`.
 */
export function CameraNode({
  device,
  color,
  selected,
  draggable,
  invScale,
  ppm,
  snapEnabled,
  gridPx,
  onSelect,
}: Props) {
  const updateDevice = useEditorStore((s) => s.updateDevice)
  const updateCone = useEditorStore((s) => s.updateCone)
  const showCones = useEditorStore((s) => s.showCones)
  const showLabels = useEditorStore((s) => s.showLabels)

  const cones = device.cones ?? []
  const size = DEVICE_SIZE * device.scale
  const primary = device.color ?? color // color de conos/etiqueta
  const glyph = device.iconColor ?? primary // color del icono (por defecto, el de la disciplina)

  // Los eventos de arrastre de los handles (hijos) BURBUJEAN hasta este grupo.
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
  const handleR = 6 * invScale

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
      {/* Conos de visión: relleno translúcido + contorno opaco opcional */}
      {showCones &&
        cones.map((c, i) => {
          if (c.hidden) return null
          const R = c.range * ppm
          const halfW = ((c.width ?? 2) / 2) * ppm
          const outlineW = (c.outlineWidth ?? 2) * invScale

          if (c.corridor) {
            const pts = corridorPoints(c.fov, R, halfW)
            return (
              <Group key={`cone-${i}`} rotation={c.rotation} listening={false}>
                <Line
                  points={pts}
                  closed
                  fill={primary}
                  opacity={c.opacity}
                  stroke={primary}
                  strokeWidth={stroke}
                  perfectDrawEnabled={false}
                />
                {c.outline && (
                  <Line points={pts} closed fillEnabled={false} stroke={primary} strokeWidth={outlineW} />
                )}
              </Group>
            )
          }

          const rotW = c.rotation - c.fov / 2
          return (
            <Group key={`cone-${i}`} listening={false}>
              <Wedge
                radius={R}
                angle={c.fov}
                rotation={rotW}
                fill={primary}
                opacity={c.opacity}
                stroke={primary}
                strokeWidth={stroke}
                perfectDrawEnabled={false}
              />
              {c.outline && (
                <Wedge
                  radius={R}
                  angle={c.fov}
                  rotation={rotW}
                  fillEnabled={false}
                  stroke={primary}
                  strokeWidth={outlineW}
                />
              )}
            </Group>
          )
        })}

      {/* Área de clic invisible (no ocupa espacio visual en el plano) */}
      <Circle radius={Math.max(size * 0.6, 14 * invScale)} fill="transparent" />
      <IconImage type={device.type} color={glyph} size={size} rotation={device.rotation} />

      {/* Etiqueta (nombre) — con halo y arrastrable */}
      {(showLabels || selected) && (
        <DeviceLabel device={device} color={primary} invScale={invScale} size={size} />
      )}

      {/* Selección + handles interactivos por cada cono */}
      {selected && (
        <>
          <Circle
            radius={size * 0.78}
            stroke="#4f8cff"
            strokeWidth={stroke}
            dash={[5 * invScale, 4 * invScale]}
            listening={false}
          />

          {showCones &&
            cones.map((c, i) => {
              if (c.hidden) return null
              const R = c.range * ppm
              const halfW = ((c.width ?? 2) / 2) * ppm
              const rotRad = degToRad(c.rotation)
              const dir = { x: Math.cos(rotRad), y: Math.sin(rotRad) }
              const perp = { x: -Math.sin(rotRad), y: Math.cos(rotRad) }

              // Mira (alcance + orientación) — al extremo del haz.
              const aim = { x: R * dir.x, y: R * dir.y }

              // Apertura — en modo pasillo, junto a la cámara (esquina del abanico).
              const hRad = degToRad(c.fov / 2)
              const apR = c.corridor
                ? Math.min(Math.sin(hRad) > 0.02 ? halfW / Math.sin(hRad) : R, R)
                : R
              const apA = degToRad(c.rotation + c.fov / 2)
              const aperture = { x: apR * Math.cos(apA), y: apR * Math.sin(apA) }

              // Ancho del pasillo — lateral del haz.
              const along = R * 0.55
              const widthHandle = {
                x: along * dir.x + halfW * perp.x,
                y: along * dir.y + halfW * perp.y,
              }

              const onAim = (e: KonvaEventObject<DragEvent>) => {
                e.cancelBubble = true
                const l = { x: e.target.x(), y: e.target.y() }
                updateCone(device.id, i, {
                  rotation: angleOf({ x: 0, y: 0 }, l),
                  range: clamp(Math.hypot(l.x, l.y) / ppm, 0.5, 300),
                })
              }
              const onAperture = (e: KonvaEventObject<DragEvent>) => {
                e.cancelBubble = true
                const l = { x: e.target.x(), y: e.target.y() }
                const ang = angleOf({ x: 0, y: 0 }, l)
                updateCone(device.id, i, {
                  fov: clamp(Math.abs(angleDelta(c.rotation, ang)) * 2, 10, 350),
                })
              }
              const onWidth = (e: KonvaEventObject<DragEvent>) => {
                e.cancelBubble = true
                const l = { x: e.target.x(), y: e.target.y() }
                const perpDist = Math.abs(l.x * perp.x + l.y * perp.y)
                updateCone(device.id, i, { width: clamp((2 * perpDist) / ppm, 0.2, 60) })
              }

              const handleProps = (onDrag: (e: KonvaEventObject<DragEvent>) => void, fill: string) => ({
                radius: handleR,
                fill,
                stroke: '#0b0d10',
                strokeWidth: 2 * invScale,
                draggable: true,
                onDragStart: (e: KonvaEventObject<DragEvent>) => {
                  e.cancelBubble = true
                  beginGesture()
                },
                onDragMove: onDrag,
                onDragEnd: (e: KonvaEventObject<DragEvent>) => (e.cancelBubble = true),
                onMouseDown: (e: KonvaEventObject<MouseEvent>) => (e.cancelBubble = true),
                onClick: (e: KonvaEventObject<MouseEvent>) => (e.cancelBubble = true),
              })

              return (
                <Group key={`handles-${i}`}>
                  {/* Contorno del cono activo */}
                  {c.corridor ? (
                    <Group rotation={c.rotation} listening={false}>
                      <Line
                        points={corridorPoints(c.fov, R, halfW)}
                        closed
                        stroke="#4f8cff"
                        strokeWidth={stroke}
                        dash={[6 * invScale, 4 * invScale]}
                        fillEnabled={false}
                      />
                    </Group>
                  ) : (
                    <Wedge
                      radius={R}
                      angle={c.fov}
                      rotation={c.rotation - c.fov / 2}
                      stroke="#4f8cff"
                      strokeWidth={stroke}
                      dash={[6 * invScale, 4 * invScale]}
                      fillEnabled={false}
                      listening={false}
                    />
                  )}

                  <Circle x={aim.x} y={aim.y} {...handleProps(onAim, '#4f8cff')} />
                  <Circle x={aperture.x} y={aperture.y} {...handleProps(onAperture, '#fbbf24')} />
                  {c.corridor && (
                    <Circle x={widthHandle.x} y={widthHandle.y} {...handleProps(onWidth, '#22d3ee')} />
                  )}
                </Group>
              )
            })}
        </>
      )}
    </Group>
  )
}
