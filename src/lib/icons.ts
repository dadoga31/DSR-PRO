import type { DeviceType } from '@/types'

/**
 * Registro de iconos SVG de dispositivos de seguridad.
 *
 * Cada entrada contiene únicamente el contenido interno del `<svg>` sobre un
 * viewBox de 32×32. El color de trazo se hereda del `<svg>` raíz; las zonas
 * rellenas usan el token `__C__`, que se sustituye por el color de la capa.
 *
 * El mismo string alimenta dos renderizadores:
 *   1. React inline (panel/leyenda/propiedades) → <DeviceGlyph/>.
 *   2. Konva sobre el lienzo → rasterizado vía `deviceSvgDataUrl()`.
 */
const ICON_BODY: Record<DeviceType, string> = {
  // ───────── CCTV ─────────
  'cctv-dome':
    '<path d="M5 11 H27"/><path d="M9 11 a7 6 0 0 0 14 0"/><circle cx="16" cy="14.6" r="1.7" fill="__C__" stroke="none"/>',
  'cctv-bullet':
    '<rect x="5" y="12" width="15" height="8" rx="2.5"/><circle cx="17.5" cy="16" r="1.7" fill="__C__" stroke="none"/><path d="M21 13 l4 -1.5 v9 l-4 -1.5"/><path d="M10 12 V8 M7 8 H13"/>',
  'cctv-ptz':
    '<circle cx="16" cy="16.5" r="7.5"/><circle cx="16" cy="16.5" r="2.6"/><path d="M16 16.5 V10.5 M16 16.5 H21.5"/><path d="M22 9 a9 9 0 0 1 2 4"/>',
  'cctv-thermal':
    '<rect x="5" y="11" width="12" height="10" rx="2"/><circle cx="11" cy="16" r="2.7"/><path d="M20.5 12 q2.6 4 0 8"/><path d="M24 10 q3.6 6 0 12"/>',

  // ───────── Intrusión ─────────
  'intr-pir':
    '<path d="M11 6 h10 v5 a5 5 0 0 1 -10 0 z"/><path d="M13.5 10.4 h5"/><path d="M11.5 16 l-3 5 M16 17 v5 M20.5 16 l3 5"/>',
  'intr-magnetic':
    '<rect x="5" y="11" width="8" height="10" rx="1.6"/><rect x="19" y="11" width="8" height="10" rx="1.6"/><path d="M13 16 h6" stroke-dasharray="1.6 1.8"/>',
  'intr-barrier':
    '<rect x="5" y="7" width="5" height="18" rx="1.6"/><rect x="22" y="7" width="5" height="18" rx="1.6"/><path d="M10 13 H22 M10 19 H22" stroke-dasharray="2 2.2"/>',
  'intr-keypad':
    '<rect x="9" y="4" width="14" height="24" rx="2.6"/><rect x="11.5" y="7" width="9" height="3.4" rx="1" fill="__C__" stroke="none" opacity="0.5"/><circle cx="13" cy="15" r="1" fill="__C__" stroke="none"/><circle cx="16" cy="15" r="1" fill="__C__" stroke="none"/><circle cx="19" cy="15" r="1" fill="__C__" stroke="none"/><circle cx="13" cy="19" r="1" fill="__C__" stroke="none"/><circle cx="16" cy="19" r="1" fill="__C__" stroke="none"/><circle cx="19" cy="19" r="1" fill="__C__" stroke="none"/><circle cx="13" cy="23" r="1" fill="__C__" stroke="none"/><circle cx="16" cy="23" r="1" fill="__C__" stroke="none"/><circle cx="19" cy="23" r="1" fill="__C__" stroke="none"/>',
  'intr-panel':
    '<rect x="5" y="6" width="22" height="20" rx="2.6"/><path d="M5 11 H27"/><circle cx="9" cy="8.5" r="1" fill="__C__" stroke="none"/><path d="M9 16 H23 M9 19 H23 M9 22 H18"/>',

  // ───────── Incendios ─────────
  'fire-smoke':
    '<circle cx="16" cy="16" r="9.5"/><circle cx="16" cy="16" r="4.6"/><path d="M16 11.4 V6.5 M16 25.5 V20.6 M11.4 16 H6.5 M25.5 16 H20.6"/>',
  'fire-heat':
    '<circle cx="16" cy="16" r="9.5"/><path d="M16 10.5 v5.5"/><circle cx="16" cy="18.6" r="2.4" fill="__C__" stroke="none"/><path d="M18.6 11.5 h2.4 M18.6 14 h2.4"/>',
  'fire-pull':
    '<rect x="6" y="6" width="20" height="20" rx="2.6"/><path d="M10 11.5 H22"/><rect x="10" y="14" width="12" height="6.5" rx="1.6" fill="__C__" stroke="none" opacity="0.85"/>',
  'fire-sounder':
    '<path d="M6 13 h4 l5 -4 v14 l-5 -4 h-4 z"/><path d="M20 11 q3 5 0 10 M23.5 9 q4.5 7 0 14"/>',

  // ───────── Control de Accesos ─────────
  'acc-reader':
    '<rect x="9" y="4" width="14" height="24" rx="2.6"/><rect x="12" y="8" width="8" height="6" rx="1.2"/><path d="M12 19 H20"/><circle cx="16" cy="23.5" r="1.3" fill="__C__" stroke="none"/>',
  'acc-biometric':
    '<path d="M16 8.5 a7.5 7.5 0 0 1 7.5 7.5 v3.5"/><path d="M16 12 a4 4 0 0 1 4 4 v5"/><path d="M16 15.4 a1.6 1.6 0 0 1 1.6 1.6 v5.4"/><path d="M8.5 16 a7.5 7.5 0 0 1 4 -6.5"/><path d="M11.6 22.5 a6.5 6.5 0 0 1 -1.1 -6"/>',
  'acc-maglock':
    '<rect x="7" y="7" width="18" height="6.5" rx="1.6"/><path d="M12 7 V13.5 M16 7 V13.5 M20 7 V13.5"/><rect x="9" y="18" width="14" height="3.6" rx="1.6" fill="__C__" stroke="none" opacity="0.85"/>',
  'acc-turnstile':
    '<circle cx="16" cy="15" r="3"/><path d="M16 12 V5 M16 18 l6.5 3.8 M16 18 l-6.5 3.8"/><path d="M7 26.5 H25"/>',

  // ───────── Redes y Comunicaciones ─────────
  'net-switch':
    '<rect x="3" y="12" width="26" height="9" rx="1.6"/><path d="M6.5 21 v1.8 M10 21 v1.8 M13.5 21 v1.8 M17 21 v1.8 M20.5 21 v1.8 M24 21 v1.8"/><path d="M11 15.3 h9 M18.5 13.8 l1.8 1.5 -1.8 1.5"/><path d="M21 18 h-9 M13.5 16.5 l-1.8 1.5 1.8 1.5"/>',
  'net-switch-poe':
    '<rect x="3" y="12" width="26" height="9" rx="1.6"/><path d="M6.5 21 v1.8 M10 21 v1.8 M13.5 21 v1.8 M17 21 v1.8 M20.5 21 v1.8 M24 21 v1.8"/><path d="M7 16.5 h4 M21 16.5 h4"/><path d="M17 13.5 l-3 4 h2.2 l-1.2 3.5 4 -4.6 h-2.4 l1.4 -2.9 z" fill="__C__" stroke="none"/>',
  'net-rack':
    '<rect x="6.5" y="3" width="19" height="26" rx="1.5"/><path d="M9 8 H23 M9 12 H23 M9 16 H23 M9 20 H23 M9 24 H23"/><circle cx="11" cy="6" r="0.7" fill="__C__" stroke="none"/><circle cx="21" cy="6" r="0.7" fill="__C__" stroke="none"/>',
  'net-router':
    '<rect x="4" y="14" width="24" height="9" rx="2"/><path d="M9 14 V8 M23 14 V8"/><circle cx="9" cy="7" r="1.1" fill="__C__" stroke="none"/><circle cx="23" cy="7" r="1.1" fill="__C__" stroke="none"/><path d="M9 18.5 h14"/><path d="M11 23 v1.8 M16 23 v1.8 M21 23 v1.8"/>',
  'net-patch':
    '<rect x="3" y="11" width="26" height="10" rx="1.5"/><rect x="5.4" y="14" width="2.4" height="3.6" rx="0.4" fill="__C__" stroke="none"/><rect x="8.7" y="14" width="2.4" height="3.6" rx="0.4" fill="__C__" stroke="none"/><rect x="12" y="14" width="2.4" height="3.6" rx="0.4" fill="__C__" stroke="none"/><rect x="15.3" y="14" width="2.4" height="3.6" rx="0.4" fill="__C__" stroke="none"/><rect x="18.6" y="14" width="2.4" height="3.6" rx="0.4" fill="__C__" stroke="none"/><rect x="21.9" y="14" width="2.4" height="3.6" rx="0.4" fill="__C__" stroke="none"/><rect x="25.2" y="14" width="1.4" height="3.6" rx="0.4" fill="__C__" stroke="none"/>',
  'net-ap':
    '<circle cx="16" cy="20.5" r="5.5"/><circle cx="16" cy="20.5" r="1.6" fill="__C__" stroke="none"/><path d="M8.5 13 a10.5 10.5 0 0 1 15 0"/><path d="M11.5 16 a6.5 6.5 0 0 1 9 0"/>',
  'net-nvr':
    '<rect x="4" y="11" width="24" height="10" rx="1.5"/><circle cx="9" cy="16" r="2.4"/><path d="M9 16 v-2.4"/><circle cx="15" cy="16" r="0.9" fill="__C__" stroke="none"/><circle cx="18" cy="16" r="0.9" fill="__C__" stroke="none"/><path d="M21.5 21 v1.8 M24.5 21 v1.8"/>',
  'net-server':
    '<rect x="10" y="5" width="12" height="22" rx="1.6"/><circle cx="16" cy="9" r="1.6"/><path d="M16 8 v1.6"/><path d="M13 14 H19 M13 17 H19 M13 20 H19"/><circle cx="13.5" cy="23.5" r="0.8" fill="__C__" stroke="none"/>',
  'net-ups':
    '<rect x="5" y="9" width="22" height="14" rx="1.6"/><rect x="8" y="13" width="9" height="6" rx="0.8"/><path d="M17 14.5 v3"/><path d="M22.5 12.5 l-2.4 3.6 h2.6 l-1.8 3"/>',
  'net-rj45':
    '<rect x="8" y="5" width="16" height="22" rx="2"/><rect x="12" y="11" width="8" height="6.5" rx="1"/><path d="M14 11 v-1.6 h4 v1.6"/><path d="M14 17.5 v1.6 M18 17.5 v1.6"/>',
}

/** Devuelve el SVG completo de un dispositivo con el color indicado. */
export function deviceSvg(type: DeviceType, color: string, size = 32): string {
  const body = ICON_BODY[type].split('__C__').join(color)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" ` +
    `width="${size}" height="${size}" fill="none" stroke="${color}" ` +
    `stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
  )
}

/** Versión data-URL (UTF-8) para usar como fuente de imagen en Konva. */
export function deviceSvgDataUrl(type: DeviceType, color: string, size = 64): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(deviceSvg(type, color, size))}`
}

export const ALL_DEVICE_TYPES = Object.keys(ICON_BODY) as DeviceType[]
