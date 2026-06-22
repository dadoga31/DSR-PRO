import { useEffect, useRef } from 'react'
import { Toolbar } from '@/components/panels/Toolbar'
import { Sidebar } from '@/components/panels/Sidebar'
import { LayersPanel } from '@/components/panels/LayersPanel'
import { PropertiesPanel } from '@/components/panels/PropertiesPanel'
import { StatusBar } from '@/components/panels/StatusBar'
import { SecurityCanvas } from '@/components/canvas/SecurityCanvas'
import { useEditorStore } from '@/store/useEditorStore'
import { useLibraryStore } from '@/store/useLibraryStore'

export function Editor() {
  const currentPlanId = useLibraryStore((s) => s.currentPlanId)

  // Auto-guardado: persiste el documento al cambiar (debounced). Ignora cambios
  // transitorios de vista/selección comparando referencias del documento.
  const lastRef = useRef<unknown[] | null>(null)
  useEffect(() => {
    if (!currentPlanId) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const snap = () => {
      const s = useEditorStore.getState()
      return [s.devices, s.wires, s.layers, s.texts, s.shapes, s.background, s.titleBlock, s.pixelsPerMeter, s.gridMeters]
    }
    lastRef.current = snap()
    const unsub = useEditorStore.subscribe(() => {
      const cur = snap()
      if (lastRef.current && cur.every((v, i) => v === lastRef.current![i])) return
      lastRef.current = cur
      clearTimeout(timer)
      timer = setTimeout(() => useLibraryStore.getState().saveCurrent(), 800)
    })
    return () => {
      unsub()
      clearTimeout(timer)
      useLibraryStore.getState().saveCurrent()
    }
  }, [currentPlanId])

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-canvas text-zinc-200">
      <Toolbar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative min-w-0 flex-1">
          <SecurityCanvas />
        </main>
        <aside className="flex w-72 shrink-0 flex-col border-l border-line bg-panel">
          <LayersPanel />
          <PropertiesPanel />
        </aside>
      </div>
      <StatusBar />
    </div>
  )
}
