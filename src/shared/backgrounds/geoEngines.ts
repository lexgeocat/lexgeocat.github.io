import { rgba } from './palette'
import type { CanvasScene, EngineState } from './types'

/**
 * 1. TOPOGRAFÍA & CURVAS DE NIVEL (Predeterminado LexGeoCat)
 * Curvas hipsométricas fluidas con cotas altitudinales discretas, cruces geodésicas
 * y halo magnético interactivo 100% reactivo al motor de temas Verona (Oscuro + Claro).
 */
export function createTopografiaScene(): CanvasScene {
  interface BenchMark {
    rx: number
    ry: number
    elev: string
    phase: number
  }
  interface Spark {
    x: number
    y: number
    vx: number
    vy: number
    r: number
    phase: number
    useAccent: boolean
  }

  let marks: BenchMark[] = []
  let sparks: Spark[] = []

  const init = (s: EngineState) => {
    const elevs = ['3640m', '3820m', '4050m', '4280m', '3490m', '3960m']
    const countMarks = s.isMobile ? 3 : 6
    marks = Array.from({ length: countMarks }, (_, i) => ({
      rx: 0.1 + ((i * 0.19 + 0.08) % 0.82),
      ry: 0.16 + ((i * 0.27 + 0.06) % 0.72),
      elev: elevs[i % elevs.length]!,
      phase: i * 1.3,
    }))

    const sparkCount = s.isMobile ? 22 : 42
    sparks = Array.from({ length: sparkCount }, (_, i) => ({
      x: Math.random() * (s.width || 1200),
      y: Math.random() * (s.height || 800),
      vx: (Math.random() - 0.5) * 9,
      vy: -(4 + Math.random() * 9),
      r: 0.9 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      useAccent: i % 3 === 0,
    }))
  }

  return {
    onResize: init,
    draw(s, dt, t) {
      const { ctx, width: W, height: H, palette: p, pointer: ptr } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      // 1. Orbes atmosféricos suaves reactivos al color primario Verona
      const orbs = [
        { x: 0.16, y: 0.18, r: 0.48, col: rgba(p.primary, lt ? 0.15 : 0.16) },
        { x: 0.84, y: 0.28, r: 0.44, col: rgba(p.accent, lt ? 0.12 : 0.13) },
        { x: 0.52, y: 0.86, r: 0.46, col: rgba(p.emerald, lt ? 0.10 : 0.09) },
      ]
      for (let i = 0; i < orbs.length; i++) {
        const ob = orbs[i]!
        const cx = ob.x * W + Math.sin(t * 0.15 + i * 2.1) * W * 0.03
        const cy = ob.y * H + Math.cos(t * 0.12 + i * 1.7) * H * 0.025
        const rad = Math.max(W, H) * ob.r
        const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
        grd.addColorStop(0, ob.col)
        grd.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = grd
        ctx.fillRect(0, 0, W, H)
      }

      // 2. Halo interactivo al puntero
      if (ptr.active) {
        const hg = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 260)
        hg.addColorStop(0, rgba(p.primary, lt ? 0.16 : 0.13))
        hg.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = hg
        ctx.fillRect(0, 0, W, H)
      }

      // 3. Curvas hipsométricas fluidas (principales y secundarias)
      const curves = s.isMobile ? 9 : 14
      const step = Math.max(22, Math.floor(W / (s.isMobile ? 24 : 42)))
      const shiftX = ptr.active ? ptr.nx * 26 : 0
      const shiftY = ptr.active ? ptr.ny * 18 : 0

      for (let c = 0; c < curves; c++) {
        const ratio = c / (curves - 1)
        const baseY = H * (0.07 + ratio * 0.88)
        const isIndex = c % 3 === 0
        const amp1 = 22 + (c % 4) * 9
        const amp2 = 10 + (c % 3) * 6
        const freq1 = 0.0017 + (c % 5) * 0.00028
        const freq2 = 0.0042 - (c % 4) * 0.00032
        const speed = 0.16 + (c % 3) * 0.05
        const phase = c * 0.92

        ctx.beginPath()
        for (let x = -step; x <= W + step; x += step) {
          let y =
            baseY +
            shiftY * (0.3 + ratio * 0.7) +
            Math.sin((x + shiftX * (0.4 + ratio)) * freq1 + t * speed + phase) * amp1 +
            Math.cos((x - shiftX * 0.6) * freq2 - t * speed * 0.7 + phase * 0.8) * amp2 +
            Math.sin(x * 0.0008 + ratio * 4.2 + t * 0.08) * 18

          // Suave elevación topográfica bajo el puntero
          if (ptr.active) {
            const dx = x - ptr.x
            const dy = y - ptr.y
            const d2 = dx * dx + dy * dy
            if (d2 < 36000) {
              const lift = (1 - d2 / 36000) * 14
              y -= lift
            }
          }

          if (x === -step) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }

        const baseAlpha = isIndex ? (lt ? 0.42 : 0.25) : lt ? 0.22 : 0.11
        ctx.strokeStyle = isIndex ? rgba(p.primary, baseAlpha) : rgba(p.accent, baseAlpha)
        ctx.lineWidth = isIndex ? (lt ? 1.55 : 1.35) : lt ? 1.0 : 0.85
        ctx.stroke()

        // Relleno sutil hipsométrico solo en curvas índice
        if (isIndex && c > 0) {
          ctx.lineTo(W + step, H + 20)
          ctx.lineTo(-step, H + 20)
          ctx.closePath()
          ctx.fillStyle = rgba(c % 6 === 0 ? p.primary : p.accent, lt ? 0.042 : 0.024)
          ctx.fill()
        }
      }

      // 4. Estaciones de cota discreta (cruces geodésicas + elevación)
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace'
      for (let i = 0; i < marks.length; i++) {
        const mk = marks[i]!
        const mx = mk.rx * W + Math.sin(t * 0.2 + mk.phase) * 8
        const my = mk.ry * H + Math.cos(t * 0.18 + mk.phase) * 6
        const pulse = 0.62 + 0.38 * Math.sin(t * 1.4 + mk.phase)

        ctx.strokeStyle = rgba(p.primary, (lt ? 0.54 : 0.32) * pulse)
        ctx.lineWidth = lt ? 1.2 : 1
        ctx.beginPath()
        ctx.moveTo(mx - 6, my)
        ctx.lineTo(mx + 6, my)
        ctx.moveTo(mx, my - 6)
        ctx.lineTo(mx, my + 6)
        ctx.stroke()

        ctx.beginPath()
        ctx.arc(mx, my, 3, 0, Math.PI * 2)
        ctx.stroke()

        ctx.fillStyle = rgba(p.ink, (lt ? 0.56 : 0.30) * pulse)
        ctx.fillText(mk.elev, mx + 9, my + 3)
      }

      // 5. Partículas altitudinales ascendentes
      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i]!
        if (dt > 0) {
          sp.x += sp.vx * dt
          sp.y += sp.vy * dt
          if (sp.y < -12) {
            sp.y = H + 12
            sp.x = Math.random() * W
          }
          if (sp.x < -12) sp.x = W + 12
          if (sp.x > W + 12) sp.x = -12
        }
        const tw = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.8 + sp.phase))
        ctx.fillStyle = rgba(sp.useAccent ? p.emerald : p.primary, tw * (lt ? 0.56 : 0.48))
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, sp.r * (lt ? 1.1 : 1), 0, Math.PI * 2)
        ctx.fill()
      }
    },
  }
}

