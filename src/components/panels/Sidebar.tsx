import { CATALOG, CATALOG_SECTIONS, type CatalogItem } from '@/data/catalog'
import { CATEGORY_COLOR, DND_MIME } from '@/lib/constants'
import { useEditorStore } from '@/store/useEditorStore'
import { getStage } from '@/lib/stageRegistry'
import { snap } from '@/lib/geometry'
import { DeviceGlyph } from '@/components/icons/DeviceGlyph'

export function Sidebar() {
  const addDevice = useEditorStore((s) => s.addDevice)

  // Clic = alta rápida: coloca el dispositivo en el CENTRO de lo que se ve en
  // pantalla (no en una posición fija), con una leve cascada para no apilarlos.
  const quickAdd = (item: CatalogItem) => {
    const s = useEditorStore.getState()
    const stage = getStage()
    let x = 140
    let y = 140
    if (stage) {
      x = (stage.width() / 2 - s.view.x) / s.view.scale
      y = (stage.height() / 2 - s.view.y) / s.view.scale
    }
    const n = s.devices.length % 5
    x += (n - 2) * 18
    y += (n - 2) * 18
    if (s.snapEnabled) {
      const g = s.gridMeters * s.pixelsPerMeter
      x = snap(x, g)
      y = snap(y, g)
    }
    addDevice(item.type, x, y)
  }

  const onDragStart = (e: React.DragEvent, item: CatalogItem) => {
    e.dataTransfer.setData(DND_MIME, item.type)
    e.dataTransfer.setData('text/plain', item.type)
    e.dataTransfer.effectAllowed = 'copy'
  }

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Librería
        </h2>
        <span className="rounded bg-panelHi px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
          {CATALOG.length}
        </span>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto px-2 py-2">
        {CATALOG_SECTIONS.map((section) => {
          const items = CATALOG.filter((i) => i.category === section.category)
          const color = CATEGORY_COLOR[section.category]
          return (
            <section key={section.category} className="mb-3">
              <div className="mb-1.5 flex items-center gap-2 px-1">
                <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                <h3 className="text-[11px] font-medium text-zinc-300">{section.title}</h3>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {items.map((item) => (
                  <button
                    key={item.type}
                    draggable
                    onDragStart={(e) => onDragStart(e, item)}
                    onClick={() => quickAdd(item)}
                    title={`${item.label} — arrastra al plano`}
                    className="group flex cursor-grab flex-col items-center gap-1 rounded-md border border-line bg-panelHi/40 px-1 py-2 transition hover:border-zinc-600 hover:bg-panelHi active:cursor-grabbing"
                  >
                    <DeviceGlyph type={item.type} color={color} size={26} />
                    <span className="line-clamp-2 text-center text-[10px] leading-tight text-zinc-400 group-hover:text-zinc-200">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )
        })}
      </div>

      <div className="border-t border-line px-3 py-2 text-[10px] leading-relaxed text-zinc-600">
        Arrastra un elemento al plano o haz clic para añadirlo al origen.
      </div>
    </aside>
  )
}
