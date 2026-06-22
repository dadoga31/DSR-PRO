import { create } from 'zustand'
import { useStore } from 'zustand'
import { temporal } from 'zundo'
import { nanoid } from 'nanoid'
import type {
  BackgroundImage,
  Cone,
  Device,
  DeviceType,
  Layer,
  LayerId,
  PlanDoc,
  Shape,
  ShapeKind,
  TextAnnotation,
  TitleBlock,
  Tool,
  ViewState,
  Wire,
} from '@/types'
import { CATALOG_BY_TYPE } from '@/data/catalog'
import { DEFAULT_GRID_METERS, DEFAULT_LAYERS, DEFAULT_PPM } from '@/lib/constants'

interface EditorState {
  // ── Datos del proyecto ───────────────────────────────
  devices: Device[]
  wires: Wire[]
  layers: Layer[]
  texts: TextAnnotation[]
  shapes: Shape[]
  background: BackgroundImage | null
  titleBlock: TitleBlock

  // ── Estado de edición ────────────────────────────────
  selectedId: string | null
  selectedTextId: string | null
  selectedShapeId: string | null
  tool: Tool
  view: ViewState

  // ── Calibración y rejilla ────────────────────────────
  pixelsPerMeter: number
  gridMeters: number
  snapEnabled: boolean
  showGrid: boolean
  /** Mostrar los conos de visión (FoV) de las cámaras. Solo display (no se guarda). */
  showCones: boolean
  /** Mostrar los nombres/etiquetas de los dispositivos. Solo display. */
  showLabels: boolean

  // ── Acciones: dispositivos ───────────────────────────
  addDevice: (type: DeviceType, x: number, y: number) => string
  updateDevice: (id: string, patch: Partial<Device>) => void
  updateCone: (id: string, index: number, patch: Partial<Cone>) => void
  addCone: (id: string) => void
  removeCone: (id: string, index: number) => void
  removeDevice: (id: string) => void
  duplicateDevice: (id: string) => void
  selectDevice: (id: string | null) => void

  // ── Acciones: textos / anotaciones ───────────────────
  addText: (x: number, y: number, text: string) => string
  updateText: (id: string, patch: Partial<TextAnnotation>) => void
  removeText: (id: string) => void
  selectText: (id: string | null) => void

  // ── Acciones: formas de dibujo ───────────────────────
  addShape: (kind: ShapeKind, x: number, y: number, x2: number, y2: number) => string
  updateShape: (id: string, patch: Partial<Shape>) => void
  removeShape: (id: string) => void
  selectShape: (id: string | null) => void

  // ── Acciones: copiar / pegar ─────────────────────────
  copySelection: () => void
  pasteClipboard: () => void

  // ── Acciones: cableado ───────────────────────────────
  addWire: (fromId: string, toId: string) => void
  removeWire: (id: string) => void

  // ── Acciones: herramientas / vista ───────────────────
  setTool: (tool: Tool) => void
  setView: (view: Partial<ViewState>) => void

  // ── Acciones: capas ──────────────────────────────────
  toggleLayerVisible: (id: LayerId) => void
  toggleLayerLock: (id: LayerId) => void

  // ── Acciones: fondo / calibración / rejilla ──────────
  setBackground: (bg: BackgroundImage | null) => void
  setBackgroundOpacity: (opacity: number) => void
  setCalibration: (pixelsPerMeter: number) => void
  setGridMeters: (m: number) => void
  toggleSnap: () => void
  toggleGrid: () => void
  toggleCones: () => void
  toggleLabels: () => void

  // ── Acciones: cajetín / proyecto ─────────────────────
  setTitleBlock: (patch: Partial<TitleBlock>) => void
  resetProject: () => void

  // ── Selectores ───────────────────────────────────────
  getDevice: (id: string) => Device | undefined
  getLayer: (id: LayerId) => Layer | undefined
  isLayerLocked: (id: LayerId) => boolean
}

const initialTitleBlock: TitleBlock = {
  projectName: 'Proyecto de Seguridad',
  author: '',
  reference: 'PS-001',
  notes: '',
}

/** Genera una etiqueta correlativa por tipo, p. ej. "Domo 3". */
function nextLabel(devices: Device[], type: DeviceType): string {
  const base = CATALOG_BY_TYPE[type].label
  const n = devices.filter((d) => d.type === type).length + 1
  return `${base} ${n}`
}

