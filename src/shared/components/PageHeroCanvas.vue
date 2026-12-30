<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'

export type PageHeroTheme =
  | 'derecho'
  | 'catastro'
  | 'ordenamiento'
  | 'geografia'
  | 'topogeodesia'
  | 'geomatica'
  | 'desarrollo-software'
  | 'recursos'
  | 'servicios'
  | 'normativa'
  | 'iuriscore'
  | 'blog'
  | 'equipo'
  | 'contacto'
  | 'default'

const props = withDefaults(
  defineProps<{
    theme?: PageHeroTheme | string
  }>(),
  {
    theme: 'default',
  },
)

const canvasRef = ref<HTMLCanvasElement | null>(null)

let rafId = 0
let resizeObs: ResizeObserver | null = null
let intersectObs: IntersectionObserver | null = null
let themeObs: MutationObserver | null = null
let isVisible = true
let reducedMotion = false
let width = 800
let height = 340
let dpr = 1
const ptr = { x: 0, y: 0, tx: 0, ty: 0 }

let pal = {
  copper: '#c87d4b',
  sapphire: '#3b82f6',
  text2: '#94a3b8',
  surface: '#0f172a',
  isLight: false,
}

function readPalette() {
  if (typeof window === 'undefined') return
  const root = document.documentElement
  const cs = getComputedStyle(root)
  pal = {
    copper: cs.getPropertyValue('--copper').trim() || '#c87d4b',
    sapphire: cs.getPropertyValue('--sapphire').trim() || '#3b82f6',
    text2: cs.getPropertyValue('--text2').trim() || '#94a3b8',
    surface: cs.getPropertyValue('--card').trim() || '#0f172a',
    isLight: root.getAttribute('data-color-scheme') === 'light',
  }
}

function rgba(color: string, alpha: number): string {
  const c = color.trim()
  if (c.startsWith('rgb')) {
    const nums = c.match(/\d+(\.\d+)?/g)
    if (nums && nums.length >= 3) return `rgba(${nums[0]}, ${nums[1]}, ${nums[2]}, ${alpha})`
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

function rot3D(x: number, y: number, z: number, rx: number, ry: number, rz = 0) {
  const cy = Math.cos(ry)
  const sy = Math.sin(ry)
  const x1 = x * cy - z * sy
  const z1 = z * cy + x * sy
  const cx = Math.cos(rx)
  const sx = Math.sin(rx)
  const y2 = y * cx - z1 * sx
  const z2 = z1 * cx + y * sx
  const cz = Math.cos(rz)
  const sz = Math.sin(rz)
  return { x: x1 * cz - y2 * sz, y: y2 * cz + x1 * sz, z: z2 }
}

function proj(x: number, y: number, z: number, cx: number, cy: number, scale: number) {
  const d = 4.2
  const k = d / Math.max(1.2, d - z)
  return { x: cx + x * scale * k, y: cy + y * scale * k, z, k }
}

// Geometría compartida: Icosaedro 3D
const PHI = (1 + Math.sqrt(5)) / 2
const ICO_V = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => {
  const l = Math.hypot(x!, y!, z!)
  return [x! / l, y! / l, z! / l] as [number, number, number]
})
const ICO_E: Array<[number, number]> = []
for (let i = 0; i < ICO_V.length; i++) {
  for (let j = i + 1; j < ICO_V.length; j++) {
    const a = ICO_V[i]!
    const b = ICO_V[j]!
    if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.15) ICO_E.push([i, j])
  }
}

