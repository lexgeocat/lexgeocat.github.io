export interface CategoryMeta {
  cls: string
  label: string
}

export const CAT_MAP: Record<string, CategoryMeta> = {
  derecho: { cls: 'gold', label: 'Derecho' },
  legal: { cls: 'gold', label: 'Derecho' },
  gis: { cls: 'teal', label: 'Geomática' },
  geomática: { cls: 'teal', label: 'Geomática' },
  geomatica: { cls: 'teal', label: 'Geomática' },
  sig: { cls: 'teal', label: 'Geomática' },
  catastro: { cls: 'white', label: 'Catastro' },
  ordenamiento: { cls: 'gold', label: 'Ordenamiento' },
  geografía: { cls: 'teal', label: 'Geografía' },
  geografia: { cls: 'teal', label: 'Geografía' },
  topografía: { cls: 'gold', label: 'Topografía' },
  topografia: { cls: 'gold', label: 'Topografía' },
  software: { cls: 'teal', label: 'Software' },
  recursos: { cls: 'def', label: 'Recursos' },
}

export const CATEGORY_ICON_MAP: Record<string, string> = {
  Derecho: 'fa-scale-balanced',
  Geomática: 'fa-layer-group',
  GIS: 'fa-map-location-dot',
  Catastro: 'fa-draw-polygon',
  Ordenamiento: 'fa-compass-drafting',
  Geografía: 'fa-earth-americas',
  Topografía: 'fa-mountain',
  Software: 'fa-code',
  Recursos: 'fa-folder-open',
}

export const CATEGORY_GRAD_MAP: Record<string, string> = {
  Derecho:
    'linear-gradient(135deg,var(--color-esp-derecho-bg-from),var(--color-esp-derecho-bg-to))',
  Geomática:
    'linear-gradient(135deg,var(--color-esp-geomatica-bg-from),var(--color-esp-geomatica-bg-to))',
  GIS: 'linear-gradient(135deg,var(--color-esp-geomatica-bg-from),var(--color-esp-geomatica-bg-to))',
  Catastro:
    'linear-gradient(135deg,var(--color-esp-catastro-bg-from),var(--color-esp-catastro-bg-to))',
  Ordenamiento:
    'linear-gradient(135deg,var(--color-esp-ordenamiento-bg-from),var(--color-esp-ordenamiento-bg-to))',
  Geografía:
    'linear-gradient(135deg,var(--color-esp-geografia-bg-from),var(--color-esp-geografia-bg-to))',
  Topografía:
    'linear-gradient(135deg,var(--color-esp-topografia-bg-from),var(--color-esp-topografia-bg-to))',
  Software:
    'linear-gradient(135deg,var(--color-esp-software-bg-from),var(--color-esp-software-bg-to))',
}

export function detectCategory(categoryName: string | null | undefined): CategoryMeta {
  const clean = (categoryName || '').trim()
  if (!clean) return { cls: 'white', label: 'Blog' }
  const low = clean.toLowerCase()
  for (const k of Object.keys(CAT_MAP)) {
    if (low.includes(k)) return CAT_MAP[k]!
  }
  return { cls: 'white', label: clean }
}

export function getCategoryIcon(label: string): string {
  return CATEGORY_ICON_MAP[label] || 'fa-newspaper'
}

export function getCategoryGrad(label: string): string {
  return CATEGORY_GRAD_MAP[label] || 'linear-gradient(135deg,var(--bg3),var(--bg2))'
}
