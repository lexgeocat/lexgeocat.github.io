import type { TipoFondoCanvas } from './catalog'
import { readLiveThemePalette } from './palette'
import {
  createCatastralScene,
  createConstelacionScene,
  createGeodesica3DScene,
  createOrografia3DScene,
  createParticulasIsotipoScene,
  createTopografiaScene,
} from './geoEngines'
import {
  createAnoNuevoScene,
  createAureoScene,
  createAuroraScene,
  createBoliviaScene,
  createNavidadScene,
} from './galaEngines'
import type { CanvasScene, EngineState, MountedCanvasEngine } from './types'

export * from './catalog'
export * from './palette'
export * from './types'

function createSceneForMode(mode: TipoFondoCanvas): CanvasScene | null {
  switch (mode) {
    case 'topografia':
      return createTopografiaScene()
    case 'geodesica3d':
      return createGeodesica3DScene()
    case 'catastral':
      return createCatastralScene()
    case 'orografia3d':
      return createOrografia3DScene()
    case 'constelacion':
      return createConstelacionScene()
    case 'particulas':
      return createParticulasIsotipoScene()
    case 'bolivia':
      return createBoliviaScene()
    case 'aureo':
      return createAureoScene()
    case 'aurora':
      return createAuroraScene()
    case 'navidad':
      return createNavidadScene()
    case 'anonuevo':
      return createAnoNuevoScene()
    case 'ninguno':
      return null
  }
}

export interface MountCanvasOptions {
  mode: TipoFondoCanvas
  isotipoSrc?: string
  /** Si se pasa un contenedor (ej. vista previa en Admin), mide el contenedor en lugar de window */
  container?: HTMLElement | null
}

/**
 * Monta un motor Canvas 2D/3D con ciclo de vida completo:
 * - DPR cap 1.5 en móvil (<640px) y 2 en escritorio.
 * - Pausa automática con `document.hidden`.
 * - Respeta `prefers-reduced-motion: reduce`.
 * - Reactivo instantáneamente a cambios del motor de temas Verona.
 */