function drawAmbientWaves(ctx: CanvasRenderingContext2D, t: number, count = 4) {
  for (let i = 0; i < count; i++) {
    const baseY = height * (0.24 + (i / Math.max(1, count)) * 0.62)
    ctx.strokeStyle = rgba(i % 2 === 0 ? pal.copper : pal.sapphire, pal.isLight ? 0.09 : 0.08)
    ctx.lineWidth = i === 1 ? 1.2 : 0.8
    ctx.beginPath()
    for (let x = 0; x <= width; x += 28) {
      const y = baseY + Math.sin(x * 0.005 + t * 0.7 + i * 1.1) * 18 + Math.cos(x * 0.009 - t * 0.5) * 8
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
}

// 1. DERECHO: Balanza de la Justicia 3D + Anillos de Equilibrio
function sceneDerecho(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  drawAmbientWaves(ctx, t, 3)
  const yaw = Math.sin(t * 0.45) * 0.32 + ptr.x * 0.35
  const pitch = 0.22 + ptr.y * 0.16
  const tilt = Math.sin(t * 1.15) * 0.14

  const P = (x: number, y: number, z: number) => {
    const r = rot3D(x, y, z, pitch, yaw)
    return proj(r.x, r.y, r.z, cx, cy, sc)
  }

  // Anillos orbitales de justicia
  for (const rad of [1.05, 1.32]) {
    ctx.beginPath()
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * Math.PI * 2
      const p = P(Math.cos(a) * rad, 0.58, Math.sin(a) * rad)
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.strokeStyle = rgba(pal.copper, rad > 1.2 ? 0.18 : 0.3)
    ctx.lineWidth = rad > 1.2 ? 0.9 : 1.3
    ctx.stroke()
  }

  // Columna central + pedestal
  const top = P(0, -0.72, 0)
  const bot = P(0, 0.62, 0)
  ctx.strokeStyle = rgba(pal.copper, 0.78)
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(top.x, top.y)
  ctx.lineTo(bot.x, bot.y)
  ctx.stroke()

  // Brazo oscilante de la balanza
  const bx = Math.cos(tilt) * 0.86
  const by = Math.sin(tilt) * 0.86
  const leftEnd = P(-bx, -0.45 - by, 0)
  const rightEnd = P(bx, -0.45 + by, 0)
  const pivot = P(0, -0.45, 0)

  ctx.strokeStyle = pal.copper
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(leftEnd.x, leftEnd.y)
  ctx.lineTo(rightEnd.x, rightEnd.y)
  ctx.stroke()

  // Platillos suspendidos en 3D
  const pans: Array<[number, number]> = [
    [-bx, -0.45 - by],
    [bx, -0.45 + by],
  ]
  for (const [px, py] of pans) {
    const anchor = P(px, py, 0)
    const panY = py + 0.55
    const panRad = 0.27
    // 3 cadenas
    ctx.strokeStyle = rgba(pal.sapphire, 0.55)
    ctx.lineWidth = 1
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + t * 0.4
      const rim = P(px + Math.cos(a) * panRad, panY, Math.sin(a) * panRad)
      ctx.beginPath()
      ctx.moveTo(anchor.x, anchor.y)
      ctx.lineTo(rim.x, rim.y)
      ctx.stroke()
    }
    // Platillo elíptico
    ctx.beginPath()
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2
      const rim = P(px + Math.cos(a) * panRad, panY, Math.sin(a) * panRad)
      if (i === 0) ctx.moveTo(rim.x, rim.y)
      else ctx.lineTo(rim.x, rim.y)
    }
    ctx.fillStyle = rgba(pal.copper, 0.22)
    ctx.strokeStyle = rgba(pal.copper, 0.78)
    ctx.lineWidth = 1.4
    ctx.fill()
    ctx.stroke()
  }

  // Pivote luminoso
  ctx.fillStyle = pal.copper
  ctx.beginPath()
  ctx.arc(pivot.x, pivot.y, 4.5, 0, Math.PI * 2)
  ctx.fill()
}