// Subconjunto "documento" del estado que entra en el historial (deshacer/rehacer).
const partialize = (s: EditorState) => ({
  devices: s.devices,
  wires: s.wires,
  layers: s.layers,
  texts: s.texts,
  shapes: s.shapes,
  background: s.background,
  titleBlock: s.titleBlock,
  pixelsPerMeter: s.pixelsPerMeter,
  gridMeters: s.gridMeters,
})
type DocState = ReturnType<typeof partialize>

// Portapapeles interno (copiar/pegar). No se persiste ni entra en el historial.
type Clip =
  | { kind: 'device'; data: Device }
  | { kind: 'text'; data: TextAnnotation }
  | { kind: 'shape'; data: Shape }
let clipboard: Clip | null = null

// Agrupación de cambios continuos (arrastres/sliders) en UNA sola entrada.
let inGesture = false
let gestureSaved = false
export const beginGesture = () => {
  inGesture = true
  gestureSaved = false
}
export const endGesture = () => {
  inGesture = false
  gestureSaved = false
}

/**
 * Igualdad por referencia del documento:
 *  · Ignora cambios transitorios (vista, selección, herramienta) → no generan historial.
 *  · Durante un gesto, guarda solo el estado previo UNA vez (resto se ignora).
 */
const historyEquality = (a: DocState, b: DocState) => {
  const same =
    a.devices === b.devices &&
    a.wires === b.wires &&
    a.layers === b.layers &&
    a.texts === b.texts &&
    a.shapes === b.shapes &&
    a.background === b.background &&
    a.titleBlock === b.titleBlock &&
    a.pixelsPerMeter === b.pixelsPerMeter &&
    a.gridMeters === b.gridMeters
  if (same) return true
  if (inGesture && gestureSaved) return true
  if (inGesture) gestureSaved = true
  return false
}

