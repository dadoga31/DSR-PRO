import { Eye, EyeOff, Lock, Unlock } from 'lucide-react'
import { useEditorStore } from '@/store/useEditorStore'

export function LayersPanel() {
  const layers = useEditorStore((s) => s.layers)
  const toggleVisible = useEditorStore((s) => s.toggleLayerVisible)
  const toggleLock = useEditorStore((s) => s.toggleLayerLock)
  const background = useEditorStore((s) => s.background)
  const setBgOpacity = useEditorStore((s) => s.setBackgroundOpacity)
  const devices = useEditorStore((s) => s.devices)

  const count = (layerId: string) => devices.filter((d) => d.layer === layerId).length

  return (
    <section className="border-b border-line">
      <div className="px-3 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Capas</h2>
      </div>

      <div className="px-2 pb-2">
        {[...layers].reverse().map((layer) => {
          const n = layer.id === 'background' ? (background ? 1 : 0) : count(layer.id)
          return (
            <div
              key={layer.id}
              className="group flex items-center gap-2 rounded-md px-1.5 py-1.5 hover:bg-panelHi/60"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/30"
                style={{ background: layer.color }}
              />
              <span
                className={`flex-1 truncate text-xs ${
                  layer.visible ? 'text-zinc-200' : 'text-zinc-600 line-through'
                }`}
              >
                {layer.name}
              </span>
              <span className="font-mono text-[10px] text-zinc-600">{n}</span>

              <button
                onClick={() => toggleLock(layer.id)}
                title={layer.locked ? 'Desbloquear' : 'Bloquear'}
                className={`grid h-6 w-6 place-items-center rounded ${
                  layer.locked
                    ? 'text-amber-400'
                    : 'text-zinc-600 opacity-0 group-hover:opacity-100 hover:text-zinc-300'
                }`}
              >
                {layer.locked ? <Lock size={13} /> : <Unlock size={13} />}
              </button>
              <button
                onClick={() => toggleVisible(layer.id)}
                title={layer.visible ? 'Ocultar' : 'Mostrar'}
                className={`grid h-6 w-6 place-items-center rounded ${
                  layer.visible
                    ? 'text-zinc-400 hover:text-zinc-200'
                    : 'text-zinc-600 hover:text-zinc-400'
                }`}
              >
                {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
            </div>
          )
        })}

        {/* Opacidad del plano base */}
        {background && (
          <div className="mt-1 flex items-center gap-2 px-1.5 py-1">
            <span className="text-[10px] text-zinc-500">Opacidad plano</span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={background.opacity}
              onChange={(e) => setBgOpacity(parseFloat(e.target.value))}
              className="flex-1 accent-accent"
            />
            <span className="w-8 text-right font-mono text-[10px] text-zinc-500">
              {Math.round(background.opacity * 100)}%
            </span>
          </div>
        )}
      </div>
    </section>
  )
}
