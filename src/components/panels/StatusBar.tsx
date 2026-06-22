import { useEditorStore } from '@/store/useEditorStore'

const TOOL_LABEL: Record<string, string> = {
  select: 'Seleccionar',
  pan: 'Mover lienzo',
  measure: 'Calibrar / Medir',
  wire: 'Cableado',
}

export function StatusBar() {
  const tool = useEditorStore((s) => s.tool)
  const devices = useEditorStore((s) => s.devices)
  const ppm = useEditorStore((s) => s.pixelsPerMeter)
  const snapEnabled = useEditorStore((s) => s.snapEnabled)
  const view = useEditorStore((s) => s.view)

  return (
    <footer className="flex h-7 shrink-0 items-center gap-4 border-t border-line bg-panel px-3 font-mono text-[10px] text-zinc-500">
      <span className="text-zinc-400">{TOOL_LABEL[tool]}</span>
      <span className="h-3 w-px bg-line" />
      <span>{devices.length} dispositivos</span>
      <span className="h-3 w-px bg-line" />
      <span>{ppm.toFixed(1)} px/m</span>
      <span className="h-3 w-px bg-line" />
      <span className={snapEnabled ? 'text-emerald-500/80' : ''}>
        snap {snapEnabled ? 'ON' : 'OFF'}
      </span>
      <div className="flex-1" />
      <span className="hidden sm:inline">
        Trackpad: 2 dedos = paneo · pellizco/Cmd = zoom · Supr = borrar
      </span>
      <span className="h-3 w-px bg-line" />
      <span>{Math.round(view.scale * 100)}%</span>
    </footer>
  )
}
