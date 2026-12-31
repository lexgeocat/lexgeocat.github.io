/**
 * Utilidades de paleta reactiva al motor de temas Verona (Claro/Oscuro + color primario).
 */

export type RgbTuple = [number, number, number]

export interface LiveThemePalette {
  isLight: boolean
  primary: RgbTuple
  accent: RgbTuple
  gold: RgbTuple
  emerald: RgbTuple
  ink: RgbTuple
}

export function parseColorToRgb(raw: string, fallback: RgbTuple): RgbTuple {
  const c = raw.trim()
  if (!c) return fallback

  if (c.startsWith('rgb')) {
    const nums = c.match(/\d+(\.\d+)?/g)
    if (nums && nums.length >= 3) {
      return [
        Math.round(Number(nums[0])),
        Math.round(Number(nums[1])),
        Math.round(Number(nums[2])),
      ]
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
    const r = Number.parseInt(hex.slice(0, 2), 16)
    const g = Number.parseInt(hex.slice(2, 4), 16)
    const b = Number.parseInt(hex.slice(4, 6), 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b]
    }
  }
  return fallback
}

/**
 * En modo claro, oscurece suavemente colores demasiado luminosos para que los trazos
 * del Canvas mantengan contraste arquitectónico nítido sobre papel/blanco.
 */
function deepenForLight(rgb: RgbTuple, targetMaxLum = 135): RgbTuple {
  const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]
  if (lum <= targetMaxLum) return rgb
  const factor = targetMaxLum / Math.max(1, lum)
  return [
    Math.max(12, Math.round(rgb[0] * factor)),
    Math.max(18, Math.round(rgb[1] * factor)),
    Math.max(24, Math.round(rgb[2] * factor)),
  ]
}

export function rgba(rgb: RgbTuple, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha))
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamped.toFixed(3)})`
}

export function readLiveThemePalette(): LiveThemePalette {
  if (typeof window === 'undefined') {
    return {
      isLight: false,
      primary: [59, 130, 246],
      accent: [56, 189, 248],
      gold: [218, 184, 112],
      emerald: [52, 211, 153],
      ink: [226, 232, 240],
    }
  }

  const root = document.documentElement
  const isLight = root.getAttribute('data-color-scheme') === 'light'
  const cs = getComputedStyle(root)

  const primaryRaw = cs.getPropertyValue('--primario').trim() || cs.getPropertyValue('--copper').trim()
  const accentRaw =
    cs.getPropertyValue('--primario-ink').trim() ||
    cs.getPropertyValue('--sapphire').trim() ||
    primaryRaw
  const inkRaw = cs.getPropertyValue('--text').trim()

  const rawPrimary = parseColorToRgb(primaryRaw, isLight ? [29, 78, 216] : [59, 130, 246])
  const rawAccent = parseColorToRgb(accentRaw, isLight ? [14, 116, 144] : [56, 189, 248])

  return {
    isLight,
    primary: isLight ? deepenForLight(rawPrimary, 122) : rawPrimary,
    accent: isLight ? deepenForLight(rawAccent, 115) : rawAccent,
    gold: isLight ? [148, 106, 36] : [218, 184, 112],
    emerald: isLight ? [15, 118, 86] : [52, 211, 153],
    ink: parseColorToRgb(inkRaw, isLight ? [15, 23, 42] : [226, 232, 240]),
  }
}
