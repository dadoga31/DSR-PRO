import type { Layer, DeviceCategory } from '@/types'

/** Píxeles (world space) por metro antes de calibrar. */
export const DEFAULT_PPM = 20

/** Límites de zoom del Stage. */
export const MIN_SCALE = 0.06
export const MAX_SCALE = 14
export const ZOOM_STEP = 1.08

/** Tamaño de la rejilla en metros (cada celda). */
export const DEFAULT_GRID_METERS = 1

/** Nombre comercial de la aplicación (marca). */
export const APP_NAME = 'DSR Pro'

/** Tamaño base del icono de un dispositivo en world px. */
export const DEVICE_SIZE = 30

/** Definición inicial de capas (orden de apilado de abajo→arriba). */
export const DEFAULT_LAYERS: Layer[] = [
  { id: 'background', name: 'Plano base', color: '#64748b', visible: true, locked: false },
  { id: 'wiring', name: 'Cableado', color: '#38bdf8', visible: true, locked: false },
  { id: 'cctv', name: 'CCTV', color: '#34d399', visible: true, locked: false },
  { id: 'intrusion', name: 'Intrusión', color: '#fbbf24', visible: true, locked: false },
  { id: 'fire', name: 'Incendios', color: '#f87171', visible: true, locked: false },
  { id: 'access', name: 'Control de Accesos', color: '#c084fc', visible: true, locked: false },
  { id: 'network', name: 'Redes y Comunic.', color: '#818cf8', visible: true, locked: false },
]

/** Color semántico por disciplina. */
export const CATEGORY_COLOR: Record<DeviceCategory, string> = {
  cctv: '#34d399',
  intrusion: '#fbbf24',
  fire: '#f87171',
  access: '#c084fc',
  network: '#818cf8',
}

/** Etiqueta legible por disciplina. */
export const CATEGORY_LABEL: Record<DeviceCategory, string> = {
  cctv: 'CCTV',
  intrusion: 'Intrusión',
  fire: 'Incendios',
  access: 'Accesos',
  network: 'Redes',
}

/** MIME type para el formato MIME del payload de arrastre de la librería. */
export const DND_MIME = 'application/x-planospro-device'
