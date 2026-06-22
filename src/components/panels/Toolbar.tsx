import { useRef, useState } from 'react'
import {
  ArrowLeft,
  Circle,
  FileDown,
  Grid3x3,
  Hand,
  ImagePlus,
  Loader2,
  Magnet,
  MousePointer2,
  MoveUpRight,
  Radar,
  Redo2,
  RotateCcw,
  Ruler,
  Slash,
  Spline,
  Square,
  Tag,
  Type,
  Undo2,
} from 'lucide-react'
import {
  redo,
  undo,
  useCanRedo,
  useCanUndo,
  useEditorStore,
} from '@/store/useEditorStore'
import { useLibraryStore } from '@/store/useLibraryStore'
import { APP_NAME } from '@/lib/constants'
import { loadBackgroundFromFile } from '@/lib/image'
import { exportProjectToPdf } from '@/lib/pdfExport'
import type { Tool } from '@/types'

const TOOLS: { id: Tool; icon: typeof Hand; label: string; key: string }[] = [
  { id: 'select', icon: MousePointer2, label: 'Seleccionar', key: 'V' },
  { id: 'pan', icon: Hand, label: 'Mover lienzo', key: 'H' },
  { id: 'measure', icon: Ruler, label: 'Calibrar / Medir', key: 'M' },
  { id: 'wire', icon: Spline, label: 'Cableado', key: 'L' },
  { id: 'text', icon: Type, label: 'Insertar texto', key: 'T' },
]

const SHAPE_TOOLS: { id: Tool; icon: typeof Hand; label: string }[] = [
  { id: 'shape-line', icon: Slash, label: 'Línea' },
  { id: 'shape-arrow', icon: MoveUpRight, label: 'Flecha' },
  { id: 'shape-rect', icon: Square, label: 'Rectángulo' },
  { id: 'shape-circle', icon: Circle, label: 'Círculo' },
]

