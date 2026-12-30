<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  phase: number
}

const canvasRef = ref<HTMLCanvasElement | null>(null)

let rafId = 0
let resizeObs: ResizeObserver | null = null
let intersectObs: IntersectionObserver | null = null
let themeObs: MutationObserver | null = null
let isVisible = true
let reducedMotion = false

let width = 0
let height = 0
let dpr = 1
const pointer = { x: -9999, y: -9999, active: false }
let particles: Particle[] = []

let palette = {
  copper: '#c87d4b',
  sapphire: '#3b82f6',
  border: 'rgba(148,163,184,0.16)',
  isLight: false,
}

function readPalette() {
  if (typeof window === 'undefined') return
  const root = document.documentElement
  const cs = getComputedStyle(root)
  palette = {
    copper: cs.getPropertyValue('--copper').trim() || '#c87d4b',
    sapphire: cs.getPropertyValue('--sapphire').trim() || '#3b82f6',
    border: cs.getPropertyValue('--border2').trim() || 'rgba(148,163,184,0.18)',
    isLight: root.getAttribute('data-color-scheme') === 'light',
  }
}

function hexToRgba(color: string, alpha: number): string {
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

function initParticles() {
  const count = Math.min(48, Math.max(22, Math.floor((width * height) / 34000)))
  particles = []
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.24,
      vy: (Math.random() - 0.5) * 0.24,
      r: 1.2 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    })
  }
}

function resize() {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  width = Math.max(1, Math.floor(rect.width))
  height = Math.max(1, Math.floor(rect.height))
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
  initParticles()
}

function drawFrame(now: number) {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const t = now * 0.00045
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const primaryCol = palette.isLight ? palette.copper : palette.sapphire
  const accentCol = palette.isLight ? palette.sapphire : palette.copper

  // 1. Retícula geodésica fina con marcas de cruz (+)
  const cell = 72
  ctx.strokeStyle = hexToRgba(primaryCol, palette.isLight ? 0.065 : 0.055)
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = (width % cell) / 2; x < width; x += cell) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
  }
  for (let y = (height % cell) / 2; y < height; y += cell) {
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
  }
  ctx.stroke()

  // Cruces geodésicas sutiles en intersecciones
  ctx.strokeStyle = hexToRgba(accentCol, palette.isLight ? 0.16 : 0.14)
  ctx.beginPath()
  for (let x = (width % cell) / 2; x < width; x += cell * 2) {
    for (let y = (height % cell) / 2; y < height; y += cell * 2) {
      ctx.moveTo(x - 3.5, y)
      ctx.lineTo(x + 3.5, y)
      ctx.moveTo(x, y - 3.5)
      ctx.lineTo(x, y + 3.5)
    }
  }
  ctx.stroke()

  // 2. Curvas de nivel topográficas dinámicas (isolíneas suaves en Canvas 2D)
  const bands = 9
  for (let b = 0; b < bands; b++) {
    const baseY = (height / (bands + 1)) * (b + 1)
    const isMajor = b % 3 === 1
    ctx.strokeStyle = hexToRgba(
      isMajor ? accentCol : primaryCol,
      palette.isLight ? (isMajor ? 0.14 : 0.08) : isMajor ? 0.13 : 0.07,
    )
    ctx.lineWidth = isMajor ? 1.25 : 0.85
    ctx.beginPath()
    const stepX = 28
    for (let x = -stepX; x <= width + stepX; x += stepX) {
      const wave1 = Math.sin(x * 0.0042 + t + b * 0.72) * 26
      const wave2 = Math.cos(x * 0.0085 - t * 0.7 + b * 1.15) * 14
      let y = baseY + wave1 + wave2
      if (pointer.active) {
        const dx = x - pointer.x
        const dy = y - pointer.y
        const dist = Math.hypot(dx, dy)
        if (dist < 180) {
          const push = (1 - dist / 180) * 16
          y += dy >= 0 ? push : -push
        }
      }
      if (x <= -stepX) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  // 3. Red de nodos topográficos y triangulación reactiva al cursor
  for (const p of particles) {
    if (!reducedMotion) {
      p.x += p.vx
      p.y += p.vy
      if (p.x < 0) p.x = width
      if (p.x > width) p.x = 0
      if (p.y < 0) p.y = height
      if (p.y > height) p.y = 0
    }
  }

  const linkDist = 145
  for (let i = 0; i < particles.length; i++) {
    const a = particles[i]!
    for (let j = i + 1; j < particles.length; j++) {
      const b = particles[j]!
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      if (dist < linkDist) {
        const alpha = (1 - dist / linkDist) * (palette.isLight ? 0.14 : 0.16)
        ctx.strokeStyle = hexToRgba(primaryCol, alpha)
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }

    // Conexión magnética con el cursor
    if (pointer.active) {
      const dPtr = Math.hypot(a.x - pointer.x, a.y - pointer.y)
      if (dPtr < 175) {
        const alpha = (1 - dPtr / 175) * 0.32
        ctx.strokeStyle = hexToRgba(accentCol, alpha)
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(pointer.x, pointer.y)
        ctx.stroke()
      }
    }

    // Punto nodal
    const pulse = 0.6 + 0.4 * Math.sin(t * 4 + a.phase)
    ctx.fillStyle = hexToRgba(i % 3 === 0 ? accentCol : primaryCol, 0.25 + pulse * 0.25)
    ctx.beginPath()
    ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2)
    ctx.fill()
  }
}

function loop(now: number) {
  if (!isVisible) return
  drawFrame(now)
  if (!reducedMotion) {
    rafId = requestAnimationFrame(loop)
  }
}

function startLoop() {
  cancelAnimationFrame(rafId)
  if (!isVisible) return
  if (reducedMotion) {
    drawFrame(0)
  } else {
    rafId = requestAnimationFrame(loop)
  }
}

function onPointerMove(e: MouseEvent) {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const inside =
    e.clientX >= rect.left &&
    e.clientX <= rect.right &&
    e.clientY >= rect.top &&
    e.clientY <= rect.bottom
  pointer.active = inside
  if (inside) {
    pointer.x = e.clientX - rect.left
    pointer.y = e.clientY - rect.top
  }
}

function onPointerLeave() {
  pointer.active = false
}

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

  window.addEventListener('mousemove', onPointerMove, { passive: true })
  document.addEventListener('mouseleave', onPointerLeave)
  startLoop()
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  resizeObs?.disconnect()
  intersectObs?.disconnect()
  themeObs?.disconnect()
  window.removeEventListener('mousemove', onPointerMove)
  document.removeEventListener('mouseleave', onPointerLeave)
})
</script>

<template>
  <canvas
    ref="canvasRef"
    class="hero-bg-canvas2d"
    aria-hidden="true"
  />
</template>

<style scoped>
.hero-bg-canvas2d {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}
</style>
