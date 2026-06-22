import type { DeviceCategory, DeviceType, LayerId } from '@/types'

export interface CatalogItem {
  type: DeviceType
  category: DeviceCategory
  /** Capa por defecto donde se coloca el dispositivo. */
  layer: LayerId
  label: string
  /** Cono FoV inicial (solo CCTV); la rotación se asigna al colocarlo. */
  cone?: { fov: number; range: number; opacity: number }
}

const cone = (fov: number, range: number) => ({ fov, range, opacity: 0.18 })

export const CATALOG: CatalogItem[] = [
  // CCTV — cada tipo trae un campo de visión realista por defecto
  { type: 'cctv-dome', category: 'cctv', layer: 'cctv', label: 'Domo', cone: cone(110, 12) },
  { type: 'cctv-bullet', category: 'cctv', layer: 'cctv', label: 'Bullet', cone: cone(75, 25) },
  { type: 'cctv-ptz', category: 'cctv', layer: 'cctv', label: 'PTZ', cone: cone(90, 40) },
  { type: 'cctv-thermal', category: 'cctv', layer: 'cctv', label: 'Térmica', cone: cone(40, 60) },

  // Intrusión
  { type: 'intr-pir', category: 'intrusion', layer: 'intrusion', label: 'Volumétrico PIR' },
  { type: 'intr-magnetic', category: 'intrusion', layer: 'intrusion', label: 'Contacto magnético' },
  { type: 'intr-barrier', category: 'intrusion', layer: 'intrusion', label: 'Barrera IR' },
  { type: 'intr-keypad', category: 'intrusion', layer: 'intrusion', label: 'Teclado' },
  { type: 'intr-panel', category: 'intrusion', layer: 'intrusion', label: 'Central' },

  // Incendios
  { type: 'fire-smoke', category: 'fire', layer: 'fire', label: 'Detector de humo' },
  { type: 'fire-heat', category: 'fire', layer: 'fire', label: 'Detector térmico' },
  { type: 'fire-pull', category: 'fire', layer: 'fire', label: 'Pulsador' },
  { type: 'fire-sounder', category: 'fire', layer: 'fire', label: 'Sirena estrob.' },

  // Control de Accesos
  { type: 'acc-reader', category: 'access', layer: 'access', label: 'Lectora' },
  { type: 'acc-biometric', category: 'access', layer: 'access', label: 'Biométrico' },
  { type: 'acc-maglock', category: 'access', layer: 'access', label: 'Electroimán' },
  { type: 'acc-turnstile', category: 'access', layer: 'access', label: 'Torno' },

  // Redes y Comunicaciones
  { type: 'net-switch', category: 'network', layer: 'network', label: 'Switch' },
  { type: 'net-switch-poe', category: 'network', layer: 'network', label: 'Switch PoE' },
  { type: 'net-rack', category: 'network', layer: 'network', label: 'Rack / Armario' },
  { type: 'net-router', category: 'network', layer: 'network', label: 'Router' },
  { type: 'net-patch', category: 'network', layer: 'network', label: 'Patch panel' },
  { type: 'net-ap', category: 'network', layer: 'network', label: 'Punto de acceso' },
  { type: 'net-nvr', category: 'network', layer: 'network', label: 'Grabador NVR' },
  { type: 'net-server', category: 'network', layer: 'network', label: 'Servidor' },
  { type: 'net-ups', category: 'network', layer: 'network', label: 'SAI' },
  { type: 'net-rj45', category: 'network', layer: 'network', label: 'Roseta RJ45' },
]

export const CATALOG_BY_TYPE: Record<DeviceType, CatalogItem> = CATALOG.reduce(
  (acc, item) => {
    acc[item.type] = item
    return acc
  },
  {} as Record<DeviceType, CatalogItem>,
)

/** Orden y etiqueta de las secciones del panel de la librería. */
export const CATALOG_SECTIONS: { category: DeviceCategory; title: string }[] = [
  { category: 'cctv', title: 'CCTV / Videovigilancia' },
  { category: 'intrusion', title: 'Intrusión' },
  { category: 'fire', title: 'Detección de Incendios' },
  { category: 'access', title: 'Control de Accesos' },
  { category: 'network', title: 'Redes y Comunicaciones' },
]