/**
 * 2. RED GEODÉSICA 3D (SIRGAS-BOL / GNSS)
 * Esfera geodésica 3D en rotación con estaciones de control, órbitas satelitales inclinadas
 * y pulsos de triangulación viajeros.
 */
export function createGeodesica3DScene(): CanvasScene {
  interface Vec3 {
    x: number
    y: number
    z: number
  }
  interface Edge {
    a: number
    b: number
    pulseOffset: number
    hasPulse: boolean
  }

  let vertices: Vec3[] = []
  let edges: Edge[] = []

  const buildSphere = (isMobile: boolean) => {
    vertices = []
    edges = []
    const latRings = isMobile ? 5 : 7
    const lonSteps = isMobile ? 10 : 14

    vertices.push({ x: 0, y: -1, z: 0 })
    for (let r = 1; r < latRings; r++) {
      const phi = (r / latRings) * Math.PI
      const y = -Math.cos(phi)
      const rad = Math.sin(phi)
      for (let c = 0; c < lonSteps; c++) {
        const theta = (c / lonSteps) * Math.PI * 2 + (r % 2) * (Math.PI / lonSteps)
        vertices.push({
          x: Math.cos(theta) * rad,
          y,
          z: Math.sin(theta) * rad,
        })
      }
    }
    vertices.push({ x: 0, y: 1, z: 0 })

    const maxChord = isMobile ? 0.78 : 0.62
    for (let i = 0; i < vertices.length; i++) {
      for (let j = i + 1; j < vertices.length; j++) {
        const va = vertices[i]!
        const vb = vertices[j]!
        const d = Math.hypot(va.x - vb.x, va.y - vb.y, va.z - vb.z)
        if (d < maxChord) {
          edges.push({
            a: i,
            b: j,
            pulseOffset: ((i * 7 + j * 13) % 100) / 100,
            hasPulse: (i + j) % 9 === 0,
          })
        }
      }
    }
  }

  return {
    onResize(s) {
      buildSphere(s.isMobile)
    },
    draw(s, _dt, t) {
      const { ctx, width: W, height: H, palette: p, pointer: ptr } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      const cx = W >= 960 ? W * 0.62 : W * 0.5
      const cy = H * 0.5
      const radius = Math.min(W, H) * (s.isMobile ? 0.42 : 0.46)

      // Resplandor orbital central
      const bgGlow = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius * 1.45)
      bgGlow.addColorStop(0, rgba(p.primary, lt ? 0.16 : 0.17))
      bgGlow.addColorStop(0.55, rgba(p.accent, lt ? 0.08 : 0.07))
      bgGlow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = bgGlow
      ctx.fillRect(0, 0, W, H)

      const rotY = t * 0.12 + ptr.nx * 0.45
      const rotX = 0.28 + ptr.ny * 0.28
      const cosY = Math.cos(rotY)
      const sinY = Math.sin(rotY)
      const cosX = Math.cos(rotX)
      const sinX = Math.sin(rotX)

      const project = (v: Vec3, scaleMult = 1) => {
        const vx = v.x * scaleMult
        const vy = v.y * scaleMult
        const vz = v.z * scaleMult
        const x1 = vx * cosY - vz * sinY
        const z1 = vx * sinY + vz * cosY
        const y2 = vy * cosX - z1 * sinX
        const z2 = vy * sinX + z1 * cosX
        const fov = 3.1
        const k = fov / (fov + z2 + 1.35)
        return {
          x: cx + x1 * radius * k,
          y: cy + y2 * radius * k,
          z: z2,
          k,
        }
      }

      const projected = vertices.map((v) => project(v))

      // Aristas geodésicas
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i]!
        const pa = projected[e.a]!
        const pb = projected[e.b]!
        const depth = Math.max(0.18, Math.min(1, (1.2 - (pa.z + pb.z) * 0.5) / 2.2))
        const alpha = depth * (lt ? 0.40 : 0.22)
        ctx.strokeStyle = rgba(i % 5 === 0 ? p.emerald : p.primary, alpha)
        ctx.lineWidth = depth > 0.68 ? (lt ? 1.25 : 1.05) : lt ? 0.85 : 0.65
        ctx.beginPath()
        ctx.moveTo(pa.x, pa.y)
        ctx.lineTo(pb.x, pb.y)
        ctx.stroke()

        if (e.hasPulse && depth > 0.5) {
          const u = (t * 0.42 + e.pulseOffset) % 1
          const px = pa.x + (pb.x - pa.x) * u
          const py = pa.y + (pb.y - pa.y) * u
          ctx.fillStyle = rgba(p.accent, depth * (lt ? 0.88 : 0.85))
          ctx.beginPath()
          ctx.arc(px, py, lt ? 2.1 : 1.8, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // Vértices geodésicos
      for (let i = 0; i < projected.length; i++) {
        const q = projected[i]!
        const depth = Math.max(0.2, Math.min(1, (1.25 - q.z) / 2.2))
        const isStation = i % 7 === 0
        ctx.fillStyle = rgba(isStation ? p.emerald : p.primary, depth * (lt ? 0.78 : 0.72))
        ctx.beginPath()
        ctx.arc(q.x, q.y, (isStation ? 3.0 : 1.7) * q.k, 0, Math.PI * 2)
        ctx.fill()
      }

      // 3 órbitas GNSS inclinadas con satélites en tránsito
      const orbits = [
        { tiltX: 0.55, tiltZ: 0.35, speed: 0.34, r: 1.24, col: p.accent },
        { tiltX: -0.45, tiltZ: 1.12, speed: -0.26, r: 1.32, col: p.emerald },
        { tiltX: 0.88, tiltZ: -0.62, speed: 0.21, r: 1.16, col: p.gold },
      ]

      for (let o = 0; o < orbits.length; o++) {
        const orb = orbits[o]!
        const segs = 56
        ctx.beginPath()
        for (let k = 0; k <= segs; k++) {
          const a = (k / segs) * Math.PI * 2
          const ox = Math.cos(a)
          const oy = Math.sin(a) * Math.cos(orb.tiltX)
          const oz = Math.sin(a) * Math.sin(orb.tiltX)
          const rx = ox * Math.cos(orb.tiltZ) - oy * Math.sin(orb.tiltZ)
          const ry = ox * Math.sin(orb.tiltZ) + oy * Math.cos(orb.tiltZ)
          const pr = project({ x: rx, y: ry, z: oz }, orb.r)
          if (k === 0) ctx.moveTo(pr.x, pr.y)
          else ctx.lineTo(pr.x, pr.y)
        }
        ctx.strokeStyle = rgba(orb.col, lt ? 0.38 : 0.20)
        ctx.lineWidth = lt ? 1.15 : 0.9
        ctx.setLineDash([5, 8])
        ctx.stroke()
        ctx.setLineDash([])

        const sa = t * orb.speed + o * 2.1
        const sx = Math.cos(sa)
        const sy = Math.sin(sa) * Math.cos(orb.tiltX)
        const sz = Math.sin(sa) * Math.sin(orb.tiltX)
        const srx = sx * Math.cos(orb.tiltZ) - sy * Math.sin(orb.tiltZ)
        const sry = sx * Math.sin(orb.tiltZ) + sy * Math.cos(orb.tiltZ)
        const sp = project({ x: srx, y: sry, z: sz }, orb.r)

        const sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, 14)
        sg.addColorStop(0, rgba(orb.col, lt ? 0.72 : 0.85))
        sg.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = sg
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, 14, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = rgba(orb.col, 0.96)
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, lt ? 3.0 : 2.6, 0, Math.PI * 2)
        ctx.fill()
      }
    },
  }
}

