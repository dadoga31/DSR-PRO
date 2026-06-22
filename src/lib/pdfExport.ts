import { jsPDF } from 'jspdf'
import { useEditorStore } from '@/store/useEditorStore'
import { getStage } from '@/lib/stageRegistry'
import { CATALOG_BY_TYPE, CATALOG_SECTIONS } from '@/data/catalog'
import { APP_NAME, CATEGORY_COLOR } from '@/lib/constants'
import { deviceSvgDataUrl } from '@/lib/icons'
import type { DeviceType } from '@/types'

type RGB = [number, number, number]
const hexToRgb = (hex: string): RGB => {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
/** Mezcla un color hacia blanco (amt: 0 = original, 1 = blanco). */
const tint = (rgb: RGB, amt: number): RGB =>
  rgb.map((c) => Math.round(c + (255 - c) * amt)) as RGB

/** Rasteriza un icono SVG a PNG (con alfa) para incrustarlo en el PDF. */
function svgToPng(type: DeviceType, color: string, px = 64): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = px
      c.height = px
      const ctx = c.getContext('2d')
      if (!ctx) return resolve('')
      ctx.drawImage(img, 0, 0, px, px)
      resolve(c.toDataURL('image/png'))
    }
    img.onerror = () => resolve('')
    img.src = deviceSvgDataUrl(type, color, px)
  })
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r(null)))

/**
 * Exporta el plano actual a un PDF A4 apaisado de alta resolución:
 *  · Página 1 → plano + cajetín de ingeniería (Proyecto, Autor, Fecha, Escala…).
 *  · Página 2 → leyenda automática de los símbolos utilizados.
 */