// 2. CATASTRO: Manzanos y Bloques Prediales Extruidos 3D
function sceneCatastro(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  const yaw = 0.65 + Math.sin(t * 0.28) * 0.24 + ptr.x * 0.35
  const pitch = 0.72 + ptr.y * 0.16
  const P = (x: number, y: number, z: number) => {
    const r = rot3D(x, -z, y, pitch, yaw)
    return proj(r.x, r.y, r.z, cx, cy + sc * 0.12, sc * 0.92)
  }

  const parcels: Array<{ x: number; y: number; w: number; d: number; h: number; accent: boolean }> = [
    { x: -0.62, y: -0.52, w: 0.34, d: 0.32, h: 0.28, accent: false },
    { x: -0.16, y: -0.56, w: 0.36, d: 0.28, h: 0.44, accent: true },
    { x: 0.34, y: -0.48, w: 0.32, d: 0.36, h: 0.24, accent: false },
    { x: -0.58, y: -0.04, w: 0.32, d: 0.36, h: 0.56, accent: true },
    { x: -0.08, y: -0.06, w: 0.38, d: 0.38, h: 0.72, accent: true },
    { x: 0.42, y: 0.0, w: 0.34, d: 0.34, h: 0.38, accent: false },
    { x: -0.48, y: 0.46, w: 0.38, d: 0.3, h: 0.22, accent: false },
    { x: 0.04, y: 0.48, w: 0.32, d: 0.32, h: 0.35, accent: false },
    { x: 0.48, y: 0.46, w: 0.3, d: 0.28, h: 0.18, accent: false },
  ]

  // Anillo perimetral catastral
  ctx.beginPath()
  for (let i = 0; i <= 56; i++) {
    const a = (i / 56) * Math.PI * 2
    const p = P(Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0)
    if (i === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
  }
  ctx.strokeStyle = rgba(pal.copper, 0.24)
  ctx.lineWidth = 1
  ctx.setLineDash([4, 5])
  ctx.stroke()
  ctx.setLineDash([])

  const sorted = [...parcels].sort((a, b) => P(a.x, a.y, 0).z - P(b.x, b.y, 0).z)
  for (const blk of sorted) {
    const h = blk.h * (0.88 + 0.12 * Math.sin(t * 1.4 + blk.x * 4 + blk.y * 3))
    const hw = blk.w * 0.46
    const hd = blk.d * 0.46
    const b0 = P(blk.x - hw, blk.y - hd, 0)
    const b1 = P(blk.x + hw, blk.y - hd, 0)
    const b2 = P(blk.x + hw, blk.y + hd, 0)
    const b3 = P(blk.x - hw, blk.y + hd, 0)
    const t0 = P(blk.x - hw, blk.y - hd, h)
    const t1 = P(blk.x + hw, blk.y - hd, h)
    const t2 = P(blk.x + hw, blk.y + hd, h)
    const t3 = P(blk.x - hw, blk.y + hd, h)

    const col = blk.accent ? pal.copper : pal.sapphire
    const walls = [
      [b0, b1, t1, t0, 0.24],
      [b1, b2, t2, t1, 0.18],
      [b2, b3, t3, t2, 0.2],
      [b3, b0, t0, t3, 0.15],
    ] as const
    for (const [p0, p1, p2, p3, op] of walls) {
      ctx.fillStyle = rgba(col, op)
      ctx.strokeStyle = rgba(col, 0.45)
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.moveTo(p0.x, p0.y)
      ctx.lineTo(p1.x, p1.y)
      ctx.lineTo(p2.x, p2.y)
      ctx.lineTo(p3.x, p3.y)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }

    ctx.fillStyle = rgba(col, blk.accent ? 0.42 : 0.26)
    ctx.strokeStyle = rgba(col, 0.85)
    ctx.lineWidth = 1.1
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

// 3. ORDENAMIENTO TERRITORIAL: Zonificación Urbana Concéntrica 3D
function sceneOrdenamiento(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  const yaw = t * 0.16 + ptr.x * 0.3
  const pitch = 0.84 + ptr.y * 0.14
  const P = (x: number, y: number, z: number) => {
    const r = rot3D(x, -z, y, pitch, yaw)
    return proj(r.x, r.y, r.z, cx, cy + sc * 0.08, sc)
  }

  // Anillos concéntricos de zonificación y uso de suelo
  const rings = [
    { r: 0.35, z: 0.18, col: pal.copper, op: 0.55 },
    { r: 0.68, z: 0.09, col: pal.sapphire, op: 0.42 },
    { r: 1.02, z: 0.02, col: pal.copper, op: 0.3 },
    { r: 1.28, z: 0, col: pal.sapphire, op: 0.2 },
  ]
  for (const rg of rings) {
    ctx.beginPath()
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2
      const p = P(Math.cos(a) * rg.r, Math.sin(a) * rg.r, rg.z)
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.strokeStyle = rgba(rg.col, rg.op)
    ctx.lineWidth = 1.4
    ctx.stroke()
  }

  // Sectores radiales + flujos viales luminosos
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2
    const p0 = P(Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.18)
    const p1 = P(Math.cos(a) * 1.28, Math.sin(a) * 1.28, 0)
    ctx.strokeStyle = rgba(s % 2 === 0 ? pal.copper : pal.sapphire, 0.26)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y)
    ctx.lineTo(p1.x, p1.y)
    ctx.stroke()

    const u = (t * 0.35 + s * 0.13) % 1
    const rad = 0.35 + u * 0.93
    const z = 0.18 * (1 - u)
    const dot = P(Math.cos(a) * rad, Math.sin(a) * rad, z)
    ctx.fillStyle = s % 2 === 0 ? pal.copper : pal.sapphire
    ctx.beginPath()
    ctx.arc(dot.x, dot.y, 2.8, 0, Math.PI * 2)
    ctx.fill()
  }
}

// 4. GEOGRAFÍA: Globo Terráqueo 3D Rotatorio con Meridianos y Paralelos
function sceneGeografia(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  const yaw = t * 0.3 + ptr.x * 0.45
  const pitch = 0.28 + ptr.y * 0.22
  const R = 0.96
  const P = (x: number, y: number, z: number) => {
    const r = rot3D(x, y, z, pitch, yaw)
    return proj(r.x, r.y, r.z, cx, cy, sc)
  }

  // Halo atmosférico
  const halo = ctx.createRadialGradient(cx, cy, sc * 0.35, cx, cy, sc * 1.15)
  halo.addColorStop(0, rgba(pal.sapphire, 0.14))
  halo.addColorStop(1, rgba(pal.sapphire, 0))
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(cx, cy, sc * 1.15, 0, Math.PI * 2)
  ctx.fill()

  // Paralelos (latitud)
  for (let lat = -60; lat <= 60; lat += 24) {
    const phi = (lat * Math.PI) / 180
    const y = Math.sin(phi) * R
    const rr = Math.cos(phi) * R
    ctx.beginPath()
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2
      const p = P(Math.cos(a) * rr, y, Math.sin(a) * rr)
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.strokeStyle = rgba(lat === 0 ? pal.copper : pal.sapphire, lat === 0 ? 0.5 : 0.22)
    ctx.lineWidth = lat === 0 ? 1.4 : 0.9
    ctx.stroke()
  }

  // Meridianos (longitud)
  for (let m = 0; m < 8; m++) {
    const lon = (m / 8) * Math.PI
    ctx.beginPath()
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2
      const p = P(Math.cos(a) * Math.cos(lon) * R, Math.sin(a) * R, Math.cos(a) * Math.sin(lon) * R)
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.strokeStyle = rgba(pal.sapphire, 0.2)
    ctx.lineWidth = 0.85
    ctx.stroke()
  }

  // Baliza Bolivia (16°S)
  const bLat = (16.5 * Math.PI) / 180
  const bLon = -1.1
  const beacon = P(Math.cos(bLat) * Math.cos(bLon) * R, Math.sin(bLat) * R, Math.cos(bLat) * Math.sin(bLon) * R)
  if (beacon.z > -0.25) {
    const pulse = (t * 0.7) % 1
    ctx.strokeStyle = rgba(pal.copper, (1 - pulse) * 0.8)
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(beacon.x, beacon.y, 4 + pulse * 18, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = pal.copper
    ctx.beginPath()
    ctx.arc(beacon.x, beacon.y, 4.2, 0, Math.PI * 2)
    ctx.fill()
  }
}

// 5. TOPOGRAFÍA Y GEODESIA: Malla Montañosa 3D + Satélite GNSS
function sceneTopo(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  const yaw = -0.35 + Math.sin(t * 0.25) * 0.22 + ptr.x * 0.35
  const pitch = 0.72 + ptr.y * 0.16
  const P = (x: number, y: number, z: number) => {
    const r = rot3D(x, -z, y, pitch, yaw)
    return proj(r.x, r.y, r.z, cx, cy + sc * 0.18, sc * 0.96)
  }

  const elev = (x: number, y: number) =>
    Math.exp(-(x * x * 2.4 + y * y * 2.2)) * 0.72 +
    Math.exp(-((x - 0.5) ** 2 * 4.5 + (y + 0.25) ** 2 * 4.2)) * 0.42 +
    Math.sin(x * 3.2 + t * 0.5) * 0.04

  const n = 13
  for (let i = 0; i < n; i++) {
    const y = -0.95 + (i / (n - 1)) * 1.9
    ctx.beginPath()
    for (let j = 0; j < n; j++) {
      const x = -1.1 + (j / (n - 1)) * 2.2
      const p = P(x, y, elev(x, y))
      if (j === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.strokeStyle = rgba(i % 3 === 0 ? pal.copper : pal.sapphire, i % 3 === 0 ? 0.5 : 0.24)
    ctx.lineWidth = i % 3 === 0 ? 1.3 : 0.85
    ctx.stroke()
  }

  // Satélite GNSS orbitando y midiendo la cumbre
  const peak = P(0, 0, elev(0, 0))
  const sat = P(Math.cos(t * 0.7) * 0.95, Math.sin(t * 0.7) * 0.65, 1.05)
  ctx.strokeStyle = rgba(pal.copper, 0.55)
  ctx.lineWidth = 1.2
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.moveTo(sat.x, sat.y)
  ctx.lineTo(peak.x, peak.y)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = pal.copper
  ctx.beginPath()
  ctx.arc(sat.x, sat.y, 4, 0, Math.PI * 2)
  ctx.arc(peak.x, peak.y, 3.5, 0, Math.PI * 2)
  ctx.fill()
}

// 6. GEOMÁTICA: 4 Capas SIG Apiladas Flotando en 3D con Haz LiDAR
function sceneGeomatica(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  const yaw = 0.62 + Math.sin(t * 0.32) * 0.2 + ptr.x * 0.3
  const pitch = 0.74 + ptr.y * 0.14
  const P = (x: number, y: number, z: number) => {
    const r = rot3D(x, -z, y, pitch, yaw)
    return proj(r.x, r.y, r.z, cx, cy + sc * 0.1, sc * 0.95)
  }

  const layers = [-0.28, 0.0, 0.28, 0.56]
  for (let idx = 0; idx < layers.length; idx++) {
    const z = layers[idx]! + Math.sin(t * 1.4 + idx * 0.9) * 0.04
    const s = 0.76
    const p0 = P(-s, -s, z)
    const p1 = P(s, -s, z)
    const p2 = P(s, s, z)
    const p3 = P(-s, s, z)
    const col = idx % 2 === 0 ? pal.sapphire : pal.copper

    ctx.fillStyle = rgba(col, 0.12 + idx * 0.03)
    ctx.strokeStyle = rgba(col, 0.62)
    ctx.lineWidth = 1.35
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y)
    ctx.lineTo(p1.x, p1.y)
    ctx.lineTo(p2.x, p2.y)
    ctx.lineTo(p3.x, p3.y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Detalle temático por capa (curva/vector/nodos)
    const a = P(-0.42, -0.22, z)
    const b = P(0.05, 0.28, z)
    const c = P(0.45, -0.18, z)
    ctx.strokeStyle = rgba(col, 0.75)
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.lineTo(c.x, c.y)
    ctx.stroke()
  }

  // Eje LiDAR vertical conectando las 4 capas
  const beamBot = P(0, 0, -0.35)
  const beamTop = P(0, 0, 0.85)
  ctx.strokeStyle = rgba(pal.copper, 0.7)
  ctx.lineWidth = 1.4
  ctx.setLineDash([3, 4])
  ctx.beginPath()
  ctx.moveTo(beamBot.x, beamBot.y)
  ctx.lineTo(beamTop.x, beamTop.y)
  ctx.stroke()
  ctx.setLineDash([])
}

// 7. DESARROLLO DE SOFTWARE: Icosaedro Geodésico 3D + Nodos API
function sceneSoftware(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  drawAmbientWaves(ctx, t, 3)
  const rx = t * 0.35 + ptr.y * 0.35
  const ry = t * 0.48 + ptr.x * 0.45
  const pts = ICO_V.map(([x, y, z]) => {
    const r = rot3D(x * 0.92, y * 0.92, z * 0.92, rx, ry)
    return proj(r.x, r.y, r.z, cx, cy, sc)
  })

  for (const [i, j] of ICO_E) {
    const a = pts[i]!
    const b = pts[j]!
    const depth = (a.z + b.z + 2) / 4
    ctx.strokeStyle = rgba(i % 2 === 0 ? pal.sapphire : pal.copper, 0.16 + depth * 0.42)
    ctx.lineWidth = 1.15
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!
    ctx.fillStyle = i % 3 === 0 ? pal.copper : pal.sapphire
    ctx.beginPath()
    ctx.arc(p.x, p.y, 3.2 * p.k, 0, Math.PI * 2)
    ctx.fill()
  }

  // Paquete fotónico recorriendo una arista
  const edgeIdx = Math.floor(t * 2) % ICO_E.length
  const [ei, ej] = ICO_E[edgeIdx]!
  const u = (t * 2) % 1
  const pa = pts[ei]!
  const pb = pts[ej]!
  ctx.fillStyle = pal.copper
  ctx.beginPath()
  ctx.arc(pa.x + (pb.x - pa.x) * u, pa.y + (pb.y - pa.y) * u, 4.2, 0, Math.PI * 2)
  ctx.fill()
}

// 8. NORMATIVA: Pirámide Jurídica de Kelsen 3D (4 estratos flotantes)
function sceneNormativa(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  const yaw = t * 0.28 + ptr.x * 0.38
  const pitch = 0.62 + ptr.y * 0.15
  const P = (x: number, y: number, z: number) => {
    const r = rot3D(x, -z, y, pitch, yaw)
    return proj(r.x, r.y, r.z, cx, cy + sc * 0.12, sc)
  }

  const levels = [
    { z: -0.35, s: 0.92, col: pal.sapphire },
    { z: -0.05, s: 0.68, col: pal.sapphire },
    { z: 0.25, s: 0.44, col: pal.copper },
    { z: 0.55, s: 0.2, col: pal.copper },
  ]
  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i]!
    const z = lv.z + Math.sin(t * 1.5 + i * 0.7) * 0.03
    const p0 = P(-lv.s, -lv.s, z)
    const p1 = P(lv.s, -lv.s, z)
    const p2 = P(lv.s, lv.s, z)
    const p3 = P(-lv.s, lv.s, z)

    ctx.fillStyle = rgba(lv.col, 0.16 + i * 0.07)
    ctx.strokeStyle = rgba(lv.col, 0.72)
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y)
    ctx.lineTo(p1.x, p1.y)
    ctx.lineTo(p2.x, p2.y)
    ctx.lineTo(p3.x, p3.y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  const apex = P(0, 0, 0.88)
  ctx.fillStyle = pal.copper
  ctx.beginPath()
  ctx.arc(apex.x, apex.y, 4.5, 0, Math.PI * 2)
  ctx.fill()
}

// 9. SERVICIOS: Colmena Hexagonal de Ingeniería 3D
function sceneServicios(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  const yaw = 0.25 + Math.sin(t * 0.25) * 0.2 + ptr.x * 0.3
  const pitch = 0.75 + ptr.y * 0.14
  const P = (x: number, y: number, z: number) => {
    const r = rot3D(x, -z, y, pitch, yaw)
    return proj(r.x, r.y, r.z, cx, cy + sc * 0.08, sc * 0.95)
  }

  const centers: Array<[number, number]> = [
    [0, 0],
    [0.64, 0], [-0.64, 0],
    [0.32, 0.56], [-0.32, 0.56],
    [0.32, -0.56], [-0.32, -0.56],
  ]

  for (let idx = 0; idx < centers.length; idx++) {
    const [hx, hy] = centers[idx]!
    const z = 0.08 + Math.sin(t * 1.6 + idx * 0.9) * 0.12
    const r = 0.32
    ctx.beginPath()
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6
      const p = P(hx + Math.cos(a) * r, hy + Math.sin(a) * r, z)
      if (k === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.closePath()
    const isCenter = idx === 0
    ctx.fillStyle = rgba(isCenter ? pal.copper : pal.sapphire, isCenter ? 0.26 : 0.12)
    ctx.strokeStyle = rgba(isCenter ? pal.copper : pal.sapphire, isCenter ? 0.8 : 0.45)
    ctx.lineWidth = isCenter ? 1.6 : 1.1
    ctx.fill()
    ctx.stroke()
  }
}

// 10. IURISCORE: Giroscopio Cifrado 3D + Núcleo Local-First
function sceneIurisCore(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  const rings = [
    { rx: t * 0.5, ry: t * 0.35, r: 0.96, col: pal.copper },
    { rx: -t * 0.38, ry: t * 0.55, r: 0.78, col: pal.sapphire },
    { rx: t * 0.28, ry: -t * 0.48, r: 0.6, col: pal.copper },
  ]
  for (const rg of rings) {
    ctx.beginPath()
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * Math.PI * 2
      const rot = rot3D(Math.cos(a) * rg.r, Math.sin(a) * rg.r, 0, rg.rx + ptr.y * 0.25, rg.ry + ptr.x * 0.35)
      const p = proj(rot.x, rot.y, rot.z, cx, cy, sc)
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.strokeStyle = rgba(rg.col, 0.5)
    ctx.lineWidth = 1.4
    ctx.stroke()
  }

  // Núcleo cristalino
  const pulse = 0.85 + 0.15 * Math.sin(t * 2.2)
  const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, sc * 0.35 * pulse)
  coreGrad.addColorStop(0, rgba(pal.copper, 0.55))
  coreGrad.addColorStop(1, rgba(pal.copper, 0))
  ctx.fillStyle = coreGrad
  ctx.beginPath()
  ctx.arc(cx, cy, sc * 0.35 * pulse, 0, Math.PI * 2)
  ctx.fill()
}

// 11. RECURSOS: Láminas / Planos Técnicos Flotantes en 3D
function sceneRecursos(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  drawAmbientWaves(ctx, t, 3)
  for (let i = 0; i < 4; i++) {
    const ang = t * 0.32 + i * 0.55
    const ox = Math.cos(ang) * 0.38
    const oy = Math.sin(ang * 0.9) * 0.22
    const r = rot3D(0, 0, 0, 0.35 + ptr.y * 0.15, -0.4 + i * 0.18 + ptr.x * 0.25)
    const card = (lx: number, ly: number) => {
      const v = rot3D(lx, ly, (i - 1.5) * 0.25, 0.35 + ptr.y * 0.15, -0.35 + i * 0.22 + ptr.x * 0.25)
      return proj(v.x + ox + r.x * 0, v.y + oy, v.z, cx, cy, sc)
    }
    const p0 = card(-0.42, -0.52)
    const p1 = card(0.42, -0.52)
    const p2 = card(0.42, 0.52)
    const p3 = card(-0.42, 0.52)
    const col = i % 2 === 0 ? pal.copper : pal.sapphire
    ctx.fillStyle = rgba(col, 0.11)
    ctx.strokeStyle = rgba(col, 0.52)
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y)
    ctx.lineTo(p1.x, p1.y)
    ctx.lineTo(p2.x, p2.y)
    ctx.lineTo(p3.x, p3.y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
}

// 12. BLOG: Ondas Editoriales Fluidas + Constelación de Conocimiento
function sceneBlog(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  drawAmbientWaves(ctx, t, 5)
  const nodes: Array<{ x: number; y: number }> = []
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + t * 0.22
    const rad = 0.45 + (i % 3) * 0.28
    const rot = rot3D(Math.cos(a) * rad, Math.sin(a) * rad * 0.72, Math.sin(a * 2) * 0.35, 0.4 + ptr.y * 0.2, ptr.x * 0.3)
    const p = proj(rot.x, rot.y, rot.z, cx, cy, sc)
    nodes.push(p)
  }
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]!
    const b = nodes[(i + 1) % nodes.length]!
    const c = nodes[(i + 3) % nodes.length]!
    ctx.strokeStyle = rgba(i % 2 === 0 ? pal.copper : pal.sapphire, 0.28)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(c.x, c.y)
    ctx.stroke()
    ctx.fillStyle = i % 2 === 0 ? pal.copper : pal.sapphire
    ctx.beginPath()
    ctx.arc(a.x, a.y, 3.2, 0, Math.PI * 2)
    ctx.fill()
  }
}

// 13. EQUIPO (Sobre Nosotros): 7 Nodos de Especialidad Orbitando un Núcleo
function sceneEquipo(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  drawAmbientWaves(ctx, t, 3)
  const center = proj(0, 0, 0, cx, cy, sc)
  const pts = []
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + t * 0.25
    const rot = rot3D(Math.cos(a) * 0.92, Math.sin(a) * 0.92, Math.sin(a * 2) * 0.25, 0.55 + ptr.y * 0.2, ptr.x * 0.35)
    pts.push(proj(rot.x, rot.y, rot.z, cx, cy, sc))
  }
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!
    const next = pts[(i + 1) % pts.length]!
    ctx.strokeStyle = rgba(pal.copper, 0.3)
    ctx.lineWidth = 1.1
    ctx.beginPath()
    ctx.moveTo(center.x, center.y)
    ctx.lineTo(p.x, p.y)
    ctx.lineTo(next.x, next.y)
    ctx.stroke()
    ctx.fillStyle = i % 2 === 0 ? pal.copper : pal.sapphire
    ctx.beginPath()
    ctx.arc(p.x, p.y, 4 * p.k, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = pal.copper
  ctx.beginPath()
  ctx.arc(center.x, center.y, 6.5, 0, Math.PI * 2)
  ctx.fill()
}

// 14. CONTACTO: Baliza de Señal Geodésica con Ondas Expansivas 3D
function sceneContacto(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, sc: number) {
  const pitch = 0.78 + ptr.y * 0.14
  const yaw = ptr.x * 0.3
  const P = (x: number, y: number, z: number) => {
    const r = rot3D(x, -z, y, pitch, yaw)
    return proj(r.x, r.y, r.z, cx, cy + sc * 0.1, sc)
  }

  for (let k = 0; k < 4; k++) {
    const phase = (t * 0.42 + k * 0.25) % 1
    const rad = 0.15 + phase * 1.2
    ctx.beginPath()
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * Math.PI * 2
      const p = P(Math.cos(a) * rad, Math.sin(a) * rad, 0)
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.strokeStyle = rgba(k % 2 === 0 ? pal.copper : pal.sapphire, (1 - phase) * 0.65)
    ctx.lineWidth = 1.6
    ctx.stroke()
  }

  const base = P(0, 0, 0)
  const tip = P(0, 0, 0.55)
  ctx.strokeStyle = pal.copper
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(base.x, base.y)
  ctx.lineTo(tip.x, tip.y)
  ctx.stroke()
  ctx.fillStyle = pal.copper
  ctx.beginPath()
  ctx.arc(tip.x, tip.y, 5, 0, Math.PI * 2)
  ctx.fill()
}

function drawFrame(now: number) {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const t = now * 0.001
  ptr.x += (ptr.tx - ptr.x) * 0.06
  ptr.y += (ptr.ty - ptr.y) * 0.06

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  // Posicionar la escultura 3D a la derecha en escritorio para equilibrar el texto de la izquierda
  const cx = width > 780 ? width * 0.78 : width * 0.82
  const cy = height * 0.54
  const sc = Math.min(height * 0.42, width * 0.19, 155)

  switch (props.theme) {
    case 'derecho':
      sceneDerecho(ctx, t, cx, cy, sc)
      break
    case 'catastro':
      sceneCatastro(ctx, t, cx, cy, sc)
      break
    case 'ordenamiento':
      sceneOrdenamiento(ctx, t, cx, cy, sc)
      break
    case 'geografia':
      sceneGeografia(ctx, t, cx, cy, sc)
      break
    case 'topogeodesia':
      sceneTopo(ctx, t, cx, cy, sc)
      break
    case 'geomatica':
      sceneGeomatica(ctx, t, cx, cy, sc)
      break
    case 'desarrollo-software':
      sceneSoftware(ctx, t, cx, cy, sc)
      break
    case 'recursos':
      sceneRecursos(ctx, t, cx, cy, sc)
      break
    case 'servicios':
      sceneServicios(ctx, t, cx, cy, sc)
      break
    case 'normativa':
      sceneNormativa(ctx, t, cx, cy, sc)
      break
    case 'iuriscore':
      sceneIurisCore(ctx, t, cx, cy, sc)
      break
    case 'blog':
      sceneBlog(ctx, t, cx, cy, sc)
      break
    case 'equipo':
      sceneEquipo(ctx, t, cx, cy, sc)
      break
    case 'contacto':
      sceneContacto(ctx, t, cx, cy, sc)
      break
    default:
      sceneBlog(ctx, t, cx, cy, sc)
  }
}

function resize() {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  width = Math.max(1, Math.floor(rect.width))
  height = Math.max(1, Math.floor(rect.height))
  dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2)
  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
}

