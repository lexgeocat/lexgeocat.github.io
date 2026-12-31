<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { HeroMapLayer } from './bolivia-map'
import {
  BOLIVIA_CAPITALS,
  BOLIVIA_POLYGON,
  BOLIVIA_POLYGON_LOD,
  CADASTRAL_PARCELS,
  DATA_ARCS,
  SIRGAS_EDGES,
  TERRAIN_SAMPLES,
  getBoliviaElevation,
  normToLatLon,
  type BoliviaCapital,
} from './bolivia-geo'

const props = withDefaults(
  defineProps<{
    activeLayer?: HeroMapLayer
  }>(),
  {
    activeLayer: null,
  },
)

const canvasRef = ref<HTMLCanvasElement | null>(null)
const isDragging = ref(false)
const userMovedCamera = ref(false)
const hoveredCapital = ref<BoliviaCapital | null>(null)
const cursorCoords = ref({ lat: "16°29'S", lon: "68°08'W" })

function resetCamera() {
  userMovedCamera.value = false
  targetCam.yaw = DEFAULT_3D_YAW
  targetCam.pitch = DEFAULT_3D_PITCH
}

const LAYER_LABELS: Record<Exclude<HeroMapLayer, null>, string> = {
  derecho: 'Derecho · Jurisdicción y Linderos',
  catastro: 'Catastro · Extrusión Predial 3D',
  ordenamiento: 'Ordenamiento · Zonificación Urbana',
  geografia: 'Geografía · Relieve y Meridianos',
  topogeodesia: 'Topografía · Red GNSS SIRGAS-BOL',
  geomatica: 'Geomática · Escáner LiDAR 3D',
  software: 'Software · Flujo Web-GIS en vivo',
}

const activeLayerLabel = computed(() =>
  props.activeLayer ? LAYER_LABELS[props.activeLayer] : null,
)

// ── Estado de cámara 3D / 2D ────────────────────────────────────
const DEFAULT_3D_YAW = -0.32
const DEFAULT_3D_PITCH = 0.88

const cam = {
  yaw: DEFAULT_3D_YAW,
  pitch: DEFAULT_3D_PITCH,
  morph3d: 1, // 1 = 3D completo, 0 = 2D plano
}

const targetCam = {
  yaw: DEFAULT_3D_YAW,
  pitch: DEFAULT_3D_PITCH,
}

const dragStart = { x: 0, y: 0, yaw: 0, pitch: 0 }
const pointer = { x: 0, y: 0, inside: false }

let width = 460
let height = 460
let dpr = 1
let rafId = 0
let lastFrameTs = 0
let isVisible = false
let initialized = false
let reducedMotion = false
let resizeObs: ResizeObserver | null = null
let intersectObs: IntersectionObserver | null = null
let themeObs: MutationObserver | null = null

let colors = {
  copper: '#c87d4b',
  sapphire: '#3b82f6',
  text: '#f1f5f9',
  text2: '#94a3b8',
  surface: '#0f172a',
  border: 'rgba(148,163,184,0.28)',
  isLight: false,
}

function readThemeColors() {
  if (typeof window === 'undefined') return
  const root = document.documentElement
  const cs = getComputedStyle(root)
  colors = {
    copper: cs.getPropertyValue('--copper').trim() || '#c87d4b',
    sapphire: cs.getPropertyValue('--sapphire').trim() || '#3b82f6',
    text: cs.getPropertyValue('--text').trim() || '#f1f5f9',
    text2: cs.getPropertyValue('--text2').trim() || '#94a3b8',
    surface: cs.getPropertyValue('--card').trim() || '#0f172a',
    border: cs.getPropertyValue('--border2').trim() || 'rgba(148,163,184,0.28)',
    isLight: root.getAttribute('data-color-scheme') === 'light',
  }
}