export function mountCanvasEngine(
  canvas: HTMLCanvasElement,
  options: MountCanvasOptions,
): MountedCanvasEngine {
  const ctx = canvas.getContext('2d')
  const scene = createSceneForMode(options.mode)

  if (!ctx || !scene) {
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
    return {
      destroy() {},
      refreshTheme() {},
    }
  }

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const state: EngineState = {
    ctx,
    width: 0,
    height: 0,
    isMobile: false,
    reducedMotion,
    palette: {
      isLight: false,
      primary: [59, 130, 246],
      accent: [56, 189, 248],
      gold: [218, 184, 112],
      emerald: [52, 211, 153],
      ink: [226, 232, 240],
    },
    pointer: {
      x: -9999,
      y: -9999,
      tx: -9999,
      ty: -9999,
      vx: 0,
      vy: 0,
      nx: 0,
      ny: 0,
      active: false,
    },
    isotipoSrc: options.isotipoSrc,
  }

  let rafId = 0
  let initRafId = 0
  let destroyed = false
  let t = 0
  let lastTs = performance.now()
  let resizeTimer: number | null = null

  const applyDimensions = (w: number, h: number) => {
    if (destroyed) return
    const nextW = Math.max(1, Math.round(w))
    const nextH = Math.max(1, Math.round(h))
    const isMobile = nextW < 640
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2)

    state.width = nextW
    state.height = nextH
    state.isMobile = isMobile

    canvas.width = Math.round(nextW * dpr)
    canvas.height = Math.round(nextH * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    scene.onResize?.(state)
    if (reducedMotion) {
      scene.draw(state, 0, 1.2)
    }
  }

  const measureAndResize = () => {
    if (destroyed) return
    if (options.container) {
      const rect = options.container.getBoundingClientRect()
      applyDimensions(rect.width, rect.height)
    } else {
      applyDimensions(window.innerWidth, window.innerHeight)
    }
  }

  const refreshTheme = () => {
    if (destroyed) return
    state.palette = readLiveThemePalette()
    scene.onThemeChange?.(state)
    if (reducedMotion) {
      scene.draw(state, 0, t || 1.2)
    }
  }

  const onPointerMove = (e: PointerEvent) => {
    if (options.container) {
      const r = options.container.getBoundingClientRect()
      const rx = e.clientX - r.left
      const ry = e.clientY - r.top
      state.pointer.tx = rx
      state.pointer.ty = ry
      state.pointer.nx = rx / Math.max(1, r.width) - 0.5
      state.pointer.ny = ry / Math.max(1, r.height) - 0.5
      if (!state.pointer.active) {
        state.pointer.x = rx
        state.pointer.y = ry
      }
      state.pointer.active = true
      return
    }
    state.pointer.tx = e.clientX
    state.pointer.ty = e.clientY
    state.pointer.nx = e.clientX / Math.max(1, state.width) - 0.5
    state.pointer.ny = e.clientY / Math.max(1, state.height) - 0.5
    if (!state.pointer.active) {
      state.pointer.x = e.clientX
      state.pointer.y = e.clientY
    }
    state.pointer.active = true
  }

  const onPointerLeave = () => {
    state.pointer.active = false
  }

  const onPointerDown = (e: PointerEvent) => {
    if (options.container) {
      const r = options.container.getBoundingClientRect()
      scene.onClick?.(state, e.clientX - r.left, e.clientY - r.top)
    } else {
      scene.onClick?.(state, e.clientX, e.clientY)
    }
  }

  const onWindowResize = () => {
    if (resizeTimer !== null) window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(measureAndResize, 120)
  }

  const targetEl: Window | HTMLElement = options.container ?? window
  targetEl.addEventListener('pointermove', onPointerMove as EventListener, { passive: true })
  targetEl.addEventListener('pointerleave', onPointerLeave as EventListener, { passive: true })
  targetEl.addEventListener('pointerdown', onPointerDown as EventListener, { passive: true })
  window.addEventListener('resize', onWindowResize, { passive: true })

  let resizeObs: ResizeObserver | null = null
  if (options.container && 'ResizeObserver' in window) {
    resizeObs = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect
      if (box && box.width > 0 && box.height > 0) {
        applyDimensions(box.width, box.height)
      }
    })
    resizeObs.observe(options.container)
  }

  const themeObs = new MutationObserver(() => {
    refreshTheme()
  })
  themeObs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-color-scheme', 'data-primary', 'data-surface', 'data-theme'],
  })

  let lastDrawTs = 0

  const tick = (now: number) => {
    if (destroyed) return
    rafId = window.requestAnimationFrame(tick)
    if (document.hidden || canvas.style.display === 'none') {
      lastTs = now
      return
    }
    // En pantallas móviles limitamos a ~24fps para proteger el hilo principal y batería
    if (state.isMobile && now - lastDrawTs < 42) {
      return
    }
    lastDrawTs = now
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000))
    lastTs = now
    t += dt

    if (state.pointer.active) {
      const smooth = Math.min(1, dt * 8)
      state.pointer.vx = state.pointer.tx - state.pointer.x
      state.pointer.vy = state.pointer.ty - state.pointer.y
      state.pointer.x += state.pointer.vx * smooth
      state.pointer.y += state.pointer.vy * smooth
    }

    scene.draw(state, dt, t)
  }

  // Diferir lectura inicial de getComputedStyle / dimensiones al siguiente frame para evitar Forced Reflow
  initRafId = window.requestAnimationFrame(() => {
    if (destroyed) return
    state.palette = readLiveThemePalette()
    measureAndResize()
    if (!reducedMotion) {
      lastTs = performance.now()
      rafId = window.requestAnimationFrame(tick)
    }
  })

  return {
    refreshTheme,
    destroy() {
      destroyed = true
      if (initRafId) window.cancelAnimationFrame(initRafId)
      if (rafId) window.cancelAnimationFrame(rafId)
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
      targetEl.removeEventListener('pointermove', onPointerMove as EventListener)
      targetEl.removeEventListener('pointerleave', onPointerLeave as EventListener)
      targetEl.removeEventListener('pointerdown', onPointerDown as EventListener)
      window.removeEventListener('resize', onWindowResize)
      resizeObs?.disconnect()
      themeObs.disconnect()
      ctx.clearRect(0, 0, state.width, state.height)
    },
  }
}