export const useEditorStore = create<EditorState>()(
  temporal(
    (set, get) => ({
  devices: [],
  wires: [],
  layers: DEFAULT_LAYERS.map((l) => ({ ...l })),
  texts: [],
  shapes: [],
  background: null,
  titleBlock: initialTitleBlock,

  selectedId: null,
  selectedTextId: null,
  selectedShapeId: null,
  tool: 'select',
  view: { scale: 1, x: 0, y: 0 },

  pixelsPerMeter: DEFAULT_PPM,
  gridMeters: DEFAULT_GRID_METERS,
  snapEnabled: false, // colocación libre por defecto
  showGrid: true,
  showCones: true,
  showLabels: true,

  addDevice: (type, x, y) => {
    const item = CATALOG_BY_TYPE[type]
    const id = nanoid(8)
    const device: Device = {
      id,
      type,
      category: item.category,
      layer: item.layer,
      label: nextLabel(get().devices, type),
      x,
      y,
      rotation: 0,
      scale: 1,
      cones: item.cone ? [{ ...item.cone, rotation: 0 }] : undefined,
    }
    set((s) => ({ devices: [...s.devices, device], selectedId: id }))
    return id
  },

  updateDevice: (id, patch) =>
    set((s) => ({
      devices: s.devices.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    })),

  updateCone: (id, index, patch) =>
    set((s) => ({
      devices: s.devices.map((d) =>
        d.id === id && d.cones
          ? { ...d, cones: d.cones.map((c, i) => (i === index ? { ...c, ...patch } : c)) }
          : d,
      ),
    })),

  addCone: (id) =>
    set((s) => ({
      devices: s.devices.map((d) => {
        if (d.id !== id || !d.cones || d.cones.length >= 4) return d
        // Nuevo cono basado en el último, girado +90° para apuntar a otra zona.
        const last = d.cones[d.cones.length - 1]
        const nuevo: Cone = { ...last, rotation: (last.rotation + 90) % 360, hidden: false }
        return { ...d, cones: [...d.cones, nuevo] }
      }),
    })),

  removeCone: (id, index) =>
    set((s) => ({
      devices: s.devices.map((d) =>
        d.id === id && d.cones && d.cones.length > 1
          ? { ...d, cones: d.cones.filter((_, i) => i !== index) }
          : d,
      ),
    })),

  removeDevice: (id) =>
    set((s) => ({
      devices: s.devices.filter((d) => d.id !== id),
      wires: s.wires.filter((w) => w.fromId !== id && w.toId !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    })),

  duplicateDevice: (id) => {
    const src = get().devices.find((d) => d.id === id)
    if (!src) return
    const newId = nanoid(8)
    const copy: Device = {
      ...src,
      id: newId,
      x: src.x + 24,
      y: src.y + 24,
      label: nextLabel(get().devices, src.type),
      cones: src.cones ? src.cones.map((c) => ({ ...c })) : undefined,
    }
    set((s) => ({ devices: [...s.devices, copy], selectedId: newId }))
  },

  selectDevice: (id) => set({ selectedId: id, selectedTextId: null, selectedShapeId: null }),

  addText: (x, y, text) => {
    const id = nanoid(8)
    const note: TextAnnotation = {
      id,
      x,
      y,
      text,
      color: '#1f2937',
      fontSize: 18,
      rotation: 0,
      font: 'sans',
      align: 'left',
    }
    set((s) => ({ texts: [...s.texts, note], selectedTextId: id, selectedId: null, selectedShapeId: null }))
    return id
  },
  updateText: (id, patch) =>
    set((s) => ({ texts: s.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
  removeText: (id) =>
    set((s) => ({
      texts: s.texts.filter((t) => t.id !== id),
      selectedTextId: s.selectedTextId === id ? null : s.selectedTextId,
    })),
  selectText: (id) => set({ selectedTextId: id, selectedId: null, selectedShapeId: null }),

  addShape: (kind, x, y, x2, y2) => {
    const id = nanoid(8)
    const shape: Shape = { id, kind, x, y, x2, y2, stroke: '#ef4444', strokeWidth: 3 }
    set((s) => ({
      shapes: [...s.shapes, shape],
      selectedShapeId: id,
      selectedId: null,
      selectedTextId: null,
    }))
    return id
  },
  updateShape: (id, patch) =>
    set((s) => ({ shapes: s.shapes.map((sh) => (sh.id === id ? { ...sh, ...patch } : sh)) })),
  removeShape: (id) =>
    set((s) => ({
      shapes: s.shapes.filter((sh) => sh.id !== id),
      selectedShapeId: s.selectedShapeId === id ? null : s.selectedShapeId,
    })),
  selectShape: (id) => set({ selectedShapeId: id, selectedId: null, selectedTextId: null }),

  copySelection: () => {
    const s = get()
    if (s.selectedId) {
      const d = s.devices.find((x) => x.id === s.selectedId)
      if (d) clipboard = { kind: 'device', data: d }
    } else if (s.selectedTextId) {
      const t = s.texts.find((x) => x.id === s.selectedTextId)
      if (t) clipboard = { kind: 'text', data: t }
    } else if (s.selectedShapeId) {
      const sh = s.shapes.find((x) => x.id === s.selectedShapeId)
      if (sh) clipboard = { kind: 'shape', data: sh }
    }
  },

  pasteClipboard: () => {
    if (!clipboard) return
    const off = 24 // desplazamiento del pegado (world px)
    const id = nanoid(8)
    if (clipboard.kind === 'device') {
      const src = clipboard.data
      const copy: Device = {
        ...src,
        id,
        x: src.x + off,
        y: src.y + off,
        label: nextLabel(get().devices, src.type),
        cones: src.cones ? src.cones.map((c) => ({ ...c })) : undefined,
      }
      clipboard = { kind: 'device', data: copy } // cascada para pegados sucesivos
      set((s) => ({
        devices: [...s.devices, copy],
        selectedId: id,
        selectedTextId: null,
        selectedShapeId: null,
      }))
    } else if (clipboard.kind === 'text') {
      const copy: TextAnnotation = { ...clipboard.data, id, x: clipboard.data.x + off, y: clipboard.data.y + off }
      clipboard = { kind: 'text', data: copy }
      set((s) => ({
        texts: [...s.texts, copy],
        selectedTextId: id,
        selectedId: null,
        selectedShapeId: null,
      }))
    } else {
      const src = clipboard.data
      const copy: Shape = {
        ...src,
        id,
        x: src.x + off,
        y: src.y + off,
        x2: src.x2 + off,
        y2: src.y2 + off,
      }
      clipboard = { kind: 'shape', data: copy }
      set((s) => ({
        shapes: [...s.shapes, copy],
        selectedShapeId: id,
        selectedId: null,
        selectedTextId: null,
      }))
    }
  },

  addWire: (fromId, toId) =>
    set((s) => {
      if (fromId === toId) return s
      const exists = s.wires.some(
        (w) =>
          (w.fromId === fromId && w.toId === toId) ||
          (w.fromId === toId && w.toId === fromId),
      )
      if (exists) return s
      return { wires: [...s.wires, { id: nanoid(8), fromId, toId }] }
    }),

  removeWire: (id) => set((s) => ({ wires: s.wires.filter((w) => w.id !== id) })),

  setTool: (tool) =>
    set({
      tool,
      selectedId: tool === 'select' ? get().selectedId : null,
      selectedTextId: tool === 'select' ? get().selectedTextId : null,
      selectedShapeId: tool === 'select' ? get().selectedShapeId : null,
    }),

  setView: (view) => set((s) => ({ view: { ...s.view, ...view } })),

  toggleLayerVisible: (id) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
    })),

  toggleLayerLock: (id) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
    })),

  setBackground: (bg) => set({ background: bg }),

  setBackgroundOpacity: (opacity) =>
    set((s) => (s.background ? { background: { ...s.background, opacity } } : s)),

  setCalibration: (pixelsPerMeter) =>
    set({ pixelsPerMeter: Math.max(0.5, pixelsPerMeter) }),

  setGridMeters: (m) => set({ gridMeters: Math.max(0.1, m) }),

  toggleSnap: () => set((s) => ({ snapEnabled: !s.snapEnabled })),

  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),

  toggleCones: () => set((s) => ({ showCones: !s.showCones })),

  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),

  setTitleBlock: (patch) => set((s) => ({ titleBlock: { ...s.titleBlock, ...patch } })),

  resetProject: () =>
    set({
      devices: [],
      wires: [],
      background: null,
      selectedId: null,
      layers: DEFAULT_LAYERS.map((l) => ({ ...l })),
      view: { scale: 1, x: 0, y: 0 },
      pixelsPerMeter: DEFAULT_PPM,
    }),

  getDevice: (id) => get().devices.find((d) => d.id === id),
  getLayer: (id) => get().layers.find((l) => l.id === id),
  isLayerLocked: (id) => !!get().layers.find((l) => l.id === id)?.locked,
    }),
    { partialize, equality: historyEquality, limit: 200 },
  ),
)