function rgba(color: string, alpha: number): string {
  const c = color.trim()
  if (c.startsWith('rgb')) {
    const nums = c.match(/\d+(\.\d+)?/g)
    if (nums && nums.length >= 3) {
      return `rgba(${nums[0]}, ${nums[1]}, ${nums[2]}, ${alpha})`
    }
  }
  const hex = c.replace('#', '')
  if (hex.length === 3) {
    const r = Number.parseInt(hex[0]! + hex[0]!, 16)
    const g = Number.parseInt(hex[1]! + hex[1]!, 16)
    const b = Number.parseInt(hex[2]! + hex[2]!, 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }
  if (hex.length >= 6) {
    const r = Number.parseInt(hex.slice(0, 2), 16)
    const g = Number.parseInt(hex.slice(2, 4), 16)
    const b = Number.parseInt(hex.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }
  return `rgba(200, 125, 75, ${alpha})`
}

interface Projected {
  x: number
  y: number
  depth: number
  scale: number
}

/**
 * Proyección 3D perspectiva que degrada suavemente a proyección ortográfica 2D
 * cuando cam.pitch -> 0 y cam.morph3d -> 0.
 */
function project(nx: number, ny: number, nz: number): Projected {
  const zEff = nz * cam.morph3d
  const cosY = Math.cos(cam.yaw)
  const sinY = Math.sin(cam.yaw)
  const cosP = Math.cos(cam.pitch)
  const sinP = Math.sin(cam.pitch)

  // Rotación orbital en Y (eje vertical del mapa es Z, plano del mapa es X-Y)
  const rx = nx * cosY - ny * sinY
  const ry = nx * sinY + ny * cosY

  // Inclinación (pitch) alrededor del eje X
  const py = ry * cosP - zEff * sinP
  const pz = ry * sinP + zEff * cosP

  const baseRadius = Math.min(width, height) * 0.305
  const perspDist = 3.55
  const perspectiveFactor = perspDist / (perspDist - pz * 0.72 * cam.morph3d)
  const scale = baseRadius * perspectiveFactor

  return {
    x: width * 0.5 + rx * scale,
    y: height * 0.575 + py * scale,
    depth: pz,
    scale: perspectiveFactor,
  }
}

function drawPolygonPath(
  ctx: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>,
  z: number,
  useRelief = false,
) {
  ctx.beginPath()
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!
    const zVal = useRelief ? z + getBoliviaElevation(p.x, p.y) * 0.08 : z
    const pr = project(p.x, p.y, zVal)
    if (i === 0) ctx.moveTo(pr.x, pr.y)
    else ctx.lineTo(pr.x, pr.y)
  }
  ctx.closePath()
}

function drawRadarFloor(ctx: CanvasRenderingContext2D, t: number) {
  const isLight = colors.isLight
  const isCompact = width < 520
  const ringRadii = [0.64, 0.94, 1.16]

  // Anillos geodésicos proyectados en z = 0
  for (let rIdx = 0; rIdx < ringRadii.length; rIdx++) {
    const rad = ringRadii[rIdx]!
    ctx.beginPath()
    const segs = isCompact ? 40 : 72
    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2
      const pr = project(Math.cos(ang) * rad, Math.sin(ang) * rad, 0)
      if (i === 0) ctx.moveTo(pr.x, pr.y)
      else ctx.lineTo(pr.x, pr.y)
    }
    ctx.strokeStyle =
      rIdx === 1
        ? rgba(colors.copper, isLight ? 0.34 : 0.28)
        : rgba(colors.sapphire, isLight ? 0.22 : 0.2)
    ctx.lineWidth = rIdx === 1 ? 1.2 : 0.85
    ctx.setLineDash(rIdx === 2 ? [4, 6] : rIdx === 0 ? [2, 5] : [])
    ctx.stroke()
  }
  ctx.setLineDash([])

  // Marcas de grados rotatorias en el anillo exterior
  const ticks = 36
  ctx.strokeStyle = rgba(colors.copper, isLight ? 0.32 : 0.28)
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 0; i < ticks; i++) {
    const ang = (i / ticks) * Math.PI * 2 + (cam.morph3d > 0.3 ? t * 0.08 : 0)
    const r0 = i % 3 === 0 ? 1.21 : 1.25
    const r1 = 1.31
    const p0 = project(Math.cos(ang) * r0, Math.sin(ang) * r0, 0)
    const p1 = project(Math.cos(ang) * r1, Math.sin(ang) * r1, 0)
    ctx.moveTo(p0.x, p0.y)
    ctx.lineTo(p1.x, p1.y)
  }
  ctx.stroke()

  // Puntos cardinales N / E / S / W
  const cardinals: Array<{ lbl: string; x: number; y: number }> = [
    { lbl: 'N', x: 0, y: -1.27 },
    { lbl: 'S', x: 0, y: 1.27 },
    { lbl: 'E', x: 1.27, y: 0 },
    { lbl: 'W', x: -1.27, y: 0 },
  ]
  ctx.font = '700 10px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const c of cardinals) {
    const pr = project(c.x, c.y, 0)
    ctx.fillStyle = c.lbl === 'N' ? colors.copper : rgba(colors.text2, 0.72)
    ctx.fillText(c.lbl, pr.x, pr.y)
  }

  // En modo 2D: cono de barrido radar rotatorio (sin cuadrícula)
  if (cam.morph3d < 0.35) {
    const sweepAng = t * 0.9
    const center = project(0, 0, 0)
    const edgeA = project(Math.cos(sweepAng) * 1.25, Math.sin(sweepAng) * 1.25, 0)
    const edgeB = project(Math.cos(sweepAng - 0.55) * 1.25, Math.sin(sweepAng - 0.55) * 1.25, 0)
    const grad = ctx.createRadialGradient(
      center.x,
      center.y,
      4,
      center.x,
      center.y,
      Math.hypot(edgeA.x - center.x, edgeA.y - center.y),
    )
    grad.addColorStop(0, rgba(colors.sapphire, 0.18 * (1 - cam.morph3d)))
    grad.addColorStop(1, rgba(colors.sapphire, 0))
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(center.x, center.y)
    ctx.lineTo(edgeA.x, edgeA.y)
    ctx.lineTo(edgeB.x, edgeB.y)
    ctx.closePath()
    ctx.fill()
  }
}

