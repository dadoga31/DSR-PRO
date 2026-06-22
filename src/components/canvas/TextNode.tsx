import { Group, Rect, Text } from 'react-konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import type { TextAnnotation } from '@/types'
import { beginGesture, useEditorStore } from '@/store/useEditorStore'

interface Props {
  note: TextAnnotation
  selected: boolean
  draggable: boolean
  invScale: number
  onSelect: (id: string) => void
}

const FONT_FAMILY: Record<NonNullable<TextAnnotation['font']>, string> = {
  sans: 'Helvetica, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "Courier New", monospace',
}

/** Anotación de texto libre sobre el plano (texto plano, tamaño en world px). */
export function TextNode({ note, selected, draggable, invScale, onSelect }: Props) {
  const updateText = useEditorStore((s) => s.updateText)

  const onDragMove = (e: KonvaEventObject<DragEvent>) => {
    updateText(note.id, { x: e.target.x(), y: e.target.y() })
  }

  const fontStyle = `${note.italic ? 'italic ' : ''}${note.bold ? 'bold' : ''}`.trim() || 'normal'

  // Dimensiones aproximadas para el marco de selección.
  const lines = note.text.split('\n')
  const maxChars = Math.max(1, ...lines.map((l) => l.length))
  const w = maxChars * note.fontSize * 0.62
  const h = lines.length * note.fontSize * 1.25

  return (
    <Group
      x={note.x}
      y={note.y}
      rotation={note.rotation}
      draggable={draggable}
      onMouseDown={() => onSelect(note.id)}
      onTap={() => onSelect(note.id)}
      onDragStart={beginGesture}
      onDragMove={onDragMove}
    >
      <Text
        text={note.text}
        fontSize={note.fontSize}
        fontStyle={fontStyle}
        fontFamily={FONT_FAMILY[note.font ?? 'sans']}
        textDecoration={note.underline ? 'underline' : ''}
        align={note.align ?? 'left'}
        fill={note.color}
      />
      {selected && (
        <Rect
          x={-4 * invScale}
          y={-3 * invScale}
          width={w + 8 * invScale}
          height={h + 6 * invScale}
          stroke="#4f8cff"
          strokeWidth={1.4 * invScale}
          dash={[5 * invScale, 4 * invScale]}
          listening={false}
        />
      )}
    </Group>
  )
}