/**
 * 3. MALLA CATASTRAL ISOMÉTRICA 3D
 * Parcelario isométrico 3D con volúmenes sombreados (caras izquierda/derecha + techo),
 * vértices georreferenciados nítidos y escaneo luminoso al cursor en modo Oscuro y Claro.
 */
export function createCatastralScene(): CanvasScene {
  interface Parcel {
    gx: number
    gy: number
    phase: number
    featured: boolean
    elev: number
  }

  let parcels: Parcel[] = []

  const init = (s: EngineState) => {
    parcels = []
    const cols = s.isMobile ? 7 : 12
    const rows = s.isMobile ? 7 : 11
    for (let r = -Math.floor(rows / 2); r <= Math.floor(rows / 2); r++) {
      for (let c = -Math.floor(cols / 2); c <= Math.floor(cols / 2); c++) {
        const hash = Math.abs(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453) % 1
        if (hash < 0.22) continue
        parcels.push({
          gx: c,
          gy: r,
          phase: hash * Math.PI * 2,
          featured: hash > 0.74,
          elev: 8 + hash * 18,
        })
      }
    }
    // Ordenar de atrás hacia adelante (painter's algorithm) para volumen 3D limpio
    parcels.sort((a, b) => a.gx + a.gy - (b.gx + b.gy))
  }

  return {
    onResize: init,
    draw(s, _dt, t) {
      const { ctx, width: W, height: H, palette: p, pointer: ptr } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      const tileW = s.isMobile ? 66 : 86
      const tileH = tileW * 0.48
      const ox = W * 0.52 + (ptr.active ? ptr.nx * -28 : 0)
      const oy = H * 0.52 + (ptr.active ? ptr.ny * -18 : 0)

      // Orbes arquitectónicos de fondo
      const g1 = ctx.createRadialGradient(W * 0.22, H * 0.24, 0, W * 0.22, H * 0.24, W * 0.46)
      g1.addColorStop(0, rgba(p.emerald, lt ? 0.14 : 0.13))
      g1.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g1
      ctx.fillRect(0, 0, W, H)

      const g2 = ctx.createRadialGradient(W * 0.80, H * 0.76, 0, W * 0.80, H * 0.76, W * 0.46)
      g2.addColorStop(0, rgba(p.primary, lt ? 0.15 : 0.14))
      g2.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g2
      ctx.fillRect(0, 0, W, H)

      // Barrido diagonal de escaneo catastral
      const scanPos = ((t * 0.08) % 1.4) - 0.2
      const scanX = scanPos * W

      // Halo suave del rayo de escaneo
      const scanBeam = ctx.createLinearGradient(scanX - 110, 0, scanX + 110, 0)
      scanBeam.addColorStop(0, 'rgba(0,0,0,0)')
      scanBeam.addColorStop(0.5, rgba(p.accent, lt ? 0.09 : 0.07))
      scanBeam.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = scanBeam
      ctx.fillRect(scanX - 110, 0, 220, H)

      for (let i = 0; i < parcels.length; i++) {
        const pc = parcels[i]!
        const isoX = ox + (pc.gx - pc.gy) * (tileW * 0.52)
        const isoY = oy + (pc.gx + pc.gy) * (tileH * 0.52)

        if (isoX < -tileW || isoX > W + tileW || isoY < -tileH * 2 || isoY > H + tileH * 2) {
          continue
        }

        const wave = Math.sin(t * 0.9 + pc.phase + pc.gx * 0.4 + pc.gy * 0.3) * 5
        let hoverBoost = 0
        if (ptr.active) {
          const pd = Math.hypot(isoX - ptr.x, isoY - ptr.y)
          if (pd < 190) hoverBoost = (1 - pd / 190) * 16
        }
        const scanDist = Math.abs(isoX - scanX)
        const scanGlow = scanDist < 130 ? (1 - scanDist / 130) * 0.65 : 0

        const hLift = (pc.featured ? pc.elev : 0) + wave * 0.5 + hoverBoost
        const hw = tileW * 0.44
        const hh = tileH * 0.44

        // Parcela base sobre el plano cartográfico
        ctx.beginPath()
        ctx.moveTo(isoX, isoY - hh)
        ctx.lineTo(isoX + hw, isoY)
        ctx.lineTo(isoX, isoY + hh)
        ctx.lineTo(isoX - hw, isoY)
        ctx.closePath()
        if (lt && scanGlow > 0.12) {
          ctx.fillStyle = rgba(p.primary, 0.04 + scanGlow * 0.06)
          ctx.fill()
        }
        ctx.strokeStyle = rgba(p.primary, (lt ? 0.24 : 0.11) + scanGlow * (lt ? 0.30 : 0.22))
        ctx.lineWidth = lt ? 1.0 : 0.8
        ctx.stroke()

        // Volumen 3D extruido para predios destacados o bajo el puntero
        if (pc.featured || hoverBoost > 2.2) {
          const ty = isoY - hLift
          const col = hoverBoost > 3.5 ? p.emerald : p.primary
          const boostRatio = hoverBoost / 16

          // Cara lateral izquierda sombreada (da profundidad arquitectónica real en modo claro)
          ctx.beginPath()
          ctx.moveTo(isoX - hw, ty)
          ctx.lineTo(isoX, ty + hh)
          ctx.lineTo(isoX, isoY + hh)
          ctx.lineTo(isoX - hw, isoY)
          ctx.closePath()
          ctx.fillStyle = rgba(col, (lt ? 0.14 : 0.09) + scanGlow * 0.08 + boostRatio * 0.09)
          ctx.fill()

          // Cara lateral derecha ligeramente más clara
          ctx.beginPath()
          ctx.moveTo(isoX + hw, ty)
          ctx.lineTo(isoX, ty + hh)
          ctx.lineTo(isoX, isoY + hh)
          ctx.lineTo(isoX + hw, isoY)
          ctx.closePath()
          ctx.fillStyle = rgba(col, (lt ? 0.08 : 0.055) + scanGlow * 0.05 + boostRatio * 0.06)
          ctx.fill()

          // Tapa superior del predio
          ctx.beginPath()
          ctx.moveTo(isoX, ty - hh)
          ctx.lineTo(isoX + hw, ty)
          ctx.lineTo(isoX, ty + hh)
          ctx.lineTo(isoX - hw, ty)
          ctx.closePath()

          ctx.fillStyle = rgba(col, (lt ? 0.16 : 0.10) + scanGlow * 0.10 + boostRatio * 0.10)
          ctx.fill()
          ctx.strokeStyle = rgba(col, (lt ? 0.52 : 0.34) + scanGlow * 0.28)
          ctx.lineWidth = lt ? 1.25 : 1.05
          ctx.stroke()

          // Aristas verticales finas de extrusión catastral
          ctx.strokeStyle = rgba(col, lt ? 0.32 : 0.18)
          ctx.lineWidth = lt ? 0.95 : 0.75
          ctx.beginPath()
          ctx.moveTo(isoX - hw, ty)
          ctx.lineTo(isoX - hw, isoY)
          ctx.moveTo(isoX + hw, ty)
          ctx.lineTo(isoX + hw, isoY)
          ctx.moveTo(isoX, ty + hh)
          ctx.lineTo(isoX, isoY + hh)
          ctx.stroke()

          // Vértice georreferenciado con doble anillo en modo claro
          const pinCol = pc.featured ? p.emerald : p.accent
          ctx.fillStyle = rgba(pinCol, lt ? 0.85 : 0.78)
          ctx.beginPath()
          ctx.arc(isoX, ty - hh, lt ? 2.4 : 2.0, 0, Math.PI * 2)
          ctx.fill()

          if (lt && (pc.featured || hoverBoost > 5)) {
            ctx.strokeStyle = rgba(pinCol, 0.36)
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.arc(isoX, ty - hh, 5.2, 0, Math.PI * 2)
            ctx.stroke()
          }
        }
      }
    },
  }
}

