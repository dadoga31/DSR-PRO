import { Arrow, Circle, Ellipse, Group, Line, Rect } from 'react-konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import type { Shape } from '@/types'
import { beginGesture, useEditorStore } from '@/store/useEditorStore'

function hexToRgba(hex: string, a: number): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${a})`
}

/** Renderiza solo la geometría de una forma (reutilizado para la previsualización). */
export function ShapeGeom({
  shape,
  invScale,
  listening = false,
}: {
  shape: Omit<Shape, 'id'>
  invScale: number
  listening?: boolean
}) {
  const { kind, x, y, x2, y2, stroke, strokeWidth, fill, dash } = shape
  const dashArr = dash ? [strokeWidth * 3, strokeWidth * 2] : undefined
  const common = {
    stroke,
    strokeWidth,
    dash: dashArr,
    listening,
    hitStrokeWidth: Math.max(strokeWidth, 10 * invScale),
    perfectDrawEnabled: false,
  }

  if (kind === 'line') return <Line points={[x, y, x2, y2]} lineCap="round" {...common} />
  if (kind === 'arrow') {
    const head = Math.max(strokeWidth * 3.5, 9 * invScale)
    return <Arrow points={[x, y, x2, y2]} fill={stroke} pointerLength={head} pointerWidth={head} {...common} />
  }

  const minX = Math.min(x, x2)
  const minY = Math.min(y, y2)
  const w = Math.abs(x2 - x)
  const h = Math.abs(y2 - y)
  const fillColor = fill ? hexToRgba(fill, 0.25) : undefined
  if (kind === 'rect') {
    return <Rect x={minX} y={minY} width={w} height={h} fill={fillColor} {...common} />
  }
  return <Ellipse x={(x + x2) / 2} y={(y + y2) / 2} radiusX={w / 2} radiusY={h / 2} fill={fillColor} {...common} />
}

interface Props {
  shape: Shape
  selected: boolean
  draggable: boolean
  invScale: number
  onSelect: (id: string) => void
}

/** Forma de dibujo: cuerpo seleccionable/arrastrable + 2 manipuladores de extremo. */
export function ShapeNode({ shape, selected, draggable, invScale, onSelect }: Props) {
  const updateShape = useEditorStore((s) => s.updateShape)
  const handleR = 6 * invScale

  // Mover toda la forma: el grupo se arrastra; al soltar, horneamos el offset
  // en los puntos y reseteamos el grupo a (0,0).
  const onGroupDragEnd = (e: KonvaEventObject<DragEvent>) => {
    if (e.target !== e.currentTarget) return
    const g = e.target
    const dx = g.x()
    const dy = g.y()
    g.position({ x: 0, y: 0 })
    updateShape(shape.id, {
      x: shape.x + dx,
      y: shape.y + dy,
      x2: shape.x2 + dx,
      y2: shape.y2 + dy,
    })
  }

  const endpoint = (px: number, py: number, onDrag: (e: KonvaEventObject<DragEvent>) => void) => (
    <Circle
      x={px}
      y={py}
      radius={handleR}
      fill="#4f8cff"
      stroke="#0b0d10"
      strokeWidth={2 * invScale}
      draggable
      onMouseDown={(e) => (e.cancelBubble = true)}
      onClick={(e) => (e.cancelBubble = true)}
      onDragStart={(e) => {
        e.cancelBubble = true
        beginGesture()
      }}
      onDragMove={onDrag}
      onDragEnd={(e) => (e.cancelBubble = true)}
    />
  )

  return (
    <Group
      x={0}
      y={0}
      draggable={draggable}
      onMouseDown={() => onSelect(shape.id)}
      onTap={() => onSelect(shape.id)}
      onDragStart={beginGesture}
      onDragEnd={onGroupDragEnd}
    >
      <ShapeGeom shape={shape} invScale={invScale} listening />
      {selected && (
        <>
          {endpoint(shape.x, shape.y, (e) => {
            e.cancelBubble = true
            updateShape(shape.id, { x: e.target.x(), y: e.target.y() })
          })}
          {endpoint(shape.x2, shape.y2, (e) => {
            e.cancelBubble = true
            updateShape(shape.id, { x2: e.target.x(), y2: e.target.y() })
          })}
        </>
      )}
    </Group>
  )
}