/* ── Historial (deshacer / rehacer) ─────────────────────── */
export const undo = () => useEditorStore.temporal.getState().undo()
export const redo = () => useEditorStore.temporal.getState().redo()
export const clearHistory = () => useEditorStore.temporal.getState().clear()
export const useCanUndo = () =>
  useStore(useEditorStore.temporal, (s) => s.pastStates.length > 0)
export const useCanRedo = () =>
  useStore(useEditorStore.temporal, (s) => s.futureStates.length > 0)

/* ── Serialización del documento (abrir / guardar planos) ── */

/** Captura el documento actual del editor para guardarlo. */
export function getEditorDoc(): PlanDoc {
  const s = useEditorStore.getState()
  return {
    devices: s.devices,
    wires: s.wires,
    layers: s.layers,
    texts: s.texts,
    shapes: s.shapes,
    background: s.background,
    titleBlock: s.titleBlock,
    pixelsPerMeter: s.pixelsPerMeter,
    gridMeters: s.gridMeters,
  }
}

/** Carga un documento en el editor y reinicia historial/vista/selección. */
export function loadEditorDocument(doc: PlanDoc) {
  // Migración: garantiza que el plano tenga TODAS las capas por defecto
  // (planos antiguos pueden no tener capas nuevas, p. ej. "Redes"), conservando
  // los ajustes (visibilidad/bloqueo/color) de las que ya existían.
  const docLayers = doc.layers ?? []
  const layers = DEFAULT_LAYERS.map((def) => {
    const existing = docLayers.find((l) => l.id === def.id)
    return existing ? { ...existing } : { ...def }
  })
  useEditorStore.setState({
    devices: doc.devices,
    wires: doc.wires,
    layers,
    texts: doc.texts ?? [],
    shapes: doc.shapes ?? [],
    background: doc.background,
    titleBlock: doc.titleBlock,
    pixelsPerMeter: doc.pixelsPerMeter,
    gridMeters: doc.gridMeters,
    selectedId: null,
    selectedTextId: null,
    selectedShapeId: null,
    tool: 'select',
    view: { scale: 1, x: 0, y: 0 },
  })
  useEditorStore.temporal.getState().clear()
}
