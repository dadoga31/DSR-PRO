/**
 * Modelo de dominio de DSR Pro.
 * Todas las coordenadas de dispositivos se almacenan en "world space"
 * (coordenadas del lienzo sin escalar). La transformación de zoom/paneo
 * vive únicamente en el Stage de Konva.
 */

export type LayerId =
  | 'background'
  | 'cctv'
  | 'intrusion'
  | 'fire'
  | 'access'
  | 'network'
  | 'wiring'

export type DeviceCategory = 'cctv' | 'intrusion' | 'fire' | 'access' | 'network'

export type DeviceType =
  // CCTV
  | 'cctv-dome'
  | 'cctv-bullet'
  | 'cctv-ptz'
  | 'cctv-thermal'
  // Intrusión
  | 'intr-pir'
  | 'intr-magnetic'
  | 'intr-barrier'
  | 'intr-keypad'
  | 'intr-panel'
  // Incendios
  | 'fire-smoke'
  | 'fire-heat'
  | 'fire-pull'
  | 'fire-sounder'
  // Control de accesos
  | 'acc-reader'
  | 'acc-biometric'
  | 'acc-maglock'
  | 'acc-turnstile'
  // Redes y comunicaciones
  | 'net-switch'
  | 'net-switch-poe'
  | 'net-rack'
  | 'net-router'
  | 'net-patch'
  | 'net-ap'
  | 'net-nvr'
  | 'net-server'
  | 'net-ups'
  | 'net-rj45'

/**
 * Un cono de visión (Field of View). Una cámara puede tener VARIOS conos
 * (p. ej. para cubrir dos pasillos con una sola cámara de forma más estética).
 */
export interface Cone {
  /** Ángulo de apertura en grados (10–350). */
  fov: number
  /** Alcance efectivo en metros. */
  range: number
  /** Opacidad del relleno (0–1). */
  opacity: number
  /** Orientación del cono en grados (0–360). 0° = +X. */
  rotation: number
  /** Dibuja una línea de contorno opaca alrededor del cono. */
  outline?: boolean
  /** Grosor del contorno en px de pantalla (por defecto 2). */
  outlineWidth?: number
  /** Modo pasillo: mini abanico de apertura + haz paralelo (no divergente). */
  corridor?: boolean
  /** Ancho del haz en metros (solo modo pasillo; por defecto 2). */
  width?: number
  /** Oculta este cono en concreto (sin afectar al resto ni a la cámara). */
  hidden?: boolean
}

/** Instancia de un dispositivo colocado en el plano. */
export interface Device {
  id: string
  type: DeviceType
  category: DeviceCategory
  layer: LayerId
  label: string
  /** Posición en world space (px del lienzo, sin escalar). */
  x: number
  y: number
  /** Rotación del ICONO en grados (0–360). Independiente de los conos: permite
   *  mantener el símbolo recto respecto al plano cargado. */
  rotation: number
  /** Factor de escala del icono (1 = tamaño base). */
  scale: number
  /** Color principal: conos, aro del badge y etiqueta. Si se omite, hereda la capa. */
  color?: string
  /** Color del glifo del icono. Si se omite, usa el color claro por defecto. */
  iconColor?: string
  /** Posición personalizada de la etiqueta (world, relativa al centro del
   *  icono). Si se omite, se coloca automáticamente debajo del icono. */
  labelX?: number
  labelY?: number
  /** Conos de visión (solo CCTV). 1 o más; permite cubrir varias zonas. */
  cones?: Cone[]
}

/** Forma de dibujo libre sobre el plano. */
export type ShapeKind = 'line' | 'arrow' | 'rect' | 'circle'

export interface Shape {
  id: string
  kind: ShapeKind
  /** Punto 1: inicio (línea/flecha) o una esquina (rect/círculo). */
  x: number
  y: number
  /** Punto 2: fin (línea/flecha) o esquina opuesta (rect/círculo). */
  x2: number
  y2: number
  stroke: string
  /** Grosor del trazo en world px (escala con el plano). */
  strokeWidth: number
  /** Color de relleno (rect/círculo); si se omite, solo contorno. */
  fill?: string
  /** Trazo discontinuo. */
  dash?: boolean
}

/** Texto/anotación libre colocado sobre el plano. */
export interface TextAnnotation {
  id: string
  x: number
  y: number
  text: string
  color: string
  /** Tamaño en world px (escala con el plano). */
  fontSize: number
  rotation: number
  bold?: boolean
  italic?: boolean
  underline?: boolean
  align?: 'left' | 'center' | 'right'
  font?: 'sans' | 'serif' | 'mono'
}

/** Cableado/conexión magnética entre dos dispositivos. */
export interface Wire {
  id: string
  fromId: string
  toId: string
}

/** Capa de dibujo con control de visibilidad y bloqueo. */
export interface Layer {
  id: LayerId
  name: string
  color: string
  visible: boolean
  locked: boolean
}

/** Imagen de plano base cargada por el usuario. */
export interface BackgroundImage {
  src: string
  width: number
  height: number
  /** Opacidad de la capa de fondo (0–1). */
  opacity: number
}

/** Herramienta activa de la barra superior. */
export type Tool =
  | 'select'
  | 'pan'
  | 'measure'
  | 'wire'
  | 'text'
  | 'shape-line'
  | 'shape-arrow'
  | 'shape-rect'
  | 'shape-circle'

/** Estado de la cámara de visualización (zoom + paneo del Stage). */
export interface ViewState {
  scale: number
  x: number
  y: number
}

/** Metadatos del cajetín de ingeniería para la exportación PDF. */
export interface TitleBlock {
  projectName: string
  author: string
  reference: string
  notes: string
}

/** Documento serializable de un plano (todo lo necesario para reabrirlo). */
export interface PlanDoc {
  devices: Device[]
  wires: Wire[]
  layers: Layer[]
  texts: TextAnnotation[]
  shapes: Shape[]
  background: BackgroundImage | null
  titleBlock: TitleBlock
  pixelsPerMeter: number
  gridMeters: number
}

/* ── Gestor de proyectos: Cliente › Proyecto › Plano ─────── */

export interface Client {
  id: string
  name: string
  contact?: string
  createdAt: number
}

export interface Project {
  id: string
  clientId: string
  name: string
  reference?: string
  createdAt: number
}

export interface Plan {
  id: string
  projectId: string
  name: string
  createdAt: number
  updatedAt: number
  /** Miniatura (data-URL) para la tarjeta del plano. */
  thumbnail?: string
  /** Nº de dispositivos (para la tarjeta sin cargar el documento completo). */
  deviceCount?: number
  /** Documento completo. Solo se carga al abrir el plano (en el listado va vacío). */
  doc?: PlanDoc
}
