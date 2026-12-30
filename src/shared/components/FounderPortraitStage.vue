<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

defineProps<{
  photo: string
  alt: string
  badgeNumber?: number | string
  badgeLabel?: string
}>()

const wrapRef = ref<HTMLElement | null>(null)
const bgCanvasRef = ref<HTMLCanvasElement | null>(null)
const fgCanvasRef = ref<HTMLCanvasElement | null>(null)
const portraitOffset = ref({ x: 0, y: 0 })

let rafId = 0
let resizeObs: ResizeObserver | null = null
let intersectObs: IntersectionObserver | null = null
let themeObs: MutationObserver | null = null
let isVisible = true
let reducedMotion = false

let W = 420
let H = 460
let dpr = 1
const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
const pulses: Array<{ x: number; y: number; r: number; alpha: number }> = []

let pal = {
  c1: [29, 78, 216] as [number, number, number],
  c2: [16, 185, 129] as [number, number, number],
  isLight: false,
}

function parseColorRgb(color: string, fallback: [number, number, number]): [number, number, number] {
  const c = color.trim()
  if (c.startsWith('rgb')) {
    const nums = c.match(/\d+(\.\d+)?/g)
    if (nums && nums.length >= 3) {
      return [Number(nums[0]), Number(nums[1]), Number(nums[2])]
    }
  }
  const hex = c.replace('#', '')
  if (hex.length === 3) {
    return [
      Number.parseInt(hex[0]! + hex[0]!, 16),
      Number.parseInt(hex[1]! + hex[1]!, 16),
      Number.parseInt(hex[2]! + hex[2]!, 16),
    ]
  }
  if (hex.length >= 6) {
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    ]
  }
  return fallback
}

function readThemePalette() {
  if (typeof window === 'undefined') return
  const root = document.documentElement
  const cs = getComputedStyle(root)
  const copper = cs.getPropertyValue('--copper').trim() || cs.getPropertyValue('--primario').trim()
  const sapphire = cs.getPropertyValue('--sapphire').trim()
  pal = {
    c1: parseColorRgb(copper, [52, 211, 153]),
    c2: parseColorRgb(sapphire, [99, 102, 241]),
    isLight: root.getAttribute('data-color-scheme') === 'light',
  }
}

