import { useEffect, useRef, useState } from 'react'
import { Circle, Image as KonvaImage, Layer, Line, Stage, Text } from 'react-konva'
import Konva from 'konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import type { DeviceType, ShapeKind } from '@/types'
import { endGesture, redo, undo, useEditorStore } from '@/store/useEditorStore'
import { useElementSize } from '@/hooks/useElementSize'
import { useImage } from '@/hooks/useImage'
import { DND_MIME, MAX_SCALE, MIN_SCALE } from '@/lib/constants'
import { setStage } from '@/lib/stageRegistry'
import { clamp, distance, snap, type Point } from '@/lib/geometry'
import { itemsAt } from '@/lib/selection'
import { GridLayer } from './GridLayer'
import { CameraNode } from './CameraNode'
import { DeviceNode } from './DeviceNode'
import { TextNode } from './TextNode'
import { ShapeGeom, ShapeNode } from './ShapeNode'

const SHAPE_DRAFT_STROKE = '#ef4444'

const WIRING_COLOR = '#38bdf8'
const MEASURE_COLOR = '#f472b6'

export function SecurityCanvas() {
  const [containerRef, size] = useElementSize<HTMLDivElement>()
  const stageRef = useRef<Konva.Stage>(null)

  // ── Estado global ────────────────────────────────────
  const devices = useEditorStore((s) => s.devices)
  const wires = useEditorStore((s) => s.wires)
  const layers = useEditorStore((s) => s.layers)
  const texts = useEditorStore((s) => s.texts)
  const shapes = useEditorStore((s) => s.shapes)
  const background = useEditorStore((s) => s.background)
  const selectedId = useEditorStore((s) => s.selectedId)
  const selectedTextId = useEditorStore((s) => s.selectedTextId)
  const selectedShapeId = useEditorStore((s) => s.selectedShapeId)
  const tool = useEditorStore((s) => s.tool)
  const view = useEditorStore((s) => s.view)
  const ppm = useEditorStore((s) => s.pixelsPerMeter)
  const gridMeters = useEditorStore((s) => s.gridMeters)
  const snapEnabled = useEditorStore((s) => s.snapEnabled)
  const showGrid = useEditorStore((s) => s.showGrid)

  const setView = useEditorStore((s) => s.setView)
  const selectDevice = useEditorStore((s) => s.selectDevice)
  const addDevice = useEditorStore((s) => s.addDevice)
  const removeDevice = useEditorStore((s) => s.removeDevice)
  const addWire = useEditorStore((s) => s.addWire)
  const setCalibration = useEditorStore((s) => s.setCalibration)
  const setTool = useEditorStore((s) => s.setTool)
  const addText = useEditorStore((s) => s.addText)
  const selectText = useEditorStore((s) => s.selectText)
  const removeText = useEditorStore((s) => s.removeText)
  const addShape = useEditorStore((s) => s.addShape)
  const selectShape = useEditorStore((s) => s.selectShape)
  const removeShape = useEditorStore((s) => s.removeShape)

  // ── Estado local de interacción ──────────────────────
  const [spaceDown, setSpaceDown] = useState(false)
  const [cursor, setCursor] = useState<Point | null>(null)
  const [measure, setMeasure] = useState<Point[]>([])
  const [wireStart, setWireStart] = useState<string | null>(null)
  const draw = useRef<{ kind: ShapeKind; x: number; y: number } | null>(null)
  const [draftEnd, setDraftEnd] = useState<Point | null>(null)
  const panning = useRef<{ start: Point; view: { x: number; y: number } } | null>(null)
  const didPan = useRef(false)
  const lastPick = useRef<{ key: string; index: number } | null>(null)
  const lastFitSrc = useRef<string | null>(null)

  // Registra el Stage para la exportación PDF. Depende del tamaño porque el
  // Stage solo se monta cuando el contenedor ya tiene dimensiones reales.
  useEffect(() => {
    setStage(stageRef.current)
    return () => setStage(null)
  }, [size.width, size.height])

  // Red de seguridad: cierra cualquier gesto de historial al soltar el puntero.
  useEffect(() => {
    window.addEventListener('pointerup', endGesture)
    window.addEventListener('pointercancel', endGesture)
    return () => {
      window.removeEventListener('pointerup', endGesture)
      window.removeEventListener('pointercancel', endGesture)
    }
  }, [])

  const bgImage = useImage(background?.src)
  const gridPx = gridMeters * ppm
  const invScale = 1 / view.scale
  const layerMap = Object.fromEntries(layers.map((l) => [l.id, l]))
  const deviceById = Object.fromEntries(devices.map((d) => [d.id, d]))
  const wiringVisible = layerMap['wiring']?.visible

  // ── Coordenadas world bajo el puntero ────────────────
  const worldPointer = (): Point | null => {
    const stage = stageRef.current
    const p = stage?.getPointerPosition()
    if (!p) return null
    return { x: (p.x - view.x) / view.scale, y: (p.y - view.y) / view.scale }
  }

  // ── Encaje del plano de fondo al cargarse ────────────
  useEffect(() => {
    if (!background || !size.width || background.src === lastFitSrc.current) return
    lastFitSrc.current = background.src
    const scale = clamp(
      Math.min(size.width / background.width, size.height / background.height) * 0.9,
      MIN_SCALE,
      MAX_SCALE,
    )
    setView({
      scale,
      x: (size.width - background.width * scale) / 2,
      y: (size.height - background.height * scale) / 2,
    })
  }, [background, size.width, size.height, setView])

  // ── Atajos de teclado ────────────────────────────────
  useEffect(() => {
    const isTyping = (el: EventTarget | null) =>
      el instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(el.tagName)

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return
      // Deshacer / Rehacer
      if ((e.metaKey || e.ctrlKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault()
        e.shiftKey ? redo() : undo()
        return
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault()
        redo()
        return
      }
      // Copiar / Pegar
      if ((e.metaKey || e.ctrlKey) && (e.key === 'c' || e.key === 'C')) {
        e.preventDefault()
        useEditorStore.getState().copySelection()
        return
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === 'v' || e.key === 'V')) {
        e.preventDefault()
        useEditorStore.getState().pasteClipboard()
        return
      }
      if (e.code === 'Space') {
        e.preventDefault()
        setSpaceDown(true)
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) {
          e.preventDefault()
          removeDevice(selectedId)
        } else if (selectedTextId) {
          e.preventDefault()
          removeText(selectedTextId)
        } else if (selectedShapeId) {
          e.preventDefault()
          removeShape(selectedShapeId)
        }
      } else if (e.key === 'Escape') {
        setMeasure([])
        setWireStart(null)
        draw.current = null
        setDraftEnd(null)
        selectDevice(null)
        selectText(null)
        selectShape(null)
      } else if (e.key === 'v') setTool('select')
      else if (e.key === 'h') setTool('pan')
      else if (e.key === 'm') setTool('measure')
      else if (e.key === 'l') setTool('wire')
      else if (e.key === 't') setTool('text')
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [
    selectedId,
    selectedTextId,
    selectedShapeId,
    removeDevice,
    removeText,
    removeShape,
    selectDevice,
    selectText,
    selectShape,
    setTool,
  ])

  // ── Rueda / trackpad ─────────────────────────────────
  // Modelo tipo Figma: dos dedos (scroll) = paneo · pellizco o Cmd/Ctrl = zoom.
  // Permite moverse por el plano con el trackpad sin la herramienta mano.
  const handleWheel = (e: KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault()

    // Pellizco del trackpad (macOS envía ctrlKey) o Cmd/Ctrl+rueda → zoom.
    if (e.evt.ctrlKey || e.evt.metaKey) {
      const pointer = stageRef.current?.getPointerPosition()
      const cx = pointer?.x ?? size.width / 2 // fallback: centro del lienzo
      const cy = pointer?.y ?? size.height / 2
      const oldScale = view.scale
      const worldX = (cx - view.x) / oldScale
      const worldY = (cy - view.y) / oldScale
      const step = 1 + Math.min(Math.abs(e.evt.deltaY), 50) * 0.005
      const newScale = clamp(
        e.evt.deltaY > 0 ? oldScale / step : oldScale * step,
        MIN_SCALE,
        MAX_SCALE,
      )
      setView({ scale: newScale, x: cx - worldX * newScale, y: cy - worldY * newScale })
      return
    }

    // Desplazamiento de dos dedos (o rueda) → paneo del lienzo (sin puntero).
    setView({ x: view.x - e.evt.deltaX, y: view.y - e.evt.deltaY })
  }

  // ── Paneo (espacio / herramienta mano / botón central) ─
  const handleMouseDown = (e: KonvaEventObject<MouseEvent>) => {
    const isMiddle = e.evt.button === 1
    // Inicio de dibujo de forma (clic-arrastre con una herramienta de forma)
    if (!isMiddle && !spaceDown && e.evt.button === 0 && tool.startsWith('shape-')) {
      const w = worldPointer()
      if (w) {
        draw.current = { kind: tool.slice(6) as ShapeKind, x: w.x, y: w.y }
        setDraftEnd(w)
      }
      return
    }
    const isPanStart = isMiddle || (e.evt.button === 0 && (tool === 'pan' || spaceDown))
    if (isPanStart) {
      const p = stageRef.current?.getPointerPosition()
      if (!p) return
      panning.current = { start: p, view: { x: view.x, y: view.y } }
      didPan.current = false
    }
  }

  const handleMouseMove = () => {
    if (draw.current) {
      setDraftEnd(worldPointer())
      return
    }
    if (panning.current) {
      const p = stageRef.current?.getPointerPosition()
      if (!p) return
      const { start, view: v0 } = panning.current
      didPan.current = true
      setView({ x: v0.x + (p.x - start.x), y: v0.y + (p.y - start.y) })
      return
    }
    if ((tool === 'measure' && measure.length === 1) || (tool === 'wire' && wireStart)) {
      setCursor(worldPointer())
    }
  }

  const handleMouseUp = () => {
    if (draw.current) {
      const start = draw.current
      const end = worldPointer() ?? draftEnd
      draw.current = null
      setDraftEnd(null)
      if (end && Math.hypot(end.x - start.x, end.y - start.y) * view.scale > 4) {
        addShape(start.kind, start.x, start.y, end.x, end.y)
        setTool('select')
        didPan.current = true // suprime el click siguiente (no deseleccionar)
      }
      return
    }
    panning.current = null
  }

  // ── Clic: medición / selección-deselección ───────────
  const handleClick = (e: KonvaEventObject<MouseEvent>) => {
    if (didPan.current) {
      didPan.current = false
      return
    }
    const w = worldPointer()
    if (tool === 'measure' && w) {
      handleMeasureClick(w)
      return
    }
    if (tool === 'text' && w) {
      const content = window.prompt('Texto a insertar:')?.trim()
      if (content) {
        addText(w.x, w.y, content)
        setTool('select')
      }
      return
    }
    if (tool !== 'select') {
      if (e.target === stageRef.current) {
        selectDevice(null)
        selectText(null)
        selectShape(null)
      }
      return
    }

    // Selección con CICLADO: cada clic en el mismo punto pasa al siguiente
    // elemento apilado (resuelve elementos juntos/superpuestos).
    if (!w) return
    const stack = itemsAt(w, view.scale, devices, texts, shapes)
    if (stack.length === 0) {
      if (e.target === stageRef.current) {
        selectDevice(null)
        selectText(null)
        selectShape(null)
        lastPick.current = null
      }
      return
    }
    const key = stack.map((h) => h.kind + h.id).join('|')
    let idx = 0
    if (lastPick.current && lastPick.current.key === key) {
      idx = (lastPick.current.index + 1) % stack.length
    }
    lastPick.current = { key, index: idx }
    const pick = stack[idx]
    if (pick.kind === 'device') selectDevice(pick.id)
    else if (pick.kind === 'text') selectText(pick.id)
    else selectShape(pick.id)
  }

  const handleMeasureClick = (w: Point) => {
    if (measure.length === 1) {
      const px = distance(measure[0], w)
      const input = window.prompt(
        `Distancia REAL entre los dos puntos en metros.\n(equivale a ${px.toFixed(0)} px en pantalla)`,
        '5',
      )
      const meters = input ? parseFloat(input.replace(',', '.')) : NaN
      if (meters > 0) setCalibration(px / meters)
      setMeasure([measure[0], w])
    } else {
      setMeasure([w])
    }
  }

  // ── Clic en dispositivo (selección o cableado) ───────
  const handleDeviceClick = (id: string) => {
    if (spaceDown || tool === 'pan' || tool === 'measure' || tool === 'text' || tool.startsWith('shape-'))
      return
    if (tool === 'wire') {
      if (!wireStart) setWireStart(id)
      else {
        addWire(wireStart, id)
        setWireStart(null)
      }
      return
    }
    selectDevice(id)
  }

  // ── Clic en una anotación de texto ───────────────────
  const handleTextClick = (id: string) => {
    if (tool === 'select' && !spaceDown) selectText(id)
  }

  // ── Clic en una forma de dibujo ──────────────────────
  const handleShapeClick = (id: string) => {
    if (tool === 'select' && !spaceDown) selectShape(id)
  }

  // ── Arrastrar desde la librería (HTML5 DnD) ──────────
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const type = (e.dataTransfer.getData(DND_MIME) ||
      e.dataTransfer.getData('text/plain')) as DeviceType
    if (!type) return
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    let wx = (e.clientX - rect.left - view.x) / view.scale
    let wy = (e.clientY - rect.top - view.y) / view.scale
    if (snapEnabled) {
      wx = snap(wx, gridPx)
      wy = snap(wy, gridPx)
    }
    setTool('select')
    addDevice(type, wx, wy)
  }

  // ── Controles de zoom ────────────────────────────────
  const zoomAtCenter = (factor: number) => {
    if (!size.width) return
    const cx = size.width / 2
    const cy = size.height / 2
    const worldX = (cx - view.x) / view.scale
    const worldY = (cy - view.y) / view.scale
    const newScale = clamp(view.scale * factor, MIN_SCALE, MAX_SCALE)
    setView({ scale: newScale, x: cx - worldX * newScale, y: cy - worldY * newScale })
  }

  const fitView = () => {
    if (!size.width) return
    let bounds: { x: number; y: number; w: number; h: number } | null = null
    if (background) {
      bounds = { x: 0, y: 0, w: background.width, h: background.height }
    } else if (devices.length) {
      const xs = devices.map((d) => d.x)
      const ys = devices.map((d) => d.y)
      const pad = 80
      bounds = {
        x: Math.min(...xs) - pad,
        y: Math.min(...ys) - pad,
        w: Math.max(...xs) - Math.min(...xs) + pad * 2,
        h: Math.max(...ys) - Math.min(...ys) + pad * 2,
      }
    }
    if (!bounds) {
      setView({ scale: 1, x: size.width / 2, y: size.height / 2 })
      return
    }
    const scale = clamp(
      Math.min(size.width / bounds.w, size.height / bounds.h) * 0.92,
      MIN_SCALE,
      MAX_SCALE,
    )
    setView({
      scale,
      x: (size.width - bounds.w * scale) / 2 - bounds.x * scale,
      y: (size.height - bounds.h * scale) / 2 - bounds.y * scale,
    })
  }

  // ── Regla de escala (overlay HTML) ───────────────────
  const ruler = computeRuler(ppm * view.scale)

  const cursorClass =
    panning.current || spaceDown || tool === 'pan'
      ? 'cursor-grab'
      : tool === 'measure' || tool === 'wire' || tool === 'text' || tool.startsWith('shape-')
        ? 'cursor-crosshair'
        : 'cursor-default'

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden bg-canvas ${cursorClass}`}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {size.width > 0 && size.height > 0 && (
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        scaleX={view.scale}
        scaleY={view.scale}
        x={view.x}
        y={view.y}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onClick={handleClick}
      >
        {/* Capa de fondo (plano base) */}
        <Layer listening={false}>
          {background && bgImage && layerMap['background']?.visible && (
            <KonvaImage
              image={bgImage}
              width={background.width}
              height={background.height}
              opacity={background.opacity}
            />
          )}
        </Layer>

        {/* Rejilla magnética */}
        {showGrid && (
          <GridLayer width={size.width} height={size.height} view={view} gridPx={gridPx} />
        )}

        {/* Contenido: cableado + dispositivos */}
        <Layer>
          {wiringVisible &&
            wires.map((w) => {
              const a = deviceById[w.fromId]
              const b = deviceById[w.toId]
              if (!a || !b) return null
              return (
                <Line
                  key={w.id}
                  points={[a.x, a.y, b.x, b.y]}
                  stroke={WIRING_COLOR}
                  strokeWidth={2 * invScale}
                />
              )
            })}

          {/* Previsualización de cable en curso */}
          {wireStart && cursor && deviceById[wireStart] && (
            <Line
              points={[
                deviceById[wireStart].x,
                deviceById[wireStart].y,
                cursor.x,
                cursor.y,
              ]}
              stroke={WIRING_COLOR}
              strokeWidth={1.5 * invScale}
              dash={[6 * invScale, 4 * invScale]}
              opacity={0.7}
            />
          )}

          {/* Formas de dibujo (debajo de los dispositivos) */}
          {shapes.map((sh) => (
            <ShapeNode
              key={sh.id}
              shape={sh}
              selected={selectedShapeId === sh.id}
              draggable={tool === 'select' && !spaceDown}
              invScale={invScale}
              onSelect={handleShapeClick}
            />
          ))}

          {devices.map((d) => {
            const layer = layerMap[d.layer]
            if (!layer?.visible) return null
            const draggable = tool === 'select' && !spaceDown && !layer.locked
            const shared = {
              device: d,
              color: layer.color,
              selected: selectedId === d.id,
              draggable,
              invScale,
              snapEnabled,
              gridPx,
              onSelect: handleDeviceClick,
            }
            return d.cones ? (
              <CameraNode key={d.id} {...shared} ppm={ppm} />
            ) : (
              <DeviceNode key={d.id} {...shared} />
            )
          })}

          {/* Anotaciones de texto */}
          {texts.map((t) => (
            <TextNode
              key={t.id}
              note={t}
              selected={selectedTextId === t.id}
              draggable={tool === 'select' && !spaceDown}
              invScale={invScale}
              onSelect={handleTextClick}
            />
          ))}
        </Layer>

        {/* Overlay de medición / calibración / dibujo */}
        <Layer listening={false}>
          {draw.current && draftEnd && (
            <ShapeGeom
              shape={{
                kind: draw.current.kind,
                x: draw.current.x,
                y: draw.current.y,
                x2: draftEnd.x,
                y2: draftEnd.y,
                stroke: SHAPE_DRAFT_STROKE,
                strokeWidth: 3,
              }}
              invScale={invScale}
            />
          )}
          {measure.length > 0 && (
            <>
              {measure.length === 2 && (
                <Line
                  points={[measure[0].x, measure[0].y, measure[1].x, measure[1].y]}
                  stroke={MEASURE_COLOR}
                  strokeWidth={1.8 * invScale}
                  dash={[7 * invScale, 4 * invScale]}
                />
              )}
              {tool === 'measure' && measure.length === 1 && cursor && (
                <Line
                  points={[measure[0].x, measure[0].y, cursor.x, cursor.y]}
                  stroke={MEASURE_COLOR}
                  strokeWidth={1.8 * invScale}
                  dash={[7 * invScale, 4 * invScale]}
                />
              )}
              {measure.map((p, i) => (
                <Circle
                  key={i}
                  x={p.x}
                  y={p.y}
                  radius={4 * invScale}
                  fill={MEASURE_COLOR}
                  stroke="#0b0d10"
                  strokeWidth={1.5 * invScale}
                />
              ))}
              {measure.length === 2 && (
                <Text
                  x={(measure[0].x + measure[1].x) / 2}
                  y={(measure[0].y + measure[1].y) / 2 - 16 * invScale}
                  text={`${(distance(measure[0], measure[1]) / ppm).toFixed(2)} m`}
                  fontSize={13 * invScale}
                  fontStyle="bold"
                  fill={MEASURE_COLOR}
                  align="center"
                  width={120 * invScale}
                  offsetX={60 * invScale}
                />
              )}
            </>
          )}
        </Layer>
      </Stage>
      )}

      {/* ── Overlays HTML ─────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0">
        {/* Indicador de zoom + escala */}
        <div className="absolute bottom-3 left-3 flex items-center gap-3">
          <div className="rounded bg-panel/90 px-2.5 py-1 font-mono text-[11px] text-zinc-300 ring-1 ring-line">
            {Math.round(view.scale * 100)}%
          </div>
          <div className="flex flex-col gap-0.5 rounded bg-panel/90 px-2.5 py-1 ring-1 ring-line">
            <div
              className="h-[3px] rounded-full bg-zinc-300"
              style={{ width: `${ruler.px}px` }}
            />
            <span className="font-mono text-[10px] text-zinc-400">{ruler.label}</span>
          </div>
        </div>

        {/* Controles de zoom */}
        <div className="pointer-events-auto absolute bottom-3 right-3 flex items-center gap-1 rounded-lg bg-panel/90 p-1 ring-1 ring-line">
          <button
            onClick={() => zoomAtCenter(1 / 1.25)}
            className="grid h-7 w-7 place-items-center rounded text-zinc-300 hover:bg-panelHi"
            title="Alejar"
          >
            −
          </button>
          <button
            onClick={() => zoomAtCenter(1.25)}
            className="grid h-7 w-7 place-items-center rounded text-zinc-300 hover:bg-panelHi"
            title="Acercar"
          >
            +
          </button>
          <div className="mx-1 h-4 w-px bg-line" />
          <button
            onClick={fitView}
            className="rounded px-2 py-1 text-[11px] text-zinc-300 hover:bg-panelHi"
            title="Ajustar a pantalla"
          >
            Ajustar
          </button>
          <button
            onClick={() => setView({ scale: 1 })}
            className="rounded px-2 py-1 text-[11px] text-zinc-300 hover:bg-panelHi"
            title="Zoom 100%"
          >
            100%
          </button>
        </div>

        {/* Pista contextual de la herramienta activa */}
        {(tool === 'measure' || tool === 'wire') && (
          <div className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-panel/90 px-3 py-1.5 text-xs text-zinc-300 ring-1 ring-line">
            {tool === 'measure'
              ? measure.length === 1
                ? 'Haz clic en el segundo punto e introduce la medida real…'
                : 'Modo calibración: haz clic en dos puntos de una distancia conocida'
              : wireStart
                ? 'Selecciona el dispositivo de destino para conectar…'
                : 'Modo cableado: haz clic en el dispositivo de origen'}
          </div>
        )}

        {/* Estado vacío */}
        {!background && devices.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="max-w-sm text-center">
              <p className="text-sm font-medium text-zinc-300">Lienzo vacío</p>
              <p className="mt-1 text-xs text-zinc-500">
                Carga un plano base desde la barra superior y arrastra dispositivos
                desde la librería de la izquierda.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Calcula una barra de escala "redonda" para el overlay (objetivo ~60–140px). */
function computeRuler(pxPerMeter: number): { px: number; label: string } {
  const candidates = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500]
  let best = candidates[0]
  for (const m of candidates) {
    const px = m * pxPerMeter
    if (px >= 60 && px <= 160) {
      best = m
      break
    }
    if (px < 60) best = m
  }
  return { px: Math.round(best * pxPerMeter), label: `${best} m` }
}
