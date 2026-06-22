import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Copy,
  Eye,
  EyeOff,
  Italic,
  Plus,
  Trash2,
  Underline,
} from 'lucide-react'
import { beginGesture, useEditorStore } from '@/store/useEditorStore'
import { CATALOG_BY_TYPE } from '@/data/catalog'
import { CATEGORY_LABEL } from '@/lib/constants'
import { DeviceGlyph } from '@/components/icons/DeviceGlyph'
import type { Shape, TextAnnotation } from '@/types'

export function PropertiesPanel() {
  const devices = useEditorStore((s) => s.devices)
  const selectedId = useEditorStore((s) => s.selectedId)
  const layers = useEditorStore((s) => s.layers)
  const updateDevice = useEditorStore((s) => s.updateDevice)
  const updateCone = useEditorStore((s) => s.updateCone)
  const addCone = useEditorStore((s) => s.addCone)
  const removeCone = useEditorStore((s) => s.removeCone)
  const removeDevice = useEditorStore((s) => s.removeDevice)
  const duplicateDevice = useEditorStore((s) => s.duplicateDevice)

  const texts = useEditorStore((s) => s.texts)
  const selectedTextId = useEditorStore((s) => s.selectedTextId)
  const updateText = useEditorStore((s) => s.updateText)
  const removeText = useEditorStore((s) => s.removeText)

  const shapes = useEditorStore((s) => s.shapes)
  const selectedShapeId = useEditorStore((s) => s.selectedShapeId)
  const updateShape = useEditorStore((s) => s.updateShape)
  const removeShape = useEditorStore((s) => s.removeShape)

  const titleBlock = useEditorStore((s) => s.titleBlock)
  const setTitleBlock = useEditorStore((s) => s.setTitleBlock)
  const ppm = useEditorStore((s) => s.pixelsPerMeter)
  const setCalibration = useEditorStore((s) => s.setCalibration)
  const gridMeters = useEditorStore((s) => s.gridMeters)
  const setGridMeters = useEditorStore((s) => s.setGridMeters)

  const device = devices.find((d) => d.id === selectedId)
  const note = texts.find((t) => t.id === selectedTextId)
  const shape = shapes.find((s) => s.id === selectedShapeId)
  const color = device ? layers.find((l) => l.id === device.layer)?.color ?? '#fff' : '#fff'

  return (
    <section className="scrollbar-thin flex-1 overflow-y-auto">
      <div className="px-3 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          {device ? 'Propiedades' : note ? 'Texto' : shape ? 'Forma' : 'Proyecto'}
        </h2>
      </div>

      {device ? (
        <div className="space-y-4 px-3 pb-6">
          {/* Cabecera del dispositivo */}
          <div className="flex items-center gap-2.5 rounded-md border border-line bg-panelHi/40 p-2.5">
            <DeviceGlyph type={device.type} color={color} size={30} />
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-zinc-100">{device.label}</div>
              <div className="text-[10px] text-zinc-500">
                {CATEGORY_LABEL[device.category]} · {CATALOG_BY_TYPE[device.type].label}
              </div>
            </div>
          </div>

          <TextField
            label="Etiqueta"
            value={device.label}
            onChange={(v) => updateDevice(device.id, { label: v })}
          />

          <RangeField
            label="Rotación del icono"
            value={device.rotation}
            min={0}
            max={359}
            step={1}
            unit="°"
            onChange={(v) => updateDevice(device.id, { rotation: v })}
          />

          <RangeField
            label="Escala"
            value={device.scale}
            min={0.5}
            max={3}
            step={0.1}
            unit="×"
            onChange={(v) => updateDevice(device.id, { scale: v })}
          />

          {/* Apariencia: colores por dispositivo */}
          <div className="space-y-3 rounded-md border border-line bg-panelHi/30 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
              Apariencia
            </div>
            <ColorField
              label="Color del icono"
              value={device.iconColor ?? device.color ?? color}
              isAuto={device.iconColor === undefined}
              onChange={(v) => updateDevice(device.id, { iconColor: v })}
              onAuto={() => updateDevice(device.id, { iconColor: undefined })}
            />
            <ColorField
              label={device.cones ? 'Color del cono' : 'Color del símbolo'}
              value={device.color ?? color}
              isAuto={device.color === undefined}
              onChange={(v) => updateDevice(device.id, { color: v })}
              onAuto={() => updateDevice(device.id, { color: undefined })}
            />
          </div>

          {/* Campos de visión (uno o varios conos) */}
          {device.cones && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-400/80">
                  Campos de visión · {device.cones.length}
                </div>
                {device.cones.length < 4 && (
                  <button
                    onClick={() => addCone(device.id)}
                    className="flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <Plus size={12} /> Añadir cono
                  </button>
                )}
              </div>

              {device.cones.map((c, i) => (
                <div key={i} className="space-y-3 rounded-md border border-line bg-panelHi/30 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-zinc-300">
                      Cono {i + 1}
                      {c.hidden && <span className="ml-1 font-normal text-zinc-500">· oculto</span>}
                    </span>
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => updateCone(device.id, i, { hidden: !c.hidden })}
                        title={c.hidden ? 'Mostrar cono' : 'Ocultar cono'}
                        className="grid h-5 w-5 place-items-center rounded text-zinc-400 hover:bg-panelHi hover:text-zinc-200"
                      >
                        {c.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                      {device.cones!.length > 1 && (
                        <button
                          onClick={() => removeCone(device.id, i)}
                          title="Eliminar este cono"
                          className="grid h-5 w-5 place-items-center rounded text-zinc-500 hover:bg-red-500/15 hover:text-red-300"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                  <RangeField
                    label="Orientación"
                    value={c.rotation}
                    min={0}
                    max={359}
                    step={1}
                    unit="°"
                    onChange={(v) => updateCone(device.id, i, { rotation: v })}
                  />
                  <RangeField
                    label="Apertura (FoV)"
                    value={c.fov}
                    min={10}
                    max={350}
                    step={1}
                    unit="°"
                    onChange={(v) => updateCone(device.id, i, { fov: v })}
                  />
                  <RangeField
                    label="Alcance"
                    value={c.range}
                    min={1}
                    max={120}
                    step={1}
                    unit=" m"
                    onChange={(v) => updateCone(device.id, i, { range: v })}
                  />
                  <RangeField
                    label="Opacidad"
                    value={c.opacity}
                    min={0.04}
                    max={0.6}
                    step={0.02}
                    format={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => updateCone(device.id, i, { opacity: v })}
                  />
                  <div className="flex items-center justify-between pt-0.5">
                    <label className="text-[11px] text-zinc-400">Modo pasillo</label>
                    <Toggle
                      checked={!!c.corridor}
                      onChange={() => updateCone(device.id, i, { corridor: !c.corridor })}
                    />
                  </div>
                  {c.corridor && (
                    <RangeField
                      label="Ancho del pasillo"
                      value={c.width ?? 2}
                      min={0.5}
                      max={20}
                      step={0.5}
                      unit=" m"
                      onChange={(v) => updateCone(device.id, i, { width: v })}
                    />
                  )}
                  <div className="flex items-center justify-between pt-0.5">
                    <label className="text-[11px] text-zinc-400">Línea de contorno</label>
                    <Toggle
                      checked={!!c.outline}
                      onChange={() => updateCone(device.id, i, { outline: !c.outline })}
                    />
                  </div>
                  {c.outline && (
                    <RangeField
                      label="Grosor del contorno"
                      value={c.outlineWidth ?? 2}
                      min={1}
                      max={6}
                      step={0.5}
                      unit=" px"
                      onChange={(v) => updateCone(device.id, i, { outlineWidth: v })}
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Acciones */}
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => duplicateDevice(device.id)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-line bg-panelHi px-2 py-1.5 text-xs text-zinc-200 hover:border-zinc-600"
            >
              <Copy size={14} /> Duplicar
            </button>
            <button
              onClick={() => removeDevice(device.id)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
            >
              <Trash2 size={14} /> Eliminar
            </button>
          </div>
        </div>
      ) : note ? (
        <TextAnnotationEditor
          note={note}
          onChange={(patch) => updateText(note.id, patch)}
          onDelete={() => removeText(note.id)}
        />
      ) : shape ? (
        <ShapeEditor
          shape={shape}
          onChange={(patch) => updateShape(shape.id, patch)}
          onDelete={() => removeShape(shape.id)}
        />
      ) : (
        <div className="space-y-4 px-3 pb-6">
          <TextField
            label="Nombre del proyecto"
            value={titleBlock.projectName}
            onChange={(v) => setTitleBlock({ projectName: v })}
          />
          <TextField
            label="Autor / Ingeniero"
            value={titleBlock.author}
            onChange={(v) => setTitleBlock({ author: v })}
            placeholder="Tu nombre"
          />
          <TextField
            label="Referencia"
            value={titleBlock.reference}
            onChange={(v) => setTitleBlock({ reference: v })}
          />
          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Notas</label>
            <textarea
              value={titleBlock.notes}
              onChange={(e) => setTitleBlock({ notes: e.target.value })}
              rows={3}
              placeholder="Observaciones para el cajetín…"
              className="w-full resize-none rounded-md border border-line bg-panelHi/40 px-2 py-1.5 text-xs text-zinc-200 outline-none focus:border-accent/60"
            />
          </div>

          <div className="rounded-md border border-line bg-panelHi/30 p-3">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
              Calibración
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-300">
              <span className="text-zinc-500">Escala actual</span>
              <span className="font-mono text-accent">{ppm.toFixed(1)} px/m</span>
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-zinc-500">
              Usa la herramienta <span className="text-zinc-300">Calibrar (M)</span> para fijar
              la escala real trazando una distancia conocida sobre el plano.
            </p>
            <div className="mt-2">
              <NumberField
                label="px por metro"
                value={ppm}
                step={0.5}
                onChange={(v) => setCalibration(v)}
              />
            </div>
            <div className="mt-2">
              <NumberField
                label="Rejilla (metros/celda)"
                value={gridMeters}
                step={0.5}
                onChange={(v) => setGridMeters(v)}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

/* ── Editor de anotación de texto ────────────────────────── */

function FmtToggle({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean
  onClick: () => void
  title: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`grid h-7 w-7 place-items-center rounded transition ${
        active ? 'bg-accent text-white' : 'text-zinc-400 hover:bg-panelHi hover:text-zinc-200'
      }`}
    >
      {children}
    </button>
  )
}

function TextAnnotationEditor({
  note,
  onChange,
  onDelete,
}: {
  note: TextAnnotation
  onChange: (patch: Partial<TextAnnotation>) => void
  onDelete: () => void
}) {
  return (
    <div className="space-y-4 px-3 pb-6">
      <div>
        <label className="mb-1 block text-[11px] text-zinc-400">Contenido</label>
        <textarea
          value={note.text}
          onChange={(e) => onChange({ text: e.target.value })}
          rows={3}
          autoFocus
          className="w-full resize-none rounded-md border border-line bg-panelHi/40 px-2 py-1.5 text-xs text-zinc-200 outline-none focus:border-accent/60"
        />
      </div>

      {/* Formato */}
      <div>
        <label className="mb-1 block text-[11px] text-zinc-400">Formato</label>
        <div className="flex items-center gap-1">
          <FmtToggle active={!!note.bold} onClick={() => onChange({ bold: !note.bold })} title="Negrita">
            <Bold size={14} />
          </FmtToggle>
          <FmtToggle active={!!note.italic} onClick={() => onChange({ italic: !note.italic })} title="Cursiva">
            <Italic size={14} />
          </FmtToggle>
          <FmtToggle
            active={!!note.underline}
            onClick={() => onChange({ underline: !note.underline })}
            title="Subrayado"
          >
            <Underline size={14} />
          </FmtToggle>
          <div className="mx-1 h-5 w-px bg-line" />
          <FmtToggle
            active={(note.align ?? 'left') === 'left'}
            onClick={() => onChange({ align: 'left' })}
            title="Alinear a la izquierda"
          >
            <AlignLeft size={14} />
          </FmtToggle>
          <FmtToggle active={note.align === 'center'} onClick={() => onChange({ align: 'center' })} title="Centrar">
            <AlignCenter size={14} />
          </FmtToggle>
          <FmtToggle active={note.align === 'right'} onClick={() => onChange({ align: 'right' })} title="Alinear a la derecha">
            <AlignRight size={14} />
          </FmtToggle>
        </div>
      </div>

      {/* Fuente */}
      <div className="flex items-center justify-between">
        <label className="text-[11px] text-zinc-400">Fuente</label>
        <select
          value={note.font ?? 'sans'}
          onChange={(e) => onChange({ font: e.target.value as TextAnnotation['font'] })}
          className="rounded-md border border-line bg-panelHi/40 px-2 py-1 text-xs text-zinc-200 outline-none focus:border-accent/60"
        >
          <option value="sans">Sans</option>
          <option value="serif">Serif</option>
          <option value="mono">Mono</option>
        </select>
      </div>

      <RangeField
        label="Tamaño"
        value={note.fontSize}
        min={8}
        max={96}
        step={1}
        unit=" px"
        onChange={(v) => onChange({ fontSize: v })}
      />
      <RangeField
        label="Rotación"
        value={note.rotation}
        min={0}
        max={359}
        step={1}
        unit="°"
        onChange={(v) => onChange({ rotation: v })}
      />
      <ColorField label="Color" value={note.color} onChange={(v) => onChange({ color: v })} />
      <button
        onClick={onDelete}
        className="flex w-full items-center justify-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
      >
        <Trash2 size={14} /> Eliminar texto
      </button>
    </div>
  )
}

/* ── Editor de forma de dibujo ───────────────────────────── */

const SHAPE_LABEL: Record<Shape['kind'], string> = {
  line: 'Línea',
  arrow: 'Flecha',
  rect: 'Rectángulo',
  circle: 'Círculo',
}

function ShapeEditor({
  shape,
  onChange,
  onDelete,
}: {
  shape: Shape
  onChange: (patch: Partial<Shape>) => void
  onDelete: () => void
}) {
  const closed = shape.kind === 'rect' || shape.kind === 'circle'
  return (
    <div className="space-y-4 px-3 pb-6">
      <div className="rounded-md border border-line bg-panelHi/40 p-2.5 text-sm font-medium text-zinc-200">
        {SHAPE_LABEL[shape.kind]}
      </div>
      <ColorField label="Color del trazo" value={shape.stroke} onChange={(v) => onChange({ stroke: v })} />
      <RangeField
        label="Grosor"
        value={shape.strokeWidth}
        min={1}
        max={14}
        step={0.5}
        unit=" px"
        onChange={(v) => onChange({ strokeWidth: v })}
      />
      <div className="flex items-center justify-between pt-0.5">
        <label className="text-[11px] text-zinc-400">Trazo discontinuo</label>
        <Toggle checked={!!shape.dash} onChange={() => onChange({ dash: !shape.dash })} />
      </div>
      {closed && (
        <>
          <div className="flex items-center justify-between pt-0.5">
            <label className="text-[11px] text-zinc-400">Relleno</label>
            <Toggle
              checked={!!shape.fill}
              onChange={() => onChange({ fill: shape.fill ? undefined : shape.stroke })}
            />
          </div>
          {shape.fill && (
            <ColorField label="Color de relleno" value={shape.fill} onChange={(v) => onChange({ fill: v })} />
          )}
        </>
      )}
      <button
        onClick={onDelete}
        className="flex w-full items-center justify-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
      >
        <Trash2 size={14} /> Eliminar forma
      </button>
    </div>
  )
}

/* ── Controles reutilizables ─────────────────────────────── */

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative h-4 w-7 shrink-0 rounded-full transition ${
        checked ? 'bg-accent' : 'bg-zinc-600'
      }`}
    >
      <span
        className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${
          checked ? 'left-3.5' : 'left-0.5'
        }`}
      />
    </button>
  )
}

const SWATCHES = [
  '#f8fafc', '#94a3b8', '#0b0d10', '#34d399', '#22d3ee', '#38bdf8', '#4f8cff',
  '#a855f7', '#c084fc', '#f472b6', '#f87171', '#fb923c', '#fbbf24', '#a3e635',
]

function ColorField({
  label,
  value,
  isAuto,
  onChange,
  onAuto,
}: {
  label: string
  value: string
  isAuto?: boolean
  onChange: (v: string) => void
  onAuto?: () => void
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-[11px] text-zinc-400">{label}</label>
        {onAuto && (
          <button
            onClick={onAuto}
            title="Heredar el color de la capa"
            className={`rounded px-1.5 py-0.5 text-[10px] transition ${
              isAuto ? 'bg-accent/20 text-accent' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            Auto
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          title="Color personalizado"
          className="h-7 w-8 shrink-0 cursor-pointer rounded border border-line bg-panelHi p-0.5"
        />
        <div className="flex flex-wrap gap-1">
          {SWATCHES.map((c) => (
            <button
              key={c}
              onClick={() => onChange(c)}
              style={{ background: c }}
              title={c}
              className={`h-5 w-5 rounded transition ${
                value.toLowerCase() === c.toLowerCase()
                  ? 'ring-2 ring-white'
                  : 'ring-1 ring-black/40 hover:ring-zinc-400'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div>
      <label className="mb-1 block text-[11px] text-zinc-400">{label}</label>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-line bg-panelHi/40 px-2 py-1.5 text-xs text-zinc-200 outline-none focus:border-accent/60"
      />
    </div>
  )
}

function NumberField({
  label,
  value,
  step,
  onChange,
}: {
  label: string
  value: number
  step: number
  onChange: (v: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <label className="text-[11px] text-zinc-400">{label}</label>
      <input
        type="number"
        value={Number(value.toFixed(2))}
        step={step}
        onChange={(e) => {
          const v = parseFloat(e.target.value)
          if (!Number.isNaN(v)) onChange(v)
        }}
        className="w-24 rounded-md border border-line bg-panelHi/40 px-2 py-1 text-right font-mono text-xs text-zinc-200 outline-none focus:border-accent/60"
      />
    </div>
  )
}

function RangeField({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  format,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  format?: (v: number) => string
  onChange: (v: number) => void
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label className="text-[11px] text-zinc-400">{label}</label>
        <span className="font-mono text-[11px] text-zinc-300">
          {format ? format(value) : `${Number(value.toFixed(2))}${unit}`}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onPointerDown={beginGesture}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-accent"
      />
    </div>
  )
}