/**
 * 4. OROGRAFÍA ANDINA 3D
 * Terreno tridimensional ondulante en perspectiva con crestas topográficas de la Cordillera,
 * nodos de cumbre luminosos y paralaje suave al cursor.
 */
export function createOrografia3DScene(): CanvasScene {
  return {
    draw(s, _dt, t) {
      const { ctx, width: W, height: H, palette: p, pointer: ptr } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      const cols = s.isMobile ? 28 : 48
      const rows = s.isMobile ? 18 : 26
      const spacing = s.isMobile ? 42 : 44
      const fov = 440

      // Resplandor atmosférico de horizonte andino
      const glow = ctx.createRadialGradient(W * 0.5, H * 0.62, 20, W * 0.5, H * 0.62, W * 0.62)
      glow.addColorStop(0, rgba(p.primary, lt ? 0.16 : 0.16))
      glow.addColorStop(0.55, rgba(p.accent, lt ? 0.08 : 0.08))
      glow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, H)

      const cx = W * 0.5 + (ptr.active ? ptr.nx * 70 : 0)
      const cy = H * 0.56 + (ptr.active ? ptr.ny * 36 : 0)
      const offsetX = (cols * spacing) / 2
      const time = t * 0.72

      for (let r = rows - 1; r >= 0; r--) {
        const z = r * spacing + 150
        const scale = fov / (fov + z)
        const depthAlpha = Math.max(0.08, (1 - r / rows) * (lt ? 0.78 : 0.68))

        ctx.beginPath()
        let started = false
        for (let c = 0; c < cols; c++) {
          const x3d = c * spacing - offsetX
          const ridge1 = Math.sin(c * 0.21 + time * 0.85) * Math.cos(r * 0.24 - time * 0.55)
          const ridge2 = Math.sin(c * 0.13 - r * 0.16 + time * 0.6) * 0.65
          const peak = Math.exp(-Math.pow((c - cols * 0.52) / (cols * 0.28), 2)) * 1.15
          const y3d = -(ridge1 + ridge2) * 34 * (0.65 + peak) + 96

          const x2d = cx + x3d * scale
          const y2d = cy + y3d * scale

          if (!started) {
            ctx.moveTo(x2d, y2d)
            started = true
          } else {
            ctx.lineTo(x2d, y2d)
          }

          if ((c * 5 + r * 11) % 19 === 0 && x2d > -10 && x2d < W + 10) {
            ctx.fillStyle = rgba(r % 3 === 0 ? p.emerald : p.accent, depthAlpha * 0.96)
            const sz = (lt ? 2.8 : 2.4) * scale
            ctx.fillRect(x2d - sz * 0.5, y2d - sz * 0.5, sz, sz)
          }
        }

        ctx.strokeStyle = rgba(r % 4 === 0 ? p.accent : p.primary, depthAlpha * (lt ? 0.62 : 0.42))
        ctx.lineWidth = Math.max(lt ? 0.8 : 0.55, (lt ? 1.65 : 1.35) * scale)
        ctx.stroke()
      }
    },
  }
}