export function Toolbar() {
  const tool = useEditorStore((s) => s.tool)
  const setTool = useEditorStore((s) => s.setTool)
  const snapEnabled = useEditorStore((s) => s.snapEnabled)
  const toggleSnap = useEditorStore((s) => s.toggleSnap)
  const showGrid = useEditorStore((s) => s.showGrid)
  const toggleGrid = useEditorStore((s) => s.toggleGrid)
  const showCones = useEditorStore((s) => s.showCones)
  const toggleCones = useEditorStore((s) => s.toggleCones)
  const showLabels = useEditorStore((s) => s.showLabels)
  const toggleLabels = useEditorStore((s) => s.toggleLabels)
  const setBackground = useEditorStore((s) => s.setBackground)
  const resetProject = useEditorStore((s) => s.resetProject)

  const canUndo = useCanUndo()
  const canRedo = useCanRedo()
  const closePlan = useLibraryStore((s) => s.closePlan)
  const planName = useLibraryStore((s) => s.plans.find((p) => p.id === s.currentPlanId)?.name)

  const fileRef = useRef<HTMLInputElement>(null)
  const [exporting, setExporting] = useState(false)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setBackground(await loadBackgroundFromFile(file))
    } catch (err) {
      console.error('[fondo] carga:', err)
      window.alert('No se pudo cargar la imagen.')
    }
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await exportProjectToPdf()
    } finally {
      setExporting(false)
    }
  }

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-panel px-3">
      {/* Volver al gestor + plano actual */}
      <button
        onClick={() => closePlan()}
        title="Guardar y volver a proyectos"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-zinc-400 transition hover:bg-panelHi hover:text-zinc-200"
      >
        <ArrowLeft size={17} />
      </button>
      <div className="flex min-w-0 shrink items-center gap-2 pr-1">
        <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-accent/15 ring-1 ring-accent/30">
          <Ruler size={15} className="text-accent" />
        </div>
        <div className="hidden min-w-0 max-w-[180px] leading-none lg:block">
          <div className="truncate text-sm font-semibold tracking-tight text-zinc-100">
            {planName || APP_NAME}
          </div>
          <div className="text-[10px] text-zinc-500">Guardado automáticamente</div>
        </div>
      </div>

      <div className="h-6 w-px bg-line" />

      {/* Herramientas */}
      <div className="flex items-center gap-1">
        {TOOLS.map((t) => {
          const Icon = t.icon
          const active = tool === t.id
          return (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              title={`${t.label} (${t.key})`}
              className={`grid h-8 w-8 place-items-center rounded-md transition ${
                active
                  ? 'bg-accent text-white shadow-panel'
                  : 'text-zinc-400 hover:bg-panelHi hover:text-zinc-200'
              }`}
            >
              <Icon size={16} />
            </button>
          )
        })}
      </div>

      <div className="h-6 w-px bg-line" />

      {/* Formas de dibujo */}
      <div className="flex items-center gap-1">
        {SHAPE_TOOLS.map((t) => {
          const Icon = t.icon
          const active = tool === t.id
          return (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              title={t.label}
              className={`grid h-8 w-8 place-items-center rounded-md transition ${
                active
                  ? 'bg-accent text-white shadow-panel'
                  : 'text-zinc-400 hover:bg-panelHi hover:text-zinc-200'
              }`}
            >
              <Icon size={16} />
            </button>
          )
        })}
      </div>

      <div className="h-6 w-px bg-line" />

      {/* Toggles de rejilla */}
      <div className="flex items-center gap-1">
        <ToggleButton active={showGrid} onClick={toggleGrid} title="Mostrar rejilla">
          <Grid3x3 size={16} />
        </ToggleButton>
        <ToggleButton active={snapEnabled} onClick={toggleSnap} title="Ajuste magnético (Snap)">
          <Magnet size={16} />
        </ToggleButton>
        <ToggleButton
          active={showCones}
          onClick={toggleCones}
          title={showCones ? 'Ocultar conos de visión' : 'Mostrar conos de visión'}
        >
          <Radar size={16} />
        </ToggleButton>
        <ToggleButton
          active={showLabels}
          onClick={toggleLabels}
          title={showLabels ? 'Ocultar nombres' : 'Mostrar nombres'}
        >
          <Tag size={16} />
        </ToggleButton>
      </div>

      <div className="h-6 w-px bg-line" />

      {/* Deshacer / Rehacer */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => undo()}
          disabled={!canUndo}
          title="Deshacer (⌘Z)"
          className="grid h-8 w-8 place-items-center rounded-md text-zinc-400 transition hover:bg-panelHi hover:text-zinc-200 disabled:cursor-not-allowed disabled:text-zinc-700 disabled:hover:bg-transparent"
        >
          <Undo2 size={16} />
        </button>
        <button
          onClick={() => redo()}
          disabled={!canRedo}
          title="Rehacer (⇧⌘Z)"
          className="grid h-8 w-8 place-items-center rounded-md text-zinc-400 transition hover:bg-panelHi hover:text-zinc-200 disabled:cursor-not-allowed disabled:text-zinc-700 disabled:hover:bg-transparent"
        >
          <Redo2 size={16} />
        </button>
      </div>

      <div className="flex-1" />

      {/* Acciones */}
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
      <button
        onClick={() => fileRef.current?.click()}
        title="Cargar plano base"
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-line bg-panelHi px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-600"
      >
        <ImagePlus size={15} /> <span className="hidden lg:inline">Cargar plano</span>
      </button>

      <button
        onClick={handleExport}
        disabled={exporting}
        title="Exportar a PDF"
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-accent px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-accent/90 disabled:opacity-60"
      >
        {exporting ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />}
        <span className="hidden lg:inline">{exporting ? 'Generando…' : 'Exportar PDF'}</span>
      </button>

      <button
        onClick={() => {
          if (window.confirm('¿Vaciar el proyecto actual? Esta acción no se puede deshacer.'))
            resetProject()
        }}
        title="Nuevo proyecto"
        className="grid h-8 w-8 place-items-center rounded-md text-zinc-500 transition hover:bg-panelHi hover:text-zinc-300"
      >
        <RotateCcw size={15} />
      </button>
    </header>
  )
}

function ToggleButton({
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
      onClick={onClick}
      title={title}
      className={`grid h-8 w-8 place-items-center rounded-md transition ${
        active
          ? 'bg-panelHi text-accent ring-1 ring-accent/40'
          : 'text-zinc-500 hover:bg-panelHi hover:text-zinc-300'
      }`}
    >
      {children}
    </button>
  )
}
