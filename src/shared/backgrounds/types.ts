import type { LiveThemePalette } from './palette'

export interface PointerState {
  x: number
  y: number
  tx: number
  ty: number
  vx: number
  vy: number
  nx: number
  ny: number
  active: boolean
}

export interface EngineState {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  isMobile: boolean
  reducedMotion: boolean
  palette: LiveThemePalette
  pointer: PointerState
  isotipoSrc?: string
}

export interface CanvasScene {
  onResize?(state: EngineState): void
  onThemeChange?(state: EngineState): void
  onClick?(state: EngineState, x: number, y: number): void
  draw(state: EngineState, dt: number, t: number): void
}

export interface MountedCanvasEngine {
  destroy(): void
  refreshTheme(): void
}