function loop(now: number) {
  if (!isVisible) return
  drawFrame(now)
  if (!reducedMotion) rafId = requestAnimationFrame(loop)
}

function startLoop() {
  cancelAnimationFrame(rafId)
  if (!isVisible) return
  if (reducedMotion) drawFrame(0)
  else rafId = requestAnimationFrame(loop)
}

function onMove(e: MouseEvent) {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
    ptr.tx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2
    ptr.ty = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2
  }
}

watch(
  () => props.theme,
  () => {
    if (reducedMotion) drawFrame(0)
  },
)

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  readPalette()
  resize()

  if (canvasRef.value) {
    resizeObs = new ResizeObserver(() => {
      resize()
      if (reducedMotion) drawFrame(0)
    })
    resizeObs.observe(canvasRef.value)

    intersectObs = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting)
        if (isVisible) startLoop()
        else cancelAnimationFrame(rafId)
      },
      { threshold: 0.02 },
    )
    intersectObs.observe(canvasRef.value)
  }

  themeObs = new MutationObserver(() => {
    readPalette()
    if (reducedMotion) drawFrame(0)
  })
  themeObs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-color-scheme', 'data-primary', 'data-surface', 'class', 'style'],
  })

  window.addEventListener('mousemove', onMove, { passive: true })
  startLoop()
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  resizeObs?.disconnect()
  intersectObs?.disconnect()
  themeObs?.disconnect()
  window.removeEventListener('mousemove', onMove)
})
</script>

<template>
  <canvas
    ref="canvasRef"
    class="page-hero-canvas"
    aria-hidden="true"
  />
</template>

<style scoped>
.page-hero-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
  z-index: 0;
}
</style>
