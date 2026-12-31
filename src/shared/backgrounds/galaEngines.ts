import { rgba } from './palette'
import type { CanvasScene, EngineState } from './types'

/**
 * 7. FIESTAS PATRIAS · BOLIVIA (Seda Diplomática)
 * Cintas fluidas sobrias en carmesí borgoña, oro bruñido y esmeralda jurídica + arcos de latón.
 */
export function createBoliviaScene(): CanvasScene {
  interface Mote {
    x: number
    y: number
    vx: number
    vy: number
    r: number
    ph: number
  }
  let motes: Mote[] = []

  const init = (s: EngineState) => {
    const count = s.isMobile ? 20 : 34
    motes = Array.from({ length: count }, () => ({
      x: Math.random() * (s.width || 1200),
      y: Math.random() * (s.height || 800),
      vx: (Math.random() - 0.5) * 10,
      vy: -(4 + Math.random() * 10),
      r: 1 + Math.random() * 2,
      ph: Math.random() * Math.PI * 2,
    }))
  }

  return {
    onResize: init,
    draw(s, dt, t) {
      const { ctx, width: W, height: H, palette: p, pointer: ptr } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      const sh = ptr.active ? ptr.ny * 18 : 0
      const step = Math.max(22, Math.floor(W / 34))

      const drawSilkBand = (
        baseY: number,
        amp: number,
        freq: number,
        spd: number,
        ph: number,
        fillCol: string,
        strokeCol: string,
        thick: number,
      ) => {
        ctx.beginPath()
        for (let x = -step; x <= W + step; x += step) {
          const y =
            baseY +
            Math.sin(x * freq + t * spd + ph) * amp +
            Math.cos(x * freq * 1.9 - t * spd * 0.6) * (amp * 0.35)
          if (x === -step) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = strokeCol
        ctx.lineWidth = lt ? 1.7 : 1.4
        ctx.stroke()

        for (let x2 = W + step; x2 >= -step; x2 -= step) {
          const y2 =
            baseY +
            thick +
            Math.sin(x2 * freq + t * spd + ph + 0.35) * (amp * 0.85) +
            Math.cos(x2 * freq * 1.9 - t * spd * 0.6) * (amp * 0.3)
          ctx.lineTo(x2, y2)
        }
        ctx.closePath()
        ctx.fillStyle = fillCol
        ctx.fill()
      }

      drawSilkBand(
        H * 0.24 + sh * 0.6,
        26,
        0.0022,
        0.32,
        0,
        lt ? 'rgba(155,34,38,0.14)' : 'rgba(196,69,54,0.11)',
        lt ? 'rgba(155,34,38,0.46)' : 'rgba(196,69,54,0.34)',
        76,
      )
      drawSilkBand(
        H * 0.46 + sh * 0.9,
        30,
        0.002,
        0.28,
        1.8,
        lt ? 'rgba(166,120,38,0.15)' : 'rgba(201,164,92,0.11)',
        lt ? 'rgba(148,104,32,0.52)' : 'rgba(218,184,112,0.36)',
        82,
      )
      drawSilkBand(
        H * 0.68 + sh * 1.1,
        26,
        0.0023,
        0.34,
        3.6,
        lt ? 'rgba(18,104,78,0.14)' : 'rgba(42,157,143,0.095)',
        lt ? 'rgba(18,104,78,0.46)' : 'rgba(52,211,153,0.28)',
        76,
      )

      ctx.strokeStyle = lt ? 'rgba(148,104,32,0.34)' : 'rgba(201,164,92,0.14)'
      ctx.lineWidth = lt ? 1.2 : 1
      ctx.setLineDash([7, 11])
      ctx.beginPath()
      ctx.arc(W * 0.92, H * 0.14, Math.min(W, H) * 0.3, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i]!
        if (dt > 0) {
          m.x += m.vx * dt
          m.y += m.vy * dt
          if (m.y < -12) {
            m.y = H + 12
            m.x = Math.random() * W
          }
          if (m.x < -12) m.x = W + 12
          if (m.x > W + 12) m.x = -12
        }
        const al = (0.35 + 0.45 * Math.sin(t * 1.7 + m.ph)) * (lt ? 0.72 : 0.72)
        ctx.fillStyle = lt
          ? `rgba(148,104,32,${al.toFixed(3)})`
          : `rgba(232,198,120,${al.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.r * (lt ? 1.1 : 1), 0, Math.PI * 2)
        ctx.fill()
      }
    },
  }
}

/**
 * 8. ÁUREO EDITORIAL
 * Cintas de seda líquida, doble astrolabio de latón y polvo dorado con filamentos.
 */
export function createAureoScene(): CanvasScene {
  interface Mote {
    x: number
    y: number
    vx: number
    vy: number
    r: number
    depth: number
    phase: number
    em: boolean
  }
  let motes: Mote[] = []

  const init = (s: EngineState) => {
    const count = s.isMobile ? 24 : 44
    motes = Array.from({ length: count }, (_, i) => {
      const depth = 0.35 + Math.random() * 0.65
      return {
        x: Math.random() * (s.width || 1200),
        y: Math.random() * (s.height || 800),
        vx: (Math.random() - 0.5) * (0.14 + depth * 0.22),
        vy: (Math.random() - 0.5) * (0.12 + depth * 0.18) - 0.05,
        r: 0.9 + depth * 1.8,
        depth,
        phase: Math.random() * Math.PI * 2,
        em: i % 4 === 0,
      }
    })
  }

  return {
    onResize(s) {
      if (!motes.length) init(s)
    },
    draw(s, dt, t) {
      const { ctx, width: W, height: H, palette: p, pointer: ptr } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      const orbs = lt
        ? [
            { x: 0.16, y: 0.14, r: 0.44, col: 'rgba(176, 128, 42, 0.20)' },
            { x: 0.86, y: 0.24, r: 0.38, col: 'rgba(18, 104, 78, 0.14)' },
            { x: 0.52, y: 0.82, r: 0.46, col: 'rgba(196, 152, 68, 0.18)' },
          ]
        : [
            { x: 0.18, y: 0.16, r: 0.46, col: 'rgba(201, 164, 92, 0.15)' },
            { x: 0.84, y: 0.26, r: 0.42, col: 'rgba(22, 110, 86, 0.13)' },
            { x: 0.5, y: 0.84, r: 0.48, col: 'rgba(158, 123, 59, 0.10)' },
          ]

      for (let i = 0; i < orbs.length; i++) {
        const ob = orbs[i]!
        const cx = ob.x * W + Math.sin(t * 0.16 + i * 2.1) * W * 0.035
        const cy = ob.y * H + Math.cos(t * 0.13 + i * 1.7) * H * 0.03
        const rad = Math.max(W, H) * ob.r
        const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
        grd.addColorStop(0, ob.col)
        grd.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = grd
        ctx.fillRect(0, 0, W, H)
      }

      if (ptr.active) {
        const pg = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 240)
        pg.addColorStop(0, lt ? 'rgba(176, 128, 42, 0.18)' : 'rgba(201, 164, 92, 0.11)')
        pg.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = pg
        ctx.fillRect(0, 0, W, H)
      }

      const drawCompass = (cx: number, cy: number, radius: number, angle: number) => {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(angle)
        ctx.strokeStyle = lt ? 'rgba(148, 104, 32, 0.34)' : 'rgba(201, 164, 92, 0.14)'
        ctx.lineWidth = lt ? 1.25 : 1
        ctx.setLineDash([6, 10])
        ctx.beginPath()
        ctx.arc(0, 0, radius, 0, Math.PI * 2)
        ctx.stroke()

        ctx.setLineDash([])
        ctx.strokeStyle = lt ? 'rgba(18, 21, 28, 0.12)' : 'rgba(244, 243, 238, 0.05)'
        ctx.beginPath()
        ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2)
        ctx.stroke()

        ctx.strokeStyle = lt ? 'rgba(148, 104, 32, 0.30)' : 'rgba(201, 164, 92, 0.12)'
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2
          const r0 = radius * (i % 3 === 0 ? 0.9 : 0.95)
          ctx.beginPath()
          ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0)
          ctx.lineTo(Math.cos(a) * radius * 1.02, Math.sin(a) * radius * 1.02)
          ctx.stroke()
        }
        ctx.restore()
      }

      const rMain = Math.min(W, H) * 0.34
      drawCompass(W * 0.94, H * 0.14, rMain, t * 0.035)
      drawCompass(W * 0.06, H * 0.88, rMain * 0.82, -t * 0.028 + 1.1)

      const step = Math.max(24, Math.floor(W / 32))
      const waveStrokes = lt
        ? [
            'rgba(148, 104, 32, 0.48)',
            'rgba(18, 104, 78, 0.32)',
            'rgba(148, 104, 32, 0.38)',
            'rgba(18, 104, 78, 0.28)',
            'rgba(148, 104, 32, 0.34)',
          ]
        : [
            'rgba(218, 184, 112, 0.28)',
            'rgba(52, 211, 153, 0.16)',
            'rgba(218, 184, 112, 0.22)',
            'rgba(52, 211, 153, 0.13)',
            'rgba(201, 164, 92, 0.18)',
          ]
      const waveFills = lt
        ? [
            'rgba(168, 122, 42, 0.085)',
            'rgba(18, 104, 78, 0.055)',
            'rgba(176, 134, 52, 0.075)',
            'rgba(18, 104, 78, 0.045)',
            'rgba(158, 114, 42, 0.065)',
          ]
        : [
            'rgba(201, 164, 92, 0.042)',
            'rgba(52, 211, 153, 0.020)',
            'rgba(201, 164, 92, 0.034)',
            'rgba(52, 211, 153, 0.016)',
            'rgba(158, 123, 59, 0.028)',
          ]

      for (let l = 0; l < 5; l++) {
        const baseY = H * (0.28 + l * 0.145)
        const amp1 = 22 + l * 9
        const amp2 = 12 + l * 4
        const freq1 = 0.0021 + l * 0.00032
        const freq2 = 0.0044 - l * 0.00028
        const speed = 0.24 + l * 0.06
        const phase = l * 1.25
        const shiftX = ptr.active ? ptr.nx * 18 * (0.4 + l * 0.18) : 0
        const shiftY = ptr.active ? ptr.ny * 16 * (0.3 + l * 0.16) : 0

        ctx.beginPath()
        for (let x = -step; x <= W + step; x += step) {
          const y =
            baseY +
            shiftY +
            Math.sin((x + shiftX) * freq1 + t * speed + phase) * amp1 +
            Math.cos((x - shiftX) * freq2 - t * (speed * 0.72) + phase * 0.6) * amp2
          if (x === -step) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = waveStrokes[l]!
        ctx.lineWidth = l === 0 || l === 2 ? (lt ? 1.55 : 1.3) : lt ? 1.15 : 0.95
        ctx.stroke()

        ctx.lineTo(W + step, H + 20)
        ctx.lineTo(-step, H + 20)
        ctx.closePath()
        ctx.fillStyle = waveFills[l]!
        ctx.fill()
      }

      const maxDist = 115
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i]!
        if (dt > 0) {
          m.x += m.vx * dt * 60
          m.y += m.vy * dt * 60
          if (m.x < -16) m.x = W + 16
          if (m.x > W + 16) m.x = -16
          if (m.y < -16) m.y = H + 16
          if (m.y > H + 16) m.y = -16
        }
        for (let j = i + 1; j < motes.length; j++) {
          const n = motes[j]!
          const d = Math.hypot(m.x - n.x, m.y - n.y)
          if (d < maxDist) {
            const a = (1 - d / maxDist) * (lt ? 0.30 : 0.14)
            ctx.strokeStyle = lt
              ? `rgba(148, 104, 32, ${a.toFixed(3)})`
              : `rgba(201, 164, 92, ${a.toFixed(3)})`
            ctx.lineWidth = lt ? 0.85 : 0.7
            ctx.beginPath()
            ctx.moveTo(m.x, m.y)
            ctx.lineTo(n.x, n.y)
            ctx.stroke()
          }
        }
        const tw = 0.62 + Math.sin(t * 1.8 + m.phase) * 0.38
        const al = (lt ? 0.58 : 0.44) * m.depth * tw
        ctx.fillStyle = m.em ? rgba(p.emerald, al) : rgba(p.gold, al)
        ctx.beginPath()
        ctx.arc(m.x, m.y, m.r * (lt ? 1.1 : 1), 0, Math.PI * 2)
        ctx.fill()
      }
    },
  }
}

/**
 * 9. AURORA ESMERALDA & ZAFIRO (Reactivo al tema Verona)
 */
export function createAuroraScene(): CanvasScene {
  interface Dust {
    x: number
    y: number
    r: number
    ph: number
  }
  let dust: Dust[] = []

  const init = (s: EngineState) => {
    const count = s.isMobile ? 22 : 42
    dust = Array.from({ length: count }, () => ({
      x: Math.random() * (s.width || 1200),
      y: Math.random() * (s.height || 800),
      r: 0.7 + Math.random() * 1.5,
      ph: Math.random() * Math.PI * 2,
    }))
  }

  return {
    onResize: init,
    draw(s, _dt, t) {
      const { ctx, width: W, height: H, palette: p } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      const curtains = [
        { x: 0.18, w: 0.36, col: rgba(p.emerald, lt ? 0.22 : 0.15), ph: 0 },
        { x: 0.44, w: 0.34, col: rgba(p.primary, lt ? 0.22 : 0.15), ph: 1.7 },
        { x: 0.72, w: 0.38, col: rgba(p.accent, lt ? 0.19 : 0.13), ph: 3.1 },
        { x: 0.88, w: 0.30, col: rgba(p.gold, lt ? 0.18 : 0.11), ph: 4.5 },
      ]

      for (let i = 0; i < curtains.length; i++) {
        const c = curtains[i]!
        const cx = W * (c.x + Math.sin(t * 0.22 + c.ph) * 0.06)
        const cy = H * (0.36 + Math.cos(t * 0.16 + c.ph) * 0.08)
        const rx = W * c.w
        const ry = H * 0.58
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(-0.22 + Math.sin(t * 0.12 + c.ph) * 0.08)
        ctx.scale(1, ry / Math.max(1, rx))
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
        g.addColorStop(0, c.col)
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(0, 0, rx, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      for (let i = 0; i < dust.length; i++) {
        const d = dust[i]!
        const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.4 + d.ph))
        ctx.fillStyle = rgba(lt ? p.primary : p.ink, tw * (lt ? 0.62 : 0.55))
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.r * (lt ? 1.15 : 1), 0, Math.PI * 2)
        ctx.fill()
      }
    },
  }
}

/**
 * 10. NAVIDAD ELEGANTE
 * Nieve con profundidad, cristales geométricos rotando, bokeh cálido y guirnalda superior sutil.
 */
export function createNavidadScene(): CanvasScene {
  interface Flake {
    x: number
    y: number
    r: number
    depth: number
    vy: number
    vx: number
    swayAmp: number
    swaySpeed: number
    phase: number
    isGold: boolean
    alpha: number
  }
  interface Crystal {
    x: number
    y: number
    radius: number
    depth: number
    vy: number
    vx: number
    rotation: number
    rotSpeed: number
    phase: number
    isGold: boolean
    alpha: number
  }
  interface Bulb {
    x: number
    y: number
    color: string
    phase: number
    speed: number
    r: number
  }

  let flakes: Flake[] = []
  let crystals: Crystal[] = []
  let bulbs: Bulb[] = []
  let swags = 3
  let sag = 32

  const makeFlake = (W: number, H: number, randomY: boolean): Flake => {
    const depth = Math.random()
    return {
      x: Math.random() * W,
      y: randomY ? Math.random() * H : -10 - Math.random() * 40,
      r: 0.9 + depth * 2.3,
      depth,
      vy: 14 + depth * 32,
      vx: (Math.random() - 0.5) * 10,
      swayAmp: 8 + Math.random() * 16,
      swaySpeed: 0.6 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      isGold: Math.random() < 0.25,
      alpha: 0.28 + depth * 0.52,
    }
  }

  const makeCrystal = (W: number, H: number, randomY: boolean): Crystal => {
    const depth = 0.45 + Math.random() * 0.55
    return {
      x: Math.random() * W,
      y: randomY ? Math.random() * H : -20 - Math.random() * 60,
      radius: 5 + depth * 7.5,
      depth,
      vy: 15 + depth * 20,
      vx: (Math.random() - 0.5) * 8,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.2 + Math.random() * 0.42),
      phase: Math.random() * Math.PI * 2,
      isGold: Math.random() < 0.34,
      alpha: 0.34 + depth * 0.42,
    }
  }

  const buildGarland = (s: EngineState) => {
    const W = s.width
    const H = s.height
    const lt = s.palette.isLight
    const paletteBulbs = lt
      ? ['#b87e0e', '#1d6fa5', '#b8323c', '#1e7a55', '#c88c1a']
      : ['#ffd875', '#7ce2ff', '#ff8b8b', '#7bf0b8', '#fff0c2']
    swags = W < 640 ? 2 : W < 1100 ? 3 : 4
    const bulbsPerSwag = W < 640 ? 6 : 9
    const swagWidth = W / swags
    sag = Math.min(40, Math.max(20, H * 0.045))
    bulbs = []
    const topY = W <= 600 ? 70 : 82
    for (let sw = 0; sw < swags; sw++) {
      const x0 = sw * swagWidth
      for (let b = 1; b < bulbsPerSwag; b++) {
        const u = b / bulbsPerSwag
        bulbs.push({
          x: x0 + u * swagWidth,
          y: topY + 4 * sag * u * (1 - u),
          color: paletteBulbs[(sw * bulbsPerSwag + b) % paletteBulbs.length]!,
          phase: Math.random() * Math.PI * 2,
          speed: 1.4 + Math.random() * 1.7,
          r: W < 640 ? 2.2 : 2.8,
        })
      }
    }
  }

  const init = (s: EngineState) => {
    const area = s.width * s.height
    const fCount = Math.round(Math.max(28, Math.min(s.isMobile ? 55 : 120, area / 16000)))
    const cCount = Math.round(Math.max(6, Math.min(s.isMobile ? 12 : 24, area / 70000)))
    flakes = Array.from({ length: fCount }, () => makeFlake(s.width, s.height, true))
    crystals = Array.from({ length: cCount }, () => makeCrystal(s.width, s.height, true))
    buildGarland(s)
  }

  const drawCrystal = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    rot: number,
    strokeStyle: string,
  ) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.strokeStyle = strokeStyle
    ctx.lineWidth = Math.max(1.0, r * 0.12)
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      const cs = Math.cos(a)
      const sn = Math.sin(a)
      ctx.moveTo(0, 0)
      ctx.lineTo(cs * r, sn * r)
      const bx = cs * r * 0.62
      const by = sn * r * 0.62
      const bLen = r * 0.34
      ctx.moveTo(bx, by)
      ctx.lineTo(bx + Math.cos(a + 0.58) * bLen, by + Math.sin(a + 0.58) * bLen)
      ctx.moveTo(bx, by)
      ctx.lineTo(bx + Math.cos(a - 0.58) * bLen, by + Math.sin(a - 0.58) * bLen)
    }
    ctx.stroke()
    ctx.restore()
  }

  return {
    onResize: init,
    onThemeChange: buildGarland,
    draw(s, dt, t) {
      const { ctx, width: W, height: H, palette: p, pointer: ptr } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      const snowRgb: [number, number, number] = lt ? [64, 108, 156] : [236, 246, 255]
      const goldRgb: [number, number, number] = lt ? [168, 118, 18] : [244, 208, 108]
      const wind = Math.sin(t * 0.35) * 10
      const step = dt > 0 ? dt : 0

      // Aura navideña superior cálida
      const topGlow = ctx.createRadialGradient(W * 0.5, 0, 10, W * 0.5, 0, Math.max(W, H) * 0.52)
      topGlow.addColorStop(0, lt ? 'rgba(186, 134, 32, 0.17)' : 'rgba(229, 193, 88, 0.12)')
      topGlow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = topGlow
      ctx.fillRect(0, 0, W, H)

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]!
        if (step > 0) {
          const sway = Math.sin(t * f.swaySpeed + f.phase) * f.swayAmp
          if (ptr.active) {
            const dx = f.x - ptr.x
            const dy = f.y - ptr.y
            const dsq = dx * dx + dy * dy
            if (dsq < 14000 && dsq > 1) {
              const dist = Math.sqrt(dsq)
              const force = (1 - dist / 118) * 28 * f.depth
              f.vx += (dx / dist) * force * step
            }
          }
          f.vx *= 0.96
          f.x += (f.vx + wind * (0.3 + f.depth * 0.7) + sway * 0.45) * step
          f.y += f.vy * step
          if (f.y > H + 12) Object.assign(f, makeFlake(W, H, false))
          else if (f.x < -16) f.x = W + 12
          else if (f.x > W + 16) f.x = -12
        }
        const sh = f.isGold ? 0.65 + 0.35 * Math.sin(t * 3 + f.phase) : 1
        ctx.fillStyle = rgba(f.isGold ? goldRgb : snowRgb, f.alpha * sh * (lt ? 1.15 : 1))
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r * (lt ? 1.08 : 1), 0, Math.PI * 2)
        ctx.fill()
      }

      for (let i = 0; i < crystals.length; i++) {
        const cr = crystals[i]!
        if (step > 0) {
          cr.x += (cr.vx + wind * 0.75 + Math.cos(t * 0.7 + cr.phase) * 7) * step
          cr.y += cr.vy * step
          cr.rotation += cr.rotSpeed * step
          if (cr.y > H + 24) Object.assign(cr, makeCrystal(W, H, false))
          else if (cr.x < -28) cr.x = W + 20
          else if (cr.x > W + 28) cr.x = -20
        }
        drawCrystal(
          ctx,
          cr.x,
          cr.y,
          cr.radius,
          cr.rotation,
          rgba(cr.isGold ? goldRgb : snowRgb, cr.alpha * (lt ? 1.2 : 1)),
        )
      }

      // Guirnalda superior elegante debajo del header flotante
      const topY = W <= 600 ? 70 : 82
      const swagW = W / swags
      ctx.save()
      ctx.strokeStyle = lt ? 'rgba(138, 102, 28, 0.44)' : 'rgba(229, 193, 88, 0.24)'
      ctx.lineWidth = lt ? 1.35 : 1.1
      ctx.beginPath()
      for (let sw = 0; sw < swags; sw++) {
        const x0 = sw * swagW
        const x1 = (sw + 1) * swagW
        ctx.moveTo(x0, topY)
        ctx.quadraticCurveTo(x0 + swagW * 0.5, topY + sag * 2, x1, topY)
      }
      ctx.stroke()

      for (let i = 0; i < bulbs.length; i++) {
        const bl = bulbs[i]!
        const bTw = 0.55 + 0.45 * Math.sin(t * bl.speed + bl.phase)
        const hr = bl.r * (lt ? 4.4 : 5.2)
        const bg = ctx.createRadialGradient(bl.x, bl.y, 0.4, bl.x, bl.y, hr)
        bg.addColorStop(0, bl.color)
        bg.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.globalAlpha = bTw * (lt ? 0.36 : 0.4)
        ctx.fillStyle = bg
        ctx.beginPath()
        ctx.arc(bl.x, bl.y, hr, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 0.75 + bTw * 0.25
        ctx.fillStyle = bl.color
        ctx.beginPath()
        ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    },
  }
}

/**
 * 11. AÑO NUEVO · GALA CHAMPÁN
 * Fuegos artificiales de gala en cámara lenta, burbujas doradas y destellos estelares.
 */
export function createAnoNuevoScene(): CanvasScene {
  interface Bubble {
    x: number
    y: number
    r: number
    vy: number
    amp: number
    ph: number
    alpha: number
  }
  interface Star {
    x: number
    y: number
    r: number
    ph: number
    sp: number
  }
  interface Spark {
    x: number
    y: number
    px: number
    py: number
    vx: number
    vy: number
    life: number
    maxLife: number
    col: [number, number, number]
    r: number
  }

  let bubbles: Bubble[] = []
  let stars: Star[] = []
  const sparks: Spark[] = []
  let nextBurst = 0.7

  const spawnBurst = (cx: number, cy: number, isLight: boolean) => {
    const palette: Array<[number, number, number]> = isLight
      ? [
          [164, 110, 22],
          [128, 82, 18],
          [184, 134, 42],
          [22, 104, 78],
        ]
      : [
          [250, 224, 152],
          [232, 198, 120],
          [255, 248, 228],
          [201, 164, 92],
        ]
    const count = 26 + Math.floor(Math.random() * 14)
    const baseSpeed = 48 + Math.random() * 44
    const col = palette[Math.floor(Math.random() * palette.length)]!
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16
      const sp = baseSpeed * (0.45 + Math.random() * 0.65)
      sparks.push({
        x: cx,
        y: cy,
        px: cx,
        py: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        maxLife: 1.8 + Math.random() * 1.1,
        col,
        r: 1.3 + Math.random() * 1.3,
      })
    }
  }

  const init = (s: EngineState) => {
    const bCount = s.isMobile ? 22 : 40
    const sCount = s.isMobile ? 30 : 56
    bubbles = Array.from({ length: bCount }, () => ({
      x: Math.random() * s.width,
      y: Math.random() * s.height,
      r: 1.4 + Math.random() * 3.8,
      vy: 12 + Math.random() * 22,
      amp: 8 + Math.random() * 14,
      ph: Math.random() * Math.PI * 2,
      alpha: 0.28 + Math.random() * 0.5,
    }))
    stars = Array.from({ length: sCount }, () => ({
      x: Math.random() * s.width,
      y: Math.random() * s.height * 0.85,
      r: 0.8 + Math.random() * 1.5,
      ph: Math.random() * Math.PI * 2,
      sp: 1.1 + Math.random() * 2.1,
    }))
    if (s.reducedMotion && sparks.length === 0) {
      spawnBurst(s.width * 0.22, s.height * 0.26, s.palette.isLight)
      spawnBurst(s.width * 0.78, s.height * 0.22, s.palette.isLight)
    }
  }

  return {
    onResize: init,
    onClick(s, x, y) {
      if (!s.reducedMotion && sparks.length < 240) {
        spawnBurst(x, y, s.palette.isLight)
      }
    },
    draw(s, dt, t) {
      const { ctx, width: W, height: H, palette: p } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      if (dt > 0) {
        nextBurst -= dt
        if (nextBurst <= 0 && sparks.length < 200) {
          spawnBurst(W * (0.14 + Math.random() * 0.72), H * (0.14 + Math.random() * 0.34), lt)
          nextBurst = 2.5 + Math.random() * 1.5
        }
      }

      const glows = lt
        ? [
            'rgba(182, 130, 36, 0.19)',
            'rgba(146, 98, 24, 0.14)',
            'rgba(22, 104, 78, 0.10)',
          ]
        : [
            'rgba(245, 213, 128, 0.15)',
            'rgba(201, 164, 92, 0.11)',
            'rgba(255, 245, 214, 0.07)',
          ]
      const coords: Array<[number, number, number]> = [
        [0.2, 0.18, 0.44],
        [0.8, 0.24, 0.4],
        [0.5, 0.88, 0.46],
      ]
      for (let i = 0; i < coords.length; i++) {
        const [rx, ry, rr] = coords[i]!
        const ox = rx * W + Math.sin(t * 0.18 + i * 2) * W * 0.03
        const oy = ry * H + Math.cos(t * 0.15 + i * 1.5) * H * 0.025
        const rad = Math.max(W, H) * rr
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, rad)
        g.addColorStop(0, glows[i]!)
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)
      }

      const starRgb: [number, number, number] = lt ? [148, 104, 32] : [245, 222, 168]
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i]!
        const tw = 0.26 + 0.58 * (0.5 + 0.5 * Math.sin(t * st.sp + st.ph))
        ctx.fillStyle = rgba(starRgb, tw * (lt ? 0.72 : 0.72))
        ctx.beginPath()
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2)
        ctx.fill()
      }

      for (let i = 0; i < bubbles.length; i++) {
        const bb = bubbles[i]!
        if (dt > 0) {
          bb.y -= bb.vy * dt
          if (bb.y < -16) {
            bb.y = H + 16
            bb.x = Math.random() * W
          }
        }
        const bx = bb.x + Math.sin(t * 0.8 + bb.ph) * bb.amp
        ctx.save()
        ctx.globalAlpha = bb.alpha * (lt ? 0.90 : 0.88)
        ctx.fillStyle = lt ? 'rgba(168, 118, 32, 0.30)' : 'rgba(232, 198, 120, 0.20)'
        ctx.strokeStyle = lt ? 'rgba(138, 92, 22, 0.62)' : 'rgba(255, 243, 199, 0.40)'
        ctx.lineWidth = lt ? 1.0 : 0.8
        ctx.beginPath()
        ctx.arc(bx, bb.y, bb.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i]!
        if (dt > 0) {
          sp.life += dt
          if (sp.life >= sp.maxLife) {
            sparks.splice(i, 1)
            continue
          }
          sp.px = sp.x
          sp.py = sp.y
          sp.vx *= Math.pow(0.28, dt)
          sp.vy = sp.vy * Math.pow(0.28, dt) + 22 * dt
          sp.x += sp.vx * dt
          sp.y += sp.vy * dt
        }
        const a = Math.pow(1 - sp.life / sp.maxLife, 1.45)
        ctx.strokeStyle = rgba(sp.col, a * (lt ? 0.82 : 0.72))
        ctx.lineWidth = sp.r * (lt ? 1.15 : 1)
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(sp.px, sp.py)
        ctx.lineTo(sp.x, sp.y)
        ctx.stroke()

        ctx.fillStyle = rgba(sp.col, a * (lt ? 0.92 : 0.90))
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, sp.r * (lt ? 0.95 : 0.85), 0, Math.PI * 2)
        ctx.fill()
      }
    },
  }
}
