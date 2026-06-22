import { useEffect, useState } from 'react'

/**
 * Carga un `HTMLImageElement` a partir de un `src` (data-URL o ruta).
 * Devuelve `undefined` hasta que la imagen termina de cargar.
 *
 * Se usa tanto para el plano de fondo como para rasterizar los iconos SVG
 * de los dispositivos sobre el lienzo de Konva.
 */
export function useImage(src: string | undefined): HTMLImageElement | undefined {
  const [image, setImage] = useState<HTMLImageElement | undefined>(undefined)

  useEffect(() => {
    if (!src) {
      setImage(undefined)
      return
    }
    const img = new window.Image()
    img.crossOrigin = 'anonymous' // evita "tainted canvas" al exportar a PDF
    let cancelled = false
    img.onload = () => {
      if (!cancelled) setImage(img)
    }
    img.src = src
    return () => {
      cancelled = true
    }
  }, [src])

  return image
}