/**
 * 5. CONSTELACIÓN TERRITORIAL 3D
 * Red orbital tridimensional de nodos territoriales/jurídicos con aristas reactivas al tema
 * y pulsos luminosos viajeros.
 */
export function createConstelacionScene(): CanvasScene {
  interface Node3D {
    x: number
    y: number
    z: number
    em: boolean
  }

  let nodes: Node3D[] = []

  const init = (s: EngineState) => {
    const count = s.isMobile ? 32 : 56
    nodes = Array.from({ length: count }, (_, i) => {
      const th = Math.random() * Math.PI * 2
      const ph = Math.acos(2 * Math.random() - 1)
      const r = 0.52 + Math.random() * 0.58
      return {
        x: Math.sin(ph) * Math.cos(th) * r,
        y: Math.cos(ph) * r * 0.72,
        z: Math.sin(ph) * Math.sin(th) * r,
        em: i % 4 === 0,
      }
    })
  }

  return {
    onResize(s) {
      if (!nodes.length || (s.isMobile && nodes.length > 40) || (!s.isMobile && nodes.length < 45)) {
        init(s)
      }
    },
    draw(s, _dt, t) {
      const { ctx, width: W, height: H, palette: p, pointer: ptr } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      const ry = t * 0.09 + ptr.nx * 0.36
      const rx = ptr.ny * 0.24
      const cy = Math.cos(ry)
      const sy = Math.sin(ry)
      const cx = Math.cos(rx)
      const sx = Math.sin(rx)
      const scale = Math.min(W, H) * 0.56

      const proj = nodes.map((n) => {
        const x1 = n.x * cy - n.z * sy
        const z1 = n.x * sy + n.z * cy
        const y2 = n.y * cx - z1 * sx
        const z2 = n.y * sx + z1 * cx + 2.4
        const k = 1.6 / z2
        return { x: W * 0.5 + x1 * scale * k, y: H * 0.5 + y2 * scale * k, k, em: n.em }
      })

      const maxD = Math.min(W, H) * 0.24
      for (let a = 0; a < proj.length; a++) {
        const pa = proj[a]!
        for (let b = a + 1; b < proj.length; b++) {
          const pb = proj[b]!
          const d = Math.hypot(pa.x - pb.x, pa.y - pb.y)
          if (d < maxD) {
            const al = (1 - d / maxD) * (lt ? 0.38 : 0.20)
            ctx.strokeStyle = rgba(pa.em || pb.em ? p.emerald : p.primary, al)
            ctx.lineWidth = lt ? 1.1 : 0.85
            ctx.beginPath()
            ctx.moveTo(pa.x, pa.y)
            ctx.lineTo(pb.x, pb.y)
            ctx.stroke()

            if ((a + b) % 13 === 0) {
              const u = (t * 0.35 + a * 0.19) % 1
              const px = pa.x + (pb.x - pa.x) * u
              const py = pa.y + (pb.y - pa.y) * u
              ctx.fillStyle = rgba(p.accent, lt ? 0.90 : 0.86)
              ctx.beginPath()
              ctx.arc(px, py, lt ? 2.1 : 1.6, 0, Math.PI * 2)
              ctx.fill()
            }
          }
        }
      }

      for (let i = 0; i < proj.length; i++) {
        const q = proj[i]!
        const r = Math.max(lt ? 1.6 : 1.3, (lt ? 3.3 : 2.9) * q.k)
        ctx.fillStyle = rgba(q.em ? p.emerald : p.primary, lt ? 0.78 : 0.72)
        ctx.beginPath()
        ctx.arc(q.x, q.y, r, 0, Math.PI * 2)
        ctx.fill()
      }
    },
  }
}