export async function exportProjectToPdf(): Promise<void> {
  const stage = getStage()
  if (!stage) {
    window.alert('No hay lienzo disponible para exportar.')
    return
  }

  const store = useEditorStore.getState()
  const { titleBlock, devices, layers, pixelsPerMeter, view } = store

  // Deselecciona para no capturar handles/anillos de selección.
  store.selectDevice(null)
  await nextFrame()
  await nextFrame()

  const sw = stage.width()
  const sh = stage.height()
  const planPng = stage.toDataURL({ pixelRatio: 2 })

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 10

  const innerX = M
  const innerY = M
  const innerW = W - 2 * M
  const innerH = H - 2 * M
  const titleH = 26
  const drawingH = innerH - titleH

  // ── Marco del área de dibujo ──────────────────────────
  doc.setDrawColor(40)
  doc.setLineWidth(0.4)
  doc.rect(innerX, innerY, innerW, drawingH)

  // ── Plano (ajustado preservando proporción) ──────────
  const areaX = innerX + 2
  const areaY = innerY + 2
  const areaW = innerW - 4
  const areaH = drawingH - 4
  const imgAspect = sw / sh
  const areaAspect = areaW / areaH
  let imgW = areaW
  let imgH = areaH
  if (imgAspect > areaAspect) imgH = areaW / imgAspect
  else imgW = areaH * imgAspect
  const imgX = areaX + (areaW - imgW) / 2
  const imgY = areaY + (areaH - imgH) / 2
  doc.addImage(planPng, 'PNG', imgX, imgY, imgW, imgH, undefined, 'FAST')

  // ── Cálculo de escala aproximada ──────────────────────
  const worldWidthPx = sw / view.scale
  const meters = worldWidthPx / pixelsPerMeter
  const scaleDenom = (meters * 1000) / imgW
  const scaleLabel =
    isFinite(scaleDenom) && scaleDenom > 0 ? `1:${Math.round(scaleDenom)}` : '—'
  const today = new Date().toLocaleDateString('es-ES')

  // ── Cajetín de ingeniería ─────────────────────────────
  const tbY = innerY + drawingH
  const logoW = 46
  const gridW = 150
  const projW = innerW - gridW - logoW

  const cell = (x: number, y: number, w: number, h: number, label: string, value: string, big = false) => {
    doc.setDrawColor(40)
    doc.setLineWidth(0.3)
    doc.rect(x, y, w, h)
    doc.setFontSize(6)
    doc.setTextColor(120)
    doc.text(label.toUpperCase(), x + 2, y + 4)
    doc.setTextColor(20)
    doc.setFontSize(big ? 13 : 9)
    doc.text(value || '—', x + 2, y + (big ? 12 : 9))
  }

  // Bloque proyecto (grande, a la izquierda)
  cell(innerX, tbY, projW, titleH, 'Proyecto', titleBlock.projectName, true)
  doc.setFontSize(7)
  doc.setTextColor(90)
  doc.text(
    doc.splitTextToSize(titleBlock.notes || 'Plano de instalación de seguridad técnica', projW - 4),
    innerX + 2,
    tbY + 18,
  )

  // Rejilla 2×2: Autor / Fecha · Referencia / Escala
  const gx = innerX + projW
  const colW = gridW / 2
  const rowH = titleH / 2
  cell(gx, tbY, colW, rowH, 'Autor', titleBlock.author)
  cell(gx + colW, tbY, colW, rowH, 'Fecha', today)
  cell(gx, tbY + rowH, colW, rowH, 'Referencia', titleBlock.reference)
  cell(gx + colW, tbY + rowH, colW, rowH, 'Escala', scaleLabel)

  // Logo / pie
  const lx = gx + gridW
  doc.setDrawColor(40)
  doc.rect(lx, tbY, logoW, titleH)
  doc.setFontSize(14)
  doc.setTextColor(20)
  doc.text(APP_NAME, lx + logoW / 2, tbY + 11, { align: 'center' })
  doc.setFontSize(6.5)
  doc.setTextColor(120)
  doc.text('Seguridad Técnica · CAD', lx + logoW / 2, tbY + 16, { align: 'center' })
  doc.text(`Calib. ${pixelsPerMeter.toFixed(1)} px/m`, lx + logoW / 2, tbY + 21, {
    align: 'center',
  })

  // ── Página 2: leyenda profesional de símbolos ─────────
  const usedTypes = Array.from(new Set(devices.map((d) => d.type))) as DeviceType[]
  if (usedTypes.length) {
    // Color del símbolo = color del cono que dejó el usuario (fallback: capa).
    const colorForType = (t: DeviceType) => {
      const first = devices.find((d) => d.type === t)
      return (
        first?.color ??
        layers.find((l) => l.id === CATALOG_BY_TYPE[t].layer)?.color ??
        '#888'
      )
    }
    const pngs: Record<string, string> = {}
    await Promise.all(usedTypes.map(async (t) => (pngs[t] = await svgToPng(t, colorForType(t)))))
    const countOf = (t: DeviceType) => devices.filter((d) => d.type === t).length

    // Geometría de la tabla
    const tableX = innerX + 5
    const tableW = innerW - 10
    const symW = 22
    const qtyW = 24
    const descW = tableW - symW - qtyW
    const headerH = 8
    const bandH = 8
    const rowH = 13
    const bottom = innerY + innerH - 6

    const colHeader = (y: number) => {
      doc.setFillColor(236, 239, 243)
      doc.setDrawColor(205)
      doc.setLineWidth(0.2)
      doc.rect(tableX, y, tableW, headerH, 'FD')
      doc.setFontSize(7.5)
      doc.setTextColor(90)
      doc.text('SÍMBOLO', tableX + symW / 2, y + 5.3, { align: 'center' })
      doc.text('DESCRIPCIÓN', tableX + symW + 3, y + 5.3)
      doc.text('UD.', tableX + symW + descW + qtyW / 2, y + 5.3, { align: 'center' })
      return y + headerH
    }

    const startPage = (cont: boolean) => {
      doc.addPage()
      doc.setDrawColor(40)
      doc.setLineWidth(0.4)
      doc.rect(innerX, innerY, innerW, innerH)
      doc.setFontSize(14)
      doc.setTextColor(20)
      doc.text(cont ? 'LEYENDA DE SÍMBOLOS (cont.)' : 'LEYENDA DE SÍMBOLOS', innerX + 5, innerY + 10)
      // Marca de la aplicación (arriba a la derecha, en todas las páginas)
      doc.setFontSize(11)
      doc.setTextColor(40)
      doc.text(APP_NAME, innerW + innerX - 5, innerY + 8, { align: 'right' })
      if (!cont) {
        doc.setFontSize(7.5)
        doc.setTextColor(120)
        doc.text(titleBlock.projectName || '', innerW + innerX - 5, innerY + 12, { align: 'right' })
      }
      doc.setDrawColor(40)
      doc.setLineWidth(0.3)
      doc.line(innerX, innerY + 14, innerX + innerW, innerY + 14)
      return colHeader(innerY + 19)
    }

    const band = (y: number, title: string, color: string, total: number) => {
      const rgb = hexToRgb(color)
      const t = tint(rgb, 0.8)
      doc.setFillColor(t[0], t[1], t[2])
      doc.setDrawColor(205)
      doc.setLineWidth(0.2)
      doc.rect(tableX, y, tableW, bandH, 'FD')
      doc.setFillColor(rgb[0], rgb[1], rgb[2])
      doc.rect(tableX + 2.6, y + 2.3, 3.4, 3.4, 'F')
      doc.setFontSize(8.5)
      doc.setTextColor(40)
      doc.text(title.toUpperCase(), tableX + 8, y + 5.5)
      doc.setFontSize(7.5)
      doc.setTextColor(90)
      doc.text(`${total} ud.`, tableX + tableW - 3, y + 5.5, { align: 'right' })
      return y + bandH
    }

    const row = (y: number, t: DeviceType) => {
      // bordes de la fila
      doc.setDrawColor(224)
      doc.setLineWidth(0.15)
      doc.line(tableX, y, tableX, y + rowH) // izq
      doc.line(tableX + tableW, y, tableX + tableW, y + rowH) // der
      doc.line(tableX, y + rowH, tableX + tableW, y + rowH) // inferior
      doc.line(tableX + symW, y, tableX + symW, y + rowH) // sep 1
      doc.line(tableX + symW + descW, y, tableX + symW + descW, y + rowH) // sep 2
      // casilla del símbolo
      const boxS = 9
      const bx = tableX + (symW - boxS) / 2
      const by = y + (rowH - boxS) / 2
      doc.setFillColor(250, 250, 251)
      doc.setDrawColor(222)
      doc.rect(bx, by, boxS, boxS, 'FD')
      if (pngs[t]) doc.addImage(pngs[t], 'PNG', bx + 0.7, by + 0.7, boxS - 1.4, boxS - 1.4)
      // descripción + cantidad
      doc.setFontSize(9.5)
      doc.setTextColor(35)
      doc.text(CATALOG_BY_TYPE[t].label, tableX + symW + 3, y + rowH / 2 + 1)
      doc.setFontSize(10)
      doc.text(String(countOf(t)), tableX + symW + descW + qtyW / 2, y + rowH / 2 + 1, {
        align: 'center',
      })
      return y + rowH
    }

    let y = startPage(false)
    const sections = CATALOG_SECTIONS.filter((sec) =>
      usedTypes.some((t) => CATALOG_BY_TYPE[t].category === sec.category),
    )
    for (const sec of sections) {
      const types = usedTypes.filter((t) => CATALOG_BY_TYPE[t].category === sec.category)
      const total = types.reduce((n, t) => n + countOf(t), 0)
      const color = CATEGORY_COLOR[sec.category]
      if (y + bandH + rowH > bottom) y = startPage(true)
      y = band(y, sec.title, color, total)
      for (const t of types) {
        if (y + rowH > bottom) {
          y = startPage(true)
          y = band(y, `${sec.title} (cont.)`, color, total)
        }
        y = row(y, t)
      }
    }
  }

  const safeName = (titleBlock.projectName || 'plano').replace(/[^\w\- ]+/g, '').trim()
  doc.save(`${safeName || 'plano'}.pdf`)
}