function rgba(rgb: [number, number, number], a: number) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(3)})`
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

function rotate3D(x: number, y: number, z: number, rx: number, ry: number, rz: number) {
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

function project(x: number, y: number, z: number, cx: number, cy: number, camZ: number) {
  const scale = camZ / Math.max(120, camZ + z)
  return { x: cx + x * scale, y: cy + y * scale, z, scale }
}

// Partículas orbitales 3D
const STARS = Array.from({ length: 42 }, (_, idx) => {
  const theta = (idx * 2.399963) % (Math.PI * 2)
  const phi = Math.acos(1 - (2 * (idx + 0.5)) / 42)
  const radius = 0.72 + ((idx * 37) % 100) * 0.0085
  return {
    bx: Math.sin(phi) * Math.cos(theta) * radius,
    by: Math.cos(phi) * radius * 0.8,
    bz: Math.sin(phi) * Math.sin(theta) * radius,
    size: 1.1 + ((idx * 17) % 10) * 0.16,
    speed: 0.12 + ((idx * 13) % 10) * 0.02,
    phase: idx * 0.63,
    tint: idx % 3 === 0 ? 2 : 1,
  }
})

// Icosaedro wireframe discreto en esquina superior derecha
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

const ORBITS = [
  { rMult: 0.98, rx: 1.14, ry: 0.16, rz: 0.24, speed: 0.28, segs: 96, dashed: false, dots: 3, width: 1.35 },
  { rMult: 1.18, rx: 1.32, ry: -0.34, rz: -0.18, speed: -0.18, segs: 88, dashed: true, dots: 2, width: 1.05 },
  { rMult: 0.78, rx: 0.92, ry: 0.56, rz: 0.38, speed: 0.34, segs: 80, dashed: false, dots: 2, width: 1.0 },
]

function drawScene(now: number) {
  const bg: CanvasRenderingContext2D | null = bgCanvasRef.value?.getContext('2d') ?? null
  const fg: CanvasRenderingContext2D | null = fgCanvasRef.value?.getContext('2d') ?? null
  if (!bg || !fg) return

  const t = now * 0.001
  pointer.x += (pointer.tx - pointer.x) * 0.07
  pointer.y += (pointer.ty - pointer.y) * 0.07

  bg.setTransform(dpr, 0, 0, dpr, 0, 0)
  fg.setTransform(dpr, 0, 0, dpr, 0, 0)
  bg.clearRect(0, 0, W, H)
  fg.clearRect(0, 0, W, H)

  const cx = W * 0.5
  const cy = H * 0.5
  const faceX = W * 0.5
  const faceY = H * 0.3
  const safeRx = Math.max(72, W * 0.22)
  const safeRy = Math.max(95, H * 0.26)
  const baseR = Math.min(W, H) * 0.42
  const camZ = baseR * 3.1

  // 1. Halo atmosférico dinámico adaptado al tema activo
  const lx = cx + pointer.x * 30
  const ly = cy - baseR * 0.08 + pointer.y * 22
  const halo = bg.createRadialGradient(lx, ly, baseR * 0.06, lx, ly, baseR * 1.25)
  halo.addColorStop(0, rgba(pal.c1, pal.isLight ? 0.3 : 0.38))
  halo.addColorStop(0.5, rgba(pal.c2, pal.isLight ? 0.14 : 0.18))
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)')
  bg.fillStyle = halo
  bg.fillRect(0, 0, W, H)

  // 2. Icosaedro wireframe flotando en esquina superior derecha
  const icoR = baseR * 0.24
  const icoCx = W * 0.85 - pointer.x * 10
  const icoCy = H * 0.16 + Math.sin(t * 0.9) * 6
  const projIco = ICO_V.map(([x, y, z]) => {
    const rv = rotate3D(x * icoR, y * icoR, z * icoR, t * 0.34, t * 0.45, 0.2)
    return project(rv.x, rv.y, rv.z, icoCx, icoCy, 600)
  })
  bg.lineWidth = 0.85
  for (const [a, b] of ICO_E) {
    const pa = projIco[a]!
    const pb = projIco[b]!
    const depth = ((pa.z + pb.z) / 2 + icoR) / (2 * icoR)
    bg.strokeStyle = rgba(pal.c1, 0.1 + (1 - depth) * 0.22)
    bg.beginPath()
    bg.moveTo(pa.x, pa.y)
    bg.lineTo(pb.x, pb.y)
    bg.stroke()
  }

  // 3. Constelación de partículas 3D
  const pStars = STARS.map((s) => {
    const ang = t * s.speed + s.phase
    const rot = rotate3D(
      s.bx * baseR * 1.15,
      s.by * baseR * 0.95 + Math.sin(ang * 1.4) * 8,
      s.bz * baseR,
      pointer.y * 0.18,
      t * 0.09 + pointer.x * 0.28,
      0,
    )
    const p = project(rot.x, rot.y, rot.z, cx, cy, camZ)
    return { ...p, size: s.size, tint: s.tint, alpha: Math.max(0.18, Math.min(0.85, (p.scale - 0.55) * 1.25)) }
  })

  for (let i = 0; i < pStars.length; i++) {
    const a = pStars[i]!
    for (let j = i + 1; j < pStars.length; j++) {
      const b = pStars[j]!
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      if (dist < 78 && a.z > -baseR * 0.3 && b.z > -baseR * 0.3) {
        bg.strokeStyle = rgba(pal.c1, (1 - dist / 78) * 0.16)
        bg.lineWidth = 0.7
        bg.beginPath()
        bg.moveTo(a.x, a.y)
        bg.lineTo(b.x, b.y)
        bg.stroke()
      }
    }
    const isFrontStar = a.z < -baseR * 0.42
    const starCtx: CanvasRenderingContext2D = isFrontStar ? fg : bg
    let alpha = a.alpha
    if (isFrontStar) {
      const dFace = Math.hypot((a.x - faceX) / (safeRx * 0.95), (a.y - faceY) / (safeRy * 0.95))
      alpha *= smoothstep(0.65, 1.35, dFace)
    }
    if (alpha <= 0.02) continue
    starCtx.fillStyle = rgba(a.tint === 1 ? pal.c1 : pal.c2, alpha)
    starCtx.beginPath()
    starCtx.arc(a.x, a.y, a.size * a.scale, 0, Math.PI * 2)
    starCtx.fill()
  }

  // 4. Anillos orbitales 3D con oclusión real alrededor del retrato
  for (let idx = 0; idx < ORBITS.length; idx++) {
    const orb = ORBITS[idx]!
    const R = baseR * orb.rMult
    const rx = orb.rx + pointer.y * 0.22
    const ry = orb.ry + pointer.x * 0.3
    const rz = orb.rz + Math.sin(t * 0.24 + idx) * 0.04

    let prev: { x: number; y: number; z: number; scale: number } | null = null
    for (let i = 0; i <= orb.segs; i++) {
      const a = (i / orb.segs) * Math.PI * 2
      const rv = rotate3D(Math.cos(a) * R, Math.sin(a) * R, 0, rx, ry, rz)
      const p = project(rv.x, rv.y, rv.z, cx, cy, camZ)

      if (prev && (!orb.dashed || i % 3 !== 0)) {
        const isFront = p.z < 0
        const target = isFront ? fg : bg
        const depthNorm = Math.max(0, Math.min(1, (-p.z + R) / (2 * R)))
        let alpha = isFront ? 0.18 + depthNorm * 0.36 : 0.09 + depthNorm * 0.2

        if (isFront) {
          const mx = (prev.x + p.x) * 0.5
          const my = (prev.y + p.y) * 0.5
          const dFace = Math.hypot((mx - faceX) / (safeRx * 1.1), (my - faceY) / (safeRy * 1.2))
          alpha *= smoothstep(0.68, 1.38, dFace)
        }

        if (alpha > 0.015) {
          target.strokeStyle = rgba(idx === 1 ? pal.c2 : pal.c1, alpha)
          target.lineWidth = orb.width * Math.min(1.35, p.scale)
          target.beginPath()
          target.moveTo(prev.x, prev.y)
          target.lineTo(p.x, p.y)
          target.stroke()
        }
      }
      prev = p
    }

    // Nodos fotónicos orbitando
    for (let k = 0; k < orb.dots; k++) {
      const ang = t * orb.speed + (k / orb.dots) * Math.PI * 2
      const rv = rotate3D(Math.cos(ang) * R, Math.sin(ang) * R, 0, rx, ry, rz)
      const p = project(rv.x, rv.y, rv.z, cx, cy, camZ)
      const isFront = p.z < 0
      const target = isFront ? fg : bg
      let alpha = isFront ? 0.92 : 0.5
      if (isFront) {
        const dFace = Math.hypot((p.x - faceX) / safeRx, (p.y - faceY) / safeRy)
        alpha *= smoothstep(0.75, 1.3, dFace)
      }
      if (alpha <= 0.03) continue

      const rad = 3.2 * p.scale
      const col = k % 2 === 0 ? pal.c1 : pal.c2
      const glow = target.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad * 4.4)
      glow.addColorStop(0, rgba(col, alpha * 0.8))
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
      target.fillStyle = glow
      target.beginPath()
      target.arc(p.x, p.y, rad * 4.4, 0, Math.PI * 2)
      target.fill()

      target.fillStyle = pal.isLight ? rgba(col, alpha) : `rgba(255, 255, 255, ${alpha.toFixed(3)})`
      target.beginPath()
      target.arc(p.x, p.y, Math.max(1.8, rad * 0.65), 0, Math.PI * 2)
      target.fill()
    }
  }

  // 5. Pulsos radiales al hacer clic
  for (let i = pulses.length - 1; i >= 0; i--) {
    const pl = pulses[i]!
    pl.r += 5.5
    pl.alpha *= 0.94
    if (pl.alpha < 0.015) {
      pulses.splice(i, 1)
      continue
    }
    bg.strokeStyle = rgba(pal.c1, pl.alpha)
    bg.lineWidth = 1.6
    bg.beginPath()
    bg.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2)
    bg.stroke()
  }
}

function resize() {
  const el = wrapRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  W = Math.max(260, Math.floor(rect.width))
  H = Math.max(320, Math.floor(rect.height))
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  for (const c of [bgCanvasRef.value, fgCanvasRef.value]) {
    if (!c) continue
    c.width = Math.floor(W * dpr)
    c.height = Math.floor(H * dpr)
  }
}

function loop(now: number) {
  if (!isVisible) return
  drawScene(now)
  if (!reducedMotion) rafId = requestAnimationFrame(loop)
}

function startLoop() {
  cancelAnimationFrame(rafId)
  if (!isVisible) return
  if (reducedMotion) drawScene(0)
  else rafId = requestAnimationFrame(loop)
}

function onPointerMove(e: PointerEvent) {
  const el = wrapRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5
  const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5
  pointer.tx = nx * 2
  pointer.ty = ny * 2
  if (!reducedMotion) {
    portraitOffset.value = { x: -nx * 10, y: -ny * 6 }
  }
}

function onPointerLeave() {
  pointer.tx = 0
  pointer.ty = 0
  portraitOffset.value = { x: 0, y: 0 }
}

function onStageClick(e: MouseEvent) {
  const el = wrapRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  pulses.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: 10, alpha: 0.65 })
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  readThemePalette()
  resize()

  if (wrapRef.value) {
    resizeObs = new ResizeObserver(() => {
      resize()
      if (reducedMotion) drawScene(0)
    })
    resizeObs.observe(wrapRef.value)

    intersectObs = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting)
        if (isVisible) startLoop()
        else cancelAnimationFrame(rafId)
      },
      { threshold: 0.02 },
    )
    intersectObs.observe(wrapRef.value)
  }

  themeObs = new MutationObserver(() => {
    readThemePalette()
    if (reducedMotion) drawScene(0)
  })
  themeObs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-color-scheme', 'data-primary', 'data-surface', 'class', 'style'],
  })

  startLoop()
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  resizeObs?.disconnect()
  intersectObs?.disconnect()
  themeObs?.disconnect()
})
</script>

<template>
  <div
    ref="wrapRef"
    class="fp-stage"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
    @click="onStageClick"
  >
    <div
      class="fp-stage__aura"
      aria-hidden="true"
    />
    <canvas
      ref="bgCanvasRef"
      class="fp-stage__canvas is-bg"
      aria-hidden="true"
    />

    <div
      class="fp-stage__portrait"
      :style="{
        transform: `translate3d(${portraitOffset.x.toFixed(1)}px, ${portraitOffset.y.toFixed(1)}px, 0)`,
      }"
    >
      <img
        :src="photo"
        :alt="alt"
        draggable="false"
      >
    </div>

    <canvas
      ref="fgCanvasRef"
      class="fp-stage__canvas is-fg"
      aria-hidden="true"
    />

    <div
      v-if="badgeNumber"
      class="fp-stage__pill"
    >
      <strong>{{ badgeNumber }}</strong>
      <span>{{ badgeLabel || 'Áreas Técnicas' }}</span>
    </div>
  </div>
</template>

<style scoped>
.fp-stage {
  position: relative;
  width: 100%;
  min-height: 460px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  overflow: visible;
  cursor: pointer;
  user-select: none;
}

.fp-stage__aura {
  position: absolute;
  inset: 6% 4% 8%;
  border-radius: 50%;
  background:
    radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--copper) 38%, transparent) 0%, transparent 58%),
    radial-gradient(circle at 38% 60%, color-mix(in srgb, var(--sapphire) 26%, transparent) 0%, transparent 62%);
  filter: blur(44px);
  z-index: 0;
  pointer-events: none;
  animation: fp-breathe 6.5s ease-in-out infinite;
}

.fp-stage__canvas {
  position: absolute;
  inset: -14px;
  width: calc(100% + 28px);
  height: calc(100% + 28px);
  display: block;
  pointer-events: none;
}

.fp-stage__canvas.is-bg {
  z-index: 1;
}

.fp-stage__canvas.is-fg {
  z-index: 3;
}

.fp-stage__portrait {
  position: relative;
  z-index: 2;
  width: min(390px, 92%);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  transition: transform 0.16s ease-out;
  will-change: transform;
}

.fp-stage__portrait img {
  width: 100%;
  height: auto;
  max-height: 455px;
  object-fit: contain;
  object-position: bottom center;
  display: block;
  filter: contrast(1.04) drop-shadow(0 0 30px color-mix(in srgb, var(--copper) 24%, transparent));
  mask-image: linear-gradient(to bottom, #000 76%, rgb(0 0 0 / 88%) 88%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, #000 76%, rgb(0 0 0 / 88%) 88%, transparent 100%);
}

.fp-stage__pill {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--card) 82%, transparent);
  backdrop-filter: blur(14px);
  border: 1px solid var(--border2);
  box-shadow: var(--sh2);
  white-space: nowrap;
}

.fp-stage__pill strong {
  font-family: var(--font-display);
  font-size: 1.05rem;
  color: var(--copper);
  line-height: 1;
}

.fp-stage__pill span {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text2);
}

@keyframes fp-breathe {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.9;
  }

  50% {
    transform: scale(1.07);
    opacity: 1;
  }
}

@media (max-width: 900px) {
  .fp-stage {
    min-height: 360px;
  }

  .fp-stage__portrait img {
    max-height: 360px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fp-stage__aura {
    animation: none;
  }
}
</style>