/**
 * 6. PARTÍCULAS + ISOTIPO LEXGEOCAT
 * Ondas 3D en perspectiva + nube de partículas interactivas muestreadas directamente desde
 * el isotipo oficial de LexGeoCat (se dispersan al cursor y regresan elásticamente).
 */
export function createParticulasIsotipoScene(): CanvasScene {
  interface LogoParticle {
    hx: number
    hy: number
    x: number
    y: number
    vx: number
    vy: number
    size: number
    useAccent: boolean
    phase: number
    alphaScale: number
  }

  let particles: LogoParticle[] = []
  let loadedImg: HTMLImageElement | null = null
  let loadingSrc = ''

  const sampleParticles = (s: EngineState) => {
    if (!loadedImg || !loadedImg.naturalWidth || !s.width || !s.height) return
    const off = document.createElement('canvas')
    const offCtx = off.getContext('2d')
    if (!offCtx) return

    const isDesktop = s.width >= 960
    const size = isDesktop
      ? Math.min(s.width * 0.30, s.height * 0.58, 380)
      : Math.min(s.width * 0.62, 240)
    const gap = isDesktop ? 6 : 8

    off.width = Math.max(40, Math.floor(size))
    off.height = Math.max(40, Math.floor(size))
    offCtx.drawImage(loadedImg, 0, 0, off.width, off.height)

    let data: Uint8ClampedArray
    try {
      data = offCtx.getImageData(0, 0, off.width, off.height).data
    } catch {
      return
    }

    const ox = isDesktop ? s.width * 0.76 - off.width / 2 : s.width * 0.5 - off.width / 2
    const oy = isDesktop ? s.height * 0.48 - off.height / 2 : s.height * 0.44 - off.height / 2
    const arr: LogoParticle[] = []

    for (let y = 0; y < off.height; y += gap) {
      for (let x = 0; x < off.width; x += gap) {
        const idx = (y * off.width + x) * 4
        const r = data[idx] ?? 0
        const g = data[idx + 1] ?? 0
        const b = data[idx + 2] ?? 0
        const a = data[idx + 3] ?? 0
        if (a > 90) {
          const isWarmOrGreen = g > b || r > 180
          arr.push({
            hx: ox + x,
            hy: oy + y,
            x: ox + x + (Math.random() - 0.5) * 110,
            y: oy + y + (Math.random() - 0.5) * 110,
            vx: 0,
            vy: 0,
            size: isWarmOrGreen ? 1.9 : 1.55,
            useAccent: isWarmOrGreen,
            phase: Math.random() * Math.PI * 2,
            alphaScale: isDesktop ? 0.78 : 0.40,
          })
        }
      }
    }
    particles = arr
  }

  return {
    onResize(s) {
      if (loadedImg && loadedImg.complete && loadedImg.naturalWidth > 0) {
        sampleParticles(s)
      } else if (s.isotipoSrc && loadingSrc !== s.isotipoSrc) {
        loadingSrc = s.isotipoSrc
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => {
          loadedImg = img
          sampleParticles(s)
        }
        img.src = s.isotipoSrc
      }
    },
    draw(s, dt, t) {
      const { ctx, width: W, height: H, palette: p, pointer: ptr } = s
      if (!W || !H) return
      ctx.clearRect(0, 0, W, H)

      const lt = p.isLight
      const px = ptr.nx * 52
      const py = ptr.ny * 28

      // Halo suave alrededor del isotipo
      const gx = W >= 960 ? W * 0.76 : W * 0.5
      const glow = ctx.createRadialGradient(gx, H * 0.48, 20, gx, H * 0.48, W * 0.40)
      glow.addColorStop(0, rgba(p.primary, lt ? 0.14 : 0.14))
      glow.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, H)

      // Piso de ondas 3D sutiles
      const wCols = s.isMobile ? 28 : 50
      const wRows = s.isMobile ? 14 : 20
      const wSp = 44
      const cx = W / 2 + px
      const cy = H * 0.80 + py * 0.5
      const wOffX = (wCols * wSp) / 2
      const wt = t * 0.85

      for (let r = 0; r < wRows; r++) {
        const z = r * wSp + 160
        const scale = 420 / (420 + z)
        for (let c = 0; c < wCols; c++) {
          const x3d = c * wSp - wOffX
          const y3d = Math.sin(c * 0.2 + wt) * Math.cos(r * 0.2 + wt * 0.7) * 28 + 60
          const x2d = cx + x3d * scale
          const y2d = cy + y3d * scale
          if (x2d < -5 || x2d > W + 5 || y2d < -5 || y2d > H + 5) continue
          const al = Math.max(0.08, (1 - r / wRows) * (lt ? 0.55 : 0.48))
          ctx.fillStyle = rgba(p.primary, al)
          const dot = (lt ? 2.1 : 1.8) * scale
          ctx.fillRect(x2d, y2d, dot, dot)
        }
      }

      // Nube de partículas del isotipo LexGeoCat
      const stepFactor = dt > 0 ? Math.min(2, dt * 60) : 0
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i]!
        const tx = pt.hx + Math.cos(t * 1.3 + pt.phase) * 1.4 + px * 0.18
        const ty = pt.hy + Math.sin(t * 1.3 + pt.phase) * 1.4 + py * 0.18
        if (stepFactor > 0) {
          if (ptr.active) {
            const dx = pt.x - ptr.x
            const dy = pt.y - ptr.y
            const dist = Math.hypot(dx, dy)
            if (dist < 95 && dist > 0.5) {
              const force = (95 - dist) / 95
              pt.vx += (dx / dist) * force * 3.4 * stepFactor
              pt.vy += (dy / dist) * force * 3.4 * stepFactor
            }
          }
          pt.vx = (pt.vx + (tx - pt.x) * 0.08 * stepFactor) * 0.82
          pt.vy = (pt.vy + (ty - pt.y) * 0.08 * stepFactor) * 0.82
          pt.x += pt.vx
          pt.y += pt.vy
        } else {
          pt.x = tx
          pt.y = ty
        }

        const pulse = 0.78 + Math.sin(t * 2.4 + pt.phase) * 0.22
        const col = pt.useAccent ? p.emerald : p.primary
        ctx.fillStyle = rgba(col, pulse * pt.alphaScale * (lt ? 0.96 : 0.95))
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, pt.size * (lt ? 1.08 : 1), 0, Math.PI * 2)
        ctx.fill()
      }
    },
  }
}
