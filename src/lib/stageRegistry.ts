import type Konva from 'konva'

/**
 * Registro singleton del Stage de Konva activo.
 * Permite que utilidades externas (p. ej. la exportación a PDF) accedan al
 * lienzo sin necesidad de prop-drilling ni de un contexto de React.
 */
let stage: Konva.Stage | null = null

export const setStage = (s: Konva.Stage | null) => {
  stage = s
}

export const getStage = (): Konva.Stage | null => stage