function drawBolivia3DPrism(ctx: CanvasRenderingContext2D, t: number, layer: HeroMapLayer) {
  const isLight = colors.isLight
  const topZ = 0.13

  // 1. Sombra proyectada en la base
  if (cam.morph3d > 0.05) {
    drawPolygonPath(ctx, BOLIVIA_POLYGON_LOD, -0.04)
    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.11)' : 'rgba(0, 0, 0, 0.42)'
    ctx.fill()
  }

  // 2. Paredes laterales extruidas del prisma 3D de Bolivia
  if (cam.morph3d > 0.08) {
    const poly = BOLIVIA_POLYGON_LOD
    const faces: Array<{ depth: number; b0: Projected; b1: Projected; t1: Projected; t0: Projected }> = []
    for (let i = 0; i < poly.length; i++) {
      const p0 = poly[i]!
      const p1 = poly[(i + 1) % poly.length]!
      const b0 = project(p0.x, p0.y, 0)
      const b1 = project(p1.x, p1.y, 0)
      const t0 = project(p0.x, p0.y, topZ)
      const t1 = project(p1.x, p1.y, topZ)
      faces.push({ depth: (b0.depth + b1.depth) * 0.5, b0, b1, t1, t0 })
    }
    faces.sort((a, b) => a.depth - b.depth)

    for (const f of faces) {
      ctx.beginPath()
      ctx.moveTo(f.b0.x, f.b0.y)
      ctx.lineTo(f.b1.x, f.b1.y)
      ctx.lineTo(f.t1.x, f.t1.y)
      ctx.lineTo(f.t0.x, f.t0.y)
      ctx.closePath()
      const shade = Math.max(0.15, Math.min(0.65, 0.34 + f.depth * 0.22))
      ctx.fillStyle =
        layer === 'derecho'
          ? rgba(colors.copper, shade * 0.72)
          : rgba(colors.sapphire, shade * (isLight ? 0.42 : 0.52))
      ctx.fill()
    }

    // Capa intermedia luminosa (efecto estratos topográficos)
    drawPolygonPath(ctx, BOLIVIA_POLYGON_LOD, topZ * 0.48)
    ctx.strokeStyle = rgba(colors.copper, isLight ? 0.38 : 0.34)
    ctx.lineWidth = 0.85
    ctx.stroke()
  }

  // 3. Superficie superior de Bolivia
  drawPolygonPath(ctx, BOLIVIA_POLYGON, topZ)
  const center = project(0, 0, topZ)
  const rad = Math.min(width, height) * 0.42
  const fillGrad = ctx.createRadialGradient(
    center.x - rad * 0.22,
    center.y - rad * 0.12,
    rad * 0.05,
    center.x,
    center.y,
    rad,
  )
  if (layer === 'derecho') {
    fillGrad.addColorStop(0, rgba(colors.copper, isLight ? 0.38 : 0.44))
    fillGrad.addColorStop(0.65, rgba(colors.copper, isLight ? 0.18 : 0.22))
    fillGrad.addColorStop(1, rgba(colors.sapphire, isLight ? 0.1 : 0.14))
  } else if (layer === 'geomatica') {
    fillGrad.addColorStop(0, rgba(colors.sapphire, isLight ? 0.34 : 0.42))
    fillGrad.addColorStop(1, rgba(colors.copper, isLight ? 0.12 : 0.16))
  } else {
    fillGrad.addColorStop(0, rgba(colors.copper, isLight ? 0.28 : 0.32))
    fillGrad.addColorStop(0.55, rgba(colors.sapphire, isLight ? 0.16 : 0.2))
    fillGrad.addColorStop(1, rgba(colors.copper, isLight ? 0.09 : 0.12))
  }
  ctx.fillStyle = fillGrad
  ctx.fill()

  // Borde superior nítido con resplandor
  ctx.save()
  ctx.strokeStyle = layer === 'geomatica' ? colors.sapphire : colors.copper
  ctx.lineWidth = layer === 'derecho' || layer === 'catastro' ? 2.3 : 1.7
  ctx.shadowColor = rgba(layer === 'geomatica' ? colors.sapphire : colors.copper, 0.55)
  ctx.shadowBlur = layer ? 14 : 8
  ctx.stroke()
  ctx.restore()

  // 4. Relieve topográfico limpio (estratos suaves en reposo; nube LiDAR activa en Geomática)
  const scanY = -1 + ((t * 0.55) % 2)
  const geomActive = layer === 'geomatica'
  const reliefGain = (geomActive ? 0.28 : 0.16) * cam.morph3d

  // Estrato topográfico andino suave (contorno interior limpio)
  if (cam.morph3d > 0.15) {
    drawPolygonPath(ctx, BOLIVIA_POLYGON_LOD, topZ + 0.035, true)
    ctx.strokeStyle = rgba(colors.copper, isLight ? 0.2 : 0.22)
    ctx.lineWidth = 0.9
    ctx.stroke()
  }

  // Nube LiDAR 3D: completa en Geomática, sutil y despejada solo en cumbres andinas en reposo
  for (let si = 0; si < TERRAIN_SAMPLES.length; si++) {
    const s = TERRAIN_SAMPLES[si]!
    if (!geomActive && (s.elev < 0.48 || si % 2 === 1)) continue
    const zPos = topZ + s.elev * reliefGain
    const pr = project(s.x, s.y, zPos)
    const base = project(s.x, s.y, topZ)

    const distScan = Math.abs(s.y - scanY)
    const scanHit = distScan < 0.16 ? 1 - distScan / 0.16 : 0

    if (geomActive && cam.morph3d > 0.2 && s.elev > 0.28) {
      ctx.strokeStyle = rgba(
        scanHit > 0.2 ? colors.sapphire : colors.copper,
        0.18 + s.elev * 0.26 + scanHit * 0.45,
      )
      ctx.lineWidth = 0.9
      ctx.beginPath()
      ctx.moveTo(base.x, base.y)
      ctx.lineTo(pr.x, pr.y)
      ctx.stroke()
    }

    const dotR = (geomActive ? 1.2 + s.elev * 1.4 + scanHit * 1.8 : 1.15 + s.elev * 0.8) * pr.scale
    ctx.fillStyle = geomActive
      ? s.elev > 0.55
        ? rgba(colors.copper, 0.5 + s.elev * 0.4)
        : rgba(colors.sapphire, 0.35 + scanHit * 0.6)
      : rgba(colors.copper, 0.32 + s.elev * 0.25)
    ctx.beginPath()
    ctx.arc(pr.x, pr.y, Math.max(0.8, dotR), 0, Math.PI * 2)
    ctx.fill()
  }

  // Línea de escaneo LiDAR transversal (en Geomática)
  if (geomActive) {
    const pL = project(-0.92, scanY, topZ + 0.08)
    const pR = project(0.92, scanY, topZ + 0.08)
    ctx.save()
    ctx.strokeStyle = rgba(colors.sapphire, 0.85)
    ctx.lineWidth = 2
    ctx.shadowColor = colors.sapphire
    ctx.shadowBlur = 12
    ctx.beginPath()
    ctx.moveTo(pL.x, pL.y)
    ctx.lineTo(pR.x, pR.y)
    ctx.stroke()
    ctx.restore()
  }

  // 5b. Anillos de zonificación urbana 3D cuando Ordenamiento Territorial está activo
  if (layer === 'ordenamiento') {
    const urbanHubs = [BOLIVIA_CAPITALS[0]!, BOLIVIA_CAPITALS[3]!, BOLIVIA_CAPITALS[6]!]
    for (let hIdx = 0; hIdx < urbanHubs.length; hIdx++) {
      const hub = urbanHubs[hIdx]!
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const phase = (t * 0.5 + rIdx * 0.33 + hIdx * 0.2) % 1
        const rad = 0.06 + phase * 0.24
        ctx.beginPath()
        for (let i = 0; i <= 36; i++) {
          const a = (i / 36) * Math.PI * 2
          const p = project(hub.nx + Math.cos(a) * rad, hub.ny + Math.sin(a) * rad, topZ + 0.04)
          if (i === 0) ctx.moveTo(p.x, p.y)
          else ctx.lineTo(p.x, p.y)
        }
        ctx.strokeStyle = rgba(rIdx % 2 === 0 ? colors.copper : colors.sapphire, (1 - phase) * 0.75)
        ctx.lineWidth = 1.4
        ctx.stroke()
      }
    }
  }

  // 5c. Arcos de meridianos/paralelos 3D cuando Geografía está activa
  if (layer === 'geografia') {
    ctx.save()
    ctx.strokeStyle = rgba(colors.sapphire, 0.52)
    ctx.lineWidth = 1.1
    ctx.setLineDash([4, 4])
    for (const lat of [-0.55, -0.15, 0.25, 0.6]) {
      ctx.beginPath()
      for (let i = 0; i <= 24; i++) {
        const nx = -0.9 + (i / 24) * 1.8
        const z = topZ + 0.06 + Math.cos(nx * 1.4) * 0.16
        const p = project(nx, lat, z)
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
      ctx.stroke()
    }
    for (const lon of [-0.5, -0.1, 0.3, 0.65]) {
      ctx.beginPath()
      for (let i = 0; i <= 24; i++) {
        const ny = -0.9 + (i / 24) * 1.8
        const z = topZ + 0.06 + Math.cos(ny * 1.4) * 0.16
        const p = project(lon, ny, z)
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
      ctx.stroke()
    }
    ctx.restore()
  }

  // 5. Bloques catastrales 3D extruidos (activos al explorar Catastro o Derecho para mantener limpio el mapa en reposo)
  const parcelBoost = layer === 'catastro' ? 1 : layer === 'derecho' ? 0.52 : 0
  if (parcelBoost > 0 && cam.morph3d > 0.15) {
    const sorted = [...CADASTRAL_PARCELS].sort(
      (a, b) => project(a.x, a.y, topZ).depth - project(b.x, b.y, topZ).depth,
    )
    for (const blk of sorted) {
      const h = blk.h * parcelBoost * (0.85 + 0.15 * Math.sin(t * 2 + blk.x * 8))
      const hw = blk.w * 0.5
      const hd = blk.d * 0.5
      const z0 = topZ
      const z1 = topZ + h

      const b0 = project(blk.x - hw, blk.y - hd, z0)
      const b1 = project(blk.x + hw, blk.y - hd, z0)
      const b2 = project(blk.x + hw, blk.y + hd, z0)
      const b3 = project(blk.x - hw, blk.y + hd, z0)

      const t0 = project(blk.x - hw, blk.y - hd, z1)
      const t1 = project(blk.x + hw, blk.y - hd, z1)
      const t2 = project(blk.x + hw, blk.y + hd, z1)
      const t3 = project(blk.x - hw, blk.y + hd, z1)

      // 4 caras laterales para solidez al rotar 360°
      const sideWalls: Array<[Projected, Projected, Projected, Projected, string]> = [
        [b0, b1, t1, t0, rgba(colors.copper, layer === 'catastro' ? 0.42 : 0.18)],
        [b1, b2, t2, t1, rgba(colors.sapphire, layer === 'catastro' ? 0.36 : 0.16)],
        [b2, b3, t3, t2, rgba(colors.copper, layer === 'catastro' ? 0.34 : 0.15)],
        [b3, b0, t0, t3, rgba(colors.sapphire, layer === 'catastro' ? 0.3 : 0.14)],
      ]
      for (const [p0, p1, p2, p3, fill] of sideWalls) {
        ctx.fillStyle = fill
        ctx.beginPath()
        ctx.moveTo(p0.x, p0.y)
        ctx.lineTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.lineTo(p3.x, p3.y)
        ctx.closePath()
        ctx.fill()
      }

      // Techo del prisma predial
      ctx.fillStyle = rgba(colors.copper, layer === 'catastro' ? 0.72 : 0.28)
      ctx.strokeStyle = rgba(colors.copper, layer === 'catastro' ? 0.95 : 0.4)
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.moveTo(t0.x, t0.y)
      ctx.lineTo(t1.x, t1.y)
      ctx.lineTo(t2.x, t2.y)
      ctx.lineTo(t3.x, t3.y)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
  }
}

function drawSirgasNetworkAndArcs(ctx: CanvasRenderingContext2D, t: number, layer: HeroMapLayer) {
  const topZ = 0.13
  const reliefGain = 0.19 * cam.morph3d
  const topoActive = layer === 'topogeodesia'
  const softActive = layer === 'software'

  // 1. Malla de triangulación geodésica SIRGAS-BOL
  ctx.save()
  ctx.strokeStyle = rgba(
    topoActive ? colors.copper : colors.sapphire,
    topoActive ? 0.78 : 0.28,
  )
  ctx.lineWidth = topoActive ? 1.35 : 0.8
  ctx.setLineDash(topoActive ? [] : [3, 4])
  ctx.beginPath()
  for (const [i, j] of SIRGAS_EDGES) {
    const a = BOLIVIA_CAPITALS[i]!
    const b = BOLIVIA_CAPITALS[j]!
    const pa = project(a.nx, a.ny, topZ + a.elev * reliefGain)
    const pb = project(b.nx, b.ny, topZ + b.elev * reliefGain)
    ctx.moveTo(pa.x, pa.y)
    ctx.lineTo(pb.x, pb.y)
  }
  ctx.stroke()
  ctx.restore()

  // 2. Arcos 3D elevados de transmisión de datos (Software / Web GIS)
  const arcSpeed = softActive ? 0.52 : 0.24
  for (let idx = 0; idx < DATA_ARCS.length; idx++) {
    const [ai, bi] = DATA_ARCS[idx]!
    const a = BOLIVIA_CAPITALS[ai]!
    const b = BOLIVIA_CAPITALS[bi]!
    const za = topZ + a.elev * reliefGain
    const zb = topZ + b.elev * reliefGain
    const dist = Math.hypot(b.nx - a.nx, b.ny - a.ny)
    const peakZ = Math.max(za, zb) + (0.2 + dist * 0.28) * (softActive ? 1.2 : 1)

    const steps = 24
    ctx.beginPath()
    for (let s = 0; s <= steps; s++) {
      const u = s / steps
      const x = a.nx + (b.nx - a.nx) * u
      const y = a.ny + (b.ny - a.ny) * u
      const z = (1 - u) * za + u * zb + Math.sin(u * Math.PI) * (peakZ - (za + zb) * 0.5)
      const pr = project(x, y, z)
      if (s === 0) ctx.moveTo(pr.x, pr.y)
      else ctx.lineTo(pr.x, pr.y)
    }
    ctx.strokeStyle =
      idx === 0 || softActive
        ? rgba(colors.copper, softActive ? 0.78 : 0.45)
        : rgba(colors.sapphire, 0.36)
    ctx.lineWidth = softActive ? 1.6 : 1.05
    ctx.stroke()

    // Paquete de luz viajando por el arco 3D
    const uPacket = (t * arcSpeed + idx * 0.19) % 1
    const px = a.nx + (b.nx - a.nx) * uPacket
    const py = a.ny + (b.ny - a.ny) * uPacket
    const pz =
      (1 - uPacket) * za +
      uPacket * zb +
      Math.sin(uPacket * Math.PI) * (peakZ - (za + zb) * 0.5)
    const pPr = project(px, py, pz)

    ctx.save()
    ctx.fillStyle = idx % 2 === 0 ? colors.copper : colors.sapphire
    ctx.shadowColor = idx % 2 === 0 ? colors.copper : colors.sapphire
    ctx.shadowBlur = 10
    ctx.beginPath()
    ctx.arc(pPr.x, pPr.y, (softActive ? 3.2 : 2.3) * pPr.scale, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

function drawGnssSatellites(ctx: CanvasRenderingContext2D, t: number, layer: HeroMapLayer) {
  if (cam.morph3d < 0.2) return
  const topoActive = layer === 'topogeodesia'
  const geomActive = layer === 'geomatica'
  const boost = topoActive || geomActive ? 1 : 0.55

  const orbits = [
    { radius: 1.08, zBase: 0.74, tilt: 0.22, speed: 0.45, phase: 0.4, targetIdx: 0 },
    { radius: 1.18, zBase: 0.86, tilt: -0.26, speed: -0.34, phase: 2.5, targetIdx: 6 },
    { radius: 0.96, zBase: 0.66, tilt: 0.16, speed: 0.56, phase: 4.4, targetIdx: 3 },
  ]

  const topZ = 0.13
  const reliefGain = 0.19 * cam.morph3d

  for (const orb of orbits) {
    // Traza orbital elíptica tenue
    ctx.beginPath()
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2
      const ox = Math.cos(a) * orb.radius
      const oy = Math.sin(a) * orb.radius * 0.78
      const oz = orb.zBase + Math.sin(a) * orb.tilt
      const pr = project(ox, oy, oz)
      if (i === 0) ctx.moveTo(pr.x, pr.y)
      else ctx.lineTo(pr.x, pr.y)
    }
    ctx.strokeStyle = rgba(colors.sapphire, 0.14 * boost * cam.morph3d)
    ctx.lineWidth = 0.85
    ctx.setLineDash([3, 6])
    ctx.stroke()
    ctx.setLineDash([])

    // Posición del satélite GNSS
    const ang = t * orb.speed + orb.phase
    const sx = Math.cos(ang) * orb.radius
    const sy = Math.sin(ang) * orb.radius * 0.78
    const sz = orb.zBase + Math.sin(ang) * orb.tilt
    const sPr = project(sx, sy, sz)

    // Haz de triangulación láser hacia capital objetivo
    const cap = BOLIVIA_CAPITALS[orb.targetIdx]!
    const cPr = project(cap.nx, cap.ny, topZ + cap.elev * reliefGain)
    const beamGrad = ctx.createLinearGradient(sPr.x, sPr.y, cPr.x, cPr.y)
    beamGrad.addColorStop(0, rgba(colors.sapphire, 0.52 * boost * cam.morph3d))
    beamGrad.addColorStop(1, rgba(colors.copper, 0.08 * boost * cam.morph3d))
    ctx.strokeStyle = beamGrad
    ctx.lineWidth = topoActive ? 1.25 : 0.8
    ctx.beginPath()
    ctx.moveTo(sPr.x, sPr.y)
    ctx.lineTo(cPr.x, cPr.y)
    ctx.stroke()

    // Cuerpo del satélite (núcleo + paneles solares)
    ctx.save()
    ctx.translate(sPr.x, sPr.y)
    ctx.rotate(ang * 0.6)
    ctx.fillStyle = rgba(colors.sapphire, 0.9 * cam.morph3d)
    ctx.fillRect(-7.5 * sPr.scale, -1.6 * sPr.scale, 5 * sPr.scale, 3.2 * sPr.scale)
    ctx.fillRect(2.5 * sPr.scale, -1.6 * sPr.scale, 5 * sPr.scale, 3.2 * sPr.scale)
    ctx.fillStyle = colors.copper
    ctx.shadowColor = colors.copper
    ctx.shadowBlur = 8
    ctx.beginPath()
    ctx.arc(0, 0, 2.5 * sPr.scale, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

function drawCapitals(ctx: CanvasRenderingContext2D, t: number, layer: HeroMapLayer) {
  const topZ = 0.13
  const reliefGain = 0.19 * cam.morph3d

  let nearest: BoliviaCapital | null = null
  let nearestDist = 26

  const projectedCaps = BOLIVIA_CAPITALS.map((cap) => {
    const zBase = topZ + cap.elev * reliefGain
    const pinTop = zBase + (cap.primary ? 0.14 : 0.055)
    const basePr = project(cap.nx, cap.ny, zBase)
    const topPr = project(cap.nx, cap.ny, pinTop)
    if (pointer.inside) {
      const d = Math.hypot(pointer.x - topPr.x, pointer.y - topPr.y)
      if (d < nearestDist) {
        nearestDist = d
        nearest = cap
      }
    }
    return { cap, basePr, topPr }
  }).sort((a, b) => a.basePr.depth - b.basePr.depth)

  hoveredCapital.value = nearest

  for (const { cap, basePr, topPr } of projectedCaps) {
    const isHovered = hoveredCapital.value?.id === cap.id

    // Pulso sonar en La Paz (y en nodo hovered)
    if (cap.primary || isHovered) {
      const pulsePhase = (t * 0.65) % 1
      const pR = (6 + pulsePhase * 22) * basePr.scale
      ctx.strokeStyle = rgba(colors.copper, (1 - pulsePhase) * 0.7)
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(basePr.x, basePr.y, pR, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Aguja vertical 3D
    if (cam.morph3d > 0.12) {
      ctx.strokeStyle = cap.primary
        ? rgba(colors.copper, 0.9)
        : rgba(colors.sapphire, isHovered ? 0.95 : 0.55)
      ctx.lineWidth = cap.primary ? 1.8 : 1.1
      ctx.beginPath()
      ctx.moveTo(basePr.x, basePr.y)
      ctx.lineTo(topPr.x, topPr.y)
      ctx.stroke()
    }

    // Punto nodal
    const nodePos = cam.morph3d > 0.12 ? topPr : basePr
    ctx.save()
    ctx.fillStyle = cap.primary || isHovered ? colors.copper : colors.sapphire
    ctx.shadowColor = cap.primary || isHovered ? colors.copper : colors.sapphire
    ctx.shadowBlur = cap.primary || isHovered ? 12 : 6
    ctx.beginPath()
    ctx.arc(
      nodePos.x,
      nodePos.y,
      (cap.primary ? 4.4 : isHovered ? 4 : 2.7) * nodePos.scale,
      0,
      Math.PI * 2,
    )
    ctx.fill()

    // Anillo blanco/superficie central
    ctx.fillStyle = colors.isLight ? '#ffffff' : '#0f172a'
    ctx.beginPath()
    ctx.arc(nodePos.x, nodePos.y, (cap.primary ? 1.8 : 1.1) * nodePos.scale, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Etiquetas inteligentes
    const showLabel =
      cap.primary ||
      isHovered ||
      layer === 'topogeodesia' ||
      layer === 'software' ||
      ['SCZ', 'CBB', 'SRE', 'TDD'].includes(cap.code)

    if (showLabel) {
      const label = cap.primary || isHovered ? cap.name.toUpperCase() : cap.code
      ctx.font =
        cap.primary || isHovered
          ? '700 10px "JetBrains Mono", monospace'
          : '600 8.5px "JetBrains Mono", monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      const ly = nodePos.y - (cap.primary ? 9 : 7)

      if (cap.primary || isHovered) {
        const tw = ctx.measureText(label).width + 10
        ctx.fillStyle = rgba(colors.surface, colors.isLight ? 0.92 : 0.86)
        ctx.strokeStyle = rgba(colors.copper, 0.7)
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.roundRect(nodePos.x - tw / 2, ly - 13, tw, 15, 4)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = colors.copper
        ctx.fillText(label, nodePos.x, ly - 1)
      } else {
        ctx.fillStyle = rgba(colors.text2, 0.88)
        ctx.fillText(label, nodePos.x, ly)
      }
    }
  }
}

function renderFrame(now: number) {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const t = now * 0.001

  // Cámara 3D pura con auto-órbita suave
  cam.morph3d = 1
  if (!isDragging.value && !userMovedCamera.value && !reducedMotion) {
    targetCam.yaw = DEFAULT_3D_YAW + Math.sin(t * 0.35) * 0.28
    targetCam.pitch = DEFAULT_3D_PITCH + Math.cos(t * 0.26) * 0.06
  }

  cam.yaw += (targetCam.yaw - cam.yaw) * 0.1
  cam.pitch += (targetCam.pitch - cam.pitch) * 0.1

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const layer = props.activeLayer ?? null
  drawRadarFloor(ctx, t)
  drawBolivia3DPrism(ctx, t, layer)
  drawSirgasNetworkAndArcs(ctx, t, layer)
  drawGnssSatellites(ctx, t, layer)
  drawCapitals(ctx, t, layer)
}

function renderNow() {
  renderFrame(performance.now())
}

function loop(now: number) {
  if (!isVisible) return
  if (document.hidden) {
    rafId = requestAnimationFrame(loop)
    return
  }
  // En pantallas móviles limitamos a ~20fps para reducir drásticamente el consumo de CPU
  const minDelta = width < 640 ? 50 : 16
  if (now - lastFrameTs >= minDelta) {
    lastFrameTs = now
    renderFrame(now)
  }
  if (!reducedMotion) {
    rafId = requestAnimationFrame(loop)
  }
}

function startLoop() {
  cancelAnimationFrame(rafId)
  if (!isVisible) return
  if (reducedMotion) {
    cam.morph3d = 1
    cam.yaw = targetCam.yaw
    cam.pitch = targetCam.pitch
    renderNow()
  } else {
    rafId = requestAnimationFrame(loop)
  }
}

function resize(knownW?: number, knownH?: number) {
  const canvas = canvasRef.value
  if (!canvas) return
  let nextW = knownW
  let nextH = knownH
  if (nextW === undefined || nextH === undefined) {
    const rect = canvas.getBoundingClientRect()
    nextW = rect.width
    nextH = rect.height
  }
  const w = Math.max(240, Math.floor(nextW))
  const h = Math.max(240, Math.floor(nextH))
  if (w === width && h === height && canvas.width > 0) return
  width = w
  height = h
  dpr = Math.min(window.devicePixelRatio || 1, width < 520 ? 1.5 : 2)
  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
}

function onPointerDown(e: PointerEvent) {
  const el = canvasRef.value
  if (!el) return
  isDragging.value = true
  userMovedCamera.value = true
  dragStart.x = e.clientX
  dragStart.y = e.clientY
  dragStart.yaw = targetCam.yaw
  dragStart.pitch = targetCam.pitch
  el.setPointerCapture?.(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  const el = canvasRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  pointer.x = e.clientX - rect.left
  pointer.y = e.clientY - rect.top
  pointer.inside = true

  // Actualizar coordenadas aproximadas sobre Bolivia
  const baseRadius = Math.min(width, height) * 0.305
  const nx = Math.max(-1, Math.min(1, (pointer.x - width * 0.5) / baseRadius))
  const ny = Math.max(-1, Math.min(1, (pointer.y - height * 0.575) / baseRadius))
  cursorCoords.value = normToLatLon(nx, ny)

  if (isDragging.value) {
    const dx = e.clientX - dragStart.x
    const dy = e.clientY - dragStart.y
    targetCam.yaw = dragStart.yaw + dx * 0.0085
    targetCam.pitch = Math.max(0.32, Math.min(1.26, dragStart.pitch + dy * 0.0065))
    if (reducedMotion) {
      cam.yaw = targetCam.yaw
      cam.pitch = targetCam.pitch
      renderNow()
    }
  }
}

function onPointerUp(e: PointerEvent) {
  if (!isDragging.value) return
  isDragging.value = false
  canvasRef.value?.releasePointerCapture?.(e.pointerId)
}

function onPointerLeave() {
  pointer.inside = false
  hoveredCapital.value = null
  isDragging.value = false
}

watch(
  () => props.activeLayer,
  () => {
    if (reducedMotion) renderNow()
  },
)

let mountRafId = 0

function ensureInitialized() {
  if (initialized) return
  initialized = true
  readThemeColors()
  resize()
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (canvasRef.value) {
    resizeObs = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect
      if (box && box.width > 0 && box.height > 0) {
        if (!initialized && isVisible) {
          initialized = true
          readThemeColors()
        }
        resize(box.width, box.height)
        if (reducedMotion && isVisible) renderNow()
      }
    })
    resizeObs.observe(canvasRef.value)

    intersectObs = new IntersectionObserver(
      (entries) => {
        const visibleNow = Boolean(entries[0]?.isIntersecting)
        isVisible = visibleNow
        if (visibleNow) {
          mountRafId = requestAnimationFrame(() => {
            if (!isVisible) return
            ensureInitialized()
            startLoop()
          })
        } else {
          cancelAnimationFrame(mountRafId)
          cancelAnimationFrame(rafId)
        }
      },
      { threshold: 0.01, rootMargin: '80px' },
    )
    intersectObs.observe(canvasRef.value)
  }

  themeObs = new MutationObserver(() => {
    if (!initialized) return
    readThemeColors()
    if (reducedMotion && isVisible) renderNow()
  })
  themeObs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-color-scheme', 'data-primary', 'data-surface', 'class', 'style'],
  })
})

onUnmounted(() => {
  cancelAnimationFrame(mountRafId)
  cancelAnimationFrame(rafId)
  resizeObs?.disconnect()
  intersectObs?.disconnect()
  themeObs?.disconnect()
})
</script>

<template>
  <div
    class="bol-stage is-3d"
    :class="{ 'is-dragging': isDragging }"
  >
    <canvas
      ref="canvasRef"
      class="bol-stage__canvas"
      role="img"
      aria-label="Mapa topográfico interactivo en 3D de Bolivia con red geodésica SIRGAS-BOL y satélites GNSS"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @pointerleave="onPointerLeave"
    />

    <!-- HUD superior integrado sobre el mapa: telemetría + reset de órbita -->
    <div class="bol-stage__hud-top">
      <span
        v-if="activeLayerLabel"
        class="bol-stage__pill is-accent"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-layer-group"
        /> {{ activeLayerLabel }}
      </span>
      <span
        v-else-if="hoveredCapital"
        class="bol-stage__pill is-accent"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-location-dot"
        />
        {{ hoveredCapital.name }} · {{ hoveredCapital.lat }} {{ hoveredCapital.lon }}
      </span>
      <span
        v-else
        class="bol-stage__pill"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-cube"
        />
        SIRGAS-BOL 3D · {{ cursorCoords.lat }} {{ cursorCoords.lon }}
      </span>

      <button
        v-if="userMovedCamera"
        type="button"
        class="bol-stage__reset"
        title="Restablecer órbita 3D"
        aria-label="Restablecer órbita 3D"
        @click="resetCamera"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-rotate-left"
        />
      </button>
    </div>
  </div>
</template>

<style scoped>
.bol-stage {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}

.bol-stage__canvas {
  width: 100%;
  height: 100%;
  display: block;
  touch-action: pan-y;
}

.bol-stage.is-3d .bol-stage__canvas {
  cursor: grab;
}

.bol-stage.is-3d.is-dragging .bol-stage__canvas {
  cursor: grabbing;
}

.bol-stage.is-2d .bol-stage__canvas {
  cursor: crosshair;
}

.bol-stage__hud-top {
  position: absolute;
  top: 72px;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  z-index: 4;
  white-space: nowrap;
}

.bol-stage__switch {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--card) 86%, transparent);
  backdrop-filter: blur(12px);
  border: 1px solid var(--border2);
  box-shadow: var(--sh);
}

.bol-stage__sw-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--text2);
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: background 0.18s, color 0.18s;
}

.bol-stage__sw-btn:hover {
  color: var(--text);
}

.bol-stage__sw-btn.is-active {
  background: var(--copper);
  color: #fff;
}

.bol-stage__reset {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid var(--border2);
  background: color-mix(in srgb, var(--card) 88%, transparent);
  backdrop-filter: blur(10px);
  color: var(--text2);
  display: grid;
  place-items: center;
  cursor: pointer;
  font-size: 0.72rem;
  transition: border-color 0.18s, color 0.18s;
}

.bol-stage__reset:hover {
  border-color: var(--copper);
  color: var(--copper);
}

.bol-stage__hud-bottom {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 4;
  pointer-events: none;
  white-space: nowrap;
}

.bol-stage__pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--card) 86%, transparent);
  backdrop-filter: blur(10px);
  border: 1px solid var(--border2);
  color: var(--text2);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  box-shadow: var(--sh);
}

.bol-stage__pill.is-accent {
  border-color: var(--copper);
  color: var(--copper);
}

@media (max-width: 1120px) {
  .bol-stage {
    grid-column: 1 / -1;
    width: 100%;
    max-width: 420px;
    height: 320px;
    justify-self: center;
  }

  .bol-stage__hud-top {
    top: 8px;
  }
}
</style>
