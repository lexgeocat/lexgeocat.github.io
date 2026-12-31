/**
 * Catálogo de fondos Canvas 2D/3D para LexGeoCat.
 * Híbrido: 6 motores geo-jurídicos exclusivos (reactivos al motor de temas Verona)
 * + 5 motores de gala/temporada portados de Legal-Hub + modo minimal sin canvas.
 */

export type TipoFondoCanvas =
  | 'topografia'
  | 'geodesica3d'
  | 'catastral'
  | 'orografia3d'
  | 'constelacion'
  | 'particulas'
  | 'bolivia'
  | 'aureo'
  | 'aurora'
  | 'navidad'
  | 'anonuevo'
  | 'ninguno'

export type CategoriaFondoCanvas = 'GEO-JURÍDICO' | 'BOLIVIA' | 'EDITORIAL' | 'TEMPORADA' | 'MINIMAL'

export interface FondoCanvasMeta {
  id: TipoFondoCanvas
  nombre: string
  nombreCorto: string
  categoria: CategoriaFondoCanvas
  es3D?: boolean
  descripcion: string
  swatchDark: string
  swatchLight: string
}

export type PaginaFondoKey =
  | 'inicio'
  | 'servicios'
  | 'especialidades'
  | 'normativa'
  | 'blog'
  | 'recursos'
  | 'iuriscore'
  | 'nosotros'
  | 'contacto'

export type FondoPaginaOpt = TipoFondoCanvas | 'heredar'

export interface ConfigFondosCanvas {
  fondoGlobal: TipoFondoCanvas
  fondosPorPagina: Record<PaginaFondoKey, FondoPaginaOpt>
}

export const PAGINAS_FONDO_META: ReadonlyArray<{
  key: PaginaFondoKey
  label: string
  icon: string
}> = [
  { key: 'inicio', label: 'Inicio (Home)', icon: 'fa-house' },
  { key: 'servicios', label: 'Servicios y Cotizador', icon: 'fa-briefcase' },
  { key: 'especialidades', label: 'Especialidades (7 áreas)', icon: 'fa-layer-group' },
  { key: 'normativa', label: 'Biblioteca Normativa', icon: 'fa-gavel' },
  { key: 'blog', label: 'Blog y Artículos', icon: 'fa-newspaper' },
  { key: 'recursos', label: 'Recursos Técnicos', icon: 'fa-folder-open' },
  { key: 'iuriscore', label: 'IurisCore · Legal Hub', icon: 'fa-scale-balanced' },
  { key: 'nosotros', label: 'Sobre Nosotros', icon: 'fa-users' },
  { key: 'contacto', label: 'Contacto', icon: 'fa-envelope' },
]

export const CATALOGO_FONDOS_CANVAS: ReadonlyArray<FondoCanvasMeta> = [
  {
    id: 'topografia',
    nombre: 'Topografía & Curvas de Nivel',
    nombreCorto: 'Topografía',
    categoria: 'GEO-JURÍDICO',
    descripcion: 'Curvas hipsométricas fluidas, cotas altitudinales y halo interactivo reactivo al tema.',
    swatchDark:
      'radial-gradient(circle at 25% 25%, rgba(56, 189, 248, 0.45), transparent 55%), radial-gradient(circle at 80% 75%, rgba(16, 185, 129, 0.36), transparent 58%), #07101f',
    swatchLight:
      'radial-gradient(circle at 25% 25%, rgba(37, 99, 235, 0.30), transparent 55%), radial-gradient(circle at 80% 75%, rgba(15, 118, 110, 0.22), transparent 58%), #f4f7fb',
  },
  {
    id: 'geodesica3d',
    nombre: 'Red Geodésica 3D',
    nombreCorto: 'Geodésica 3D',
    categoria: 'GEO-JURÍDICO',
    es3D: true,
    descripcion: 'Esfera geodésica SIRGAS-BOL en rotación 3D con órbitas GNSS y pulsos de triangulación.',
    swatchDark:
      'radial-gradient(circle at 50% 48%, rgba(59, 130, 246, 0.48), rgba(14, 165, 233, 0.16) 48%, #070d1a 80%)',
    swatchLight:
      'radial-gradient(circle at 50% 48%, rgba(37, 99, 235, 0.32), rgba(14, 165, 233, 0.12) 48%, #f2f6fc 80%)',
  },
  {
    id: 'catastral',
    nombre: 'Malla Catastral Isométrica',
    nombreCorto: 'Catastral 3D',
    categoria: 'GEO-JURÍDICO',
    es3D: true,
    descripcion: 'Parcelario isométrico 3D con vértices georreferenciados y escaneo luminoso al cursor.',
    swatchDark:
      'linear-gradient(135deg, rgba(16, 185, 129, 0.38) 0%, rgba(15, 23, 42, 0.92) 55%, rgba(56, 189, 248, 0.30) 100%)',
    swatchLight:
      'linear-gradient(135deg, rgba(16, 185, 129, 0.24) 0%, rgba(248, 250, 252, 0.96) 55%, rgba(37, 99, 235, 0.20) 100%)',
  },
  {
    id: 'orografia3d',
    nombre: 'Orografía Andina 3D',
    nombreCorto: 'Orografía 3D',
    categoria: 'GEO-JURÍDICO',
    es3D: true,
    descripcion: 'Relieve tridimensional en perspectiva tipo Cordillera Real con crestas y paralaje al puntero.',
    swatchDark:
      'radial-gradient(circle at 50% 78%, rgba(14, 165, 233, 0.45), rgba(12, 24, 42, 0.88) 64%, #060b14 100%)',
    swatchLight:
      'radial-gradient(circle at 50% 78%, rgba(2, 132, 199, 0.28), rgba(226, 238, 248, 0.72) 64%, #f4f7fa 100%)',
  },
  {
    id: 'constelacion',
    nombre: 'Constelación Territorial 3D',
    nombreCorto: 'Constelación',
    categoria: 'GEO-JURÍDICO',
    es3D: true,
    descripcion: 'Red orbital tridimensional de nodos territoriales y jurídicos con pulsos viajeros.',
    swatchDark:
      'radial-gradient(circle at 50% 50%, rgba(201, 164, 92, 0.38), rgba(56, 189, 248, 0.20) 48%, #090c14 82%)',
    swatchLight:
      'radial-gradient(circle at 50% 50%, rgba(180, 125, 48, 0.30), rgba(37, 99, 235, 0.16) 48%, #f8f9fc 82%)',
  },
  {
    id: 'particulas',
    nombre: 'Partículas + Isotipo LexGeoCat',
    nombreCorto: 'Isotipo 3D',
    categoria: 'GEO-JURÍDICO',
    es3D: true,
    descripcion: 'Ondas 3D y nube interactiva de partículas que forman el isotipo de LexGeoCat.',
    swatchDark:
      'radial-gradient(circle at 68% 42%, rgba(56, 189, 248, 0.48), rgba(16, 185, 129, 0.18) 46%, #070d18 82%)',
    swatchLight:
      'radial-gradient(circle at 68% 42%, rgba(2, 132, 199, 0.30), rgba(16, 185, 129, 0.14) 46%, #f5f8fc 82%)',
  },
  {
    id: 'bolivia',
    nombre: 'Fiestas Patrias · Bolivia',
    nombreCorto: 'Bolivia',
    categoria: 'BOLIVIA',
    descripcion: 'Seda diplomática fluida en carmesí borgoña, oro bruñido y esmeralda jurídica.',
    swatchDark:
      'linear-gradient(135deg, rgba(168, 36, 40, 0.65) 0%, rgba(201, 164, 92, 0.48) 50%, rgba(22, 94, 75, 0.65) 100%), #0b0d10',
    swatchLight:
      'linear-gradient(135deg, rgba(168, 36, 40, 0.35) 0%, rgba(182, 140, 62, 0.34) 50%, rgba(22, 94, 75, 0.32) 100%), #f9f8f4',
  },
  {
    id: 'aureo',
    nombre: 'Áureo Editorial',
    nombreCorto: 'Áureo',
    categoria: 'EDITORIAL',
    descripcion: 'Cintas de seda líquida, astrolabio de latón y polvo dorado con filamentos sutiles.',
    swatchDark:
      'radial-gradient(circle at 20% 20%, rgba(201, 164, 92, 0.56), transparent 55%), radial-gradient(circle at 82% 75%, rgba(22, 110, 86, 0.50), transparent 58%), #0b0d10',
    swatchLight:
      'radial-gradient(circle at 20% 20%, rgba(182, 140, 62, 0.42), transparent 55%), radial-gradient(circle at 82% 75%, rgba(22, 78, 63, 0.24), transparent 58%), #f9f8f4',
  },
  {
    id: 'aurora',
    nombre: 'Aurora Esmeralda & Zafiro',
    nombreCorto: 'Aurora',
    categoria: 'EDITORIAL',
    descripcion: 'Velos boreales fluidos reactivos al tema con polvo estelar sutil.',
    swatchDark:
      'radial-gradient(ellipse at 25% 30%, rgba(52, 211, 153, 0.44), transparent 55%), radial-gradient(ellipse at 75% 45%, rgba(56, 189, 248, 0.42), transparent 55%), #080f14',
    swatchLight:
      'radial-gradient(ellipse at 25% 30%, rgba(16, 185, 129, 0.28), transparent 55%), radial-gradient(ellipse at 75% 45%, rgba(37, 99, 235, 0.26), transparent 55%), #f6f9fb',
  },
  {
    id: 'navidad',
    nombre: 'Navidad Elegante',
    nombreCorto: 'Navidad',
    categoria: 'TEMPORADA',
    descripcion: 'Nieve suave con profundidad, cristales geométricos y guirnalda cálida superior.',
    swatchDark:
      'radial-gradient(circle at 50% 0%, rgba(245, 198, 94, 0.44), transparent 52%), radial-gradient(circle at 20% 80%, rgba(22, 78, 63, 0.48), transparent 58%), #0a1118',
    swatchLight:
      'radial-gradient(circle at 50% 0%, rgba(182, 140, 62, 0.30), transparent 52%), radial-gradient(circle at 80% 75%, rgba(47, 143, 104, 0.24), transparent 58%), #f7f8f5',
  },
  {
    id: 'anonuevo',
    nombre: 'Año Nuevo · Gala Champán',
    nombreCorto: 'Año Nuevo',
    categoria: 'TEMPORADA',
    descripcion: 'Fuegos artificiales de gala en cámara lenta, burbujas doradas y destellos estelares.',
    swatchDark:
      'radial-gradient(circle at 28% 30%, rgba(245, 213, 128, 0.68), transparent 45%), radial-gradient(circle at 72% 40%, rgba(255, 245, 214, 0.44), transparent 48%), #090a0f',
    swatchLight:
      'radial-gradient(circle at 28% 30%, rgba(186, 138, 44, 0.44), transparent 48%), radial-gradient(circle at 72% 40%, rgba(146, 101, 28, 0.28), transparent 50%), #fbf9f2',
  },
  {
    id: 'ninguno',
    nombre: 'Sin Canvas (Minimal)',
    nombreCorto: 'Sin Canvas',
    categoria: 'MINIMAL',
    descripcion: 'Fondo editorial sólido sin animación para máxima sobriedad.',
    swatchDark: '#0b0f19',
    swatchLight: '#f8fafc',
  },
]

export const FONDOS_CANVAS_VALIDOS: ReadonlyArray<TipoFondoCanvas> = CATALOGO_FONDOS_CANVAS.map(
  (f) => f.id,
)

export const DEFAULT_FONDOS_POR_PAGINA: Record<PaginaFondoKey, FondoPaginaOpt> = {
  inicio: 'heredar',
  servicios: 'heredar',
  especialidades: 'heredar',
  normativa: 'heredar',
  blog: 'heredar',
  recursos: 'heredar',
  iuriscore: 'heredar',
  nosotros: 'heredar',
  contacto: 'heredar',
}

export const DEFAULT_CONFIG_FONDOS_CANVAS: ConfigFondosCanvas = {
  fondoGlobal: 'topografia',
  fondosPorPagina: { ...DEFAULT_FONDOS_POR_PAGINA },
}

export function normalizarFondoCanvas(
  raw: unknown,
  fallback: TipoFondoCanvas = 'topografia',
): TipoFondoCanvas {
  if (typeof raw === 'string' && (FONDOS_CANVAS_VALIDOS as ReadonlyArray<string>).includes(raw)) {
    return raw as TipoFondoCanvas
  }
  return fallback
}

export function normalizarFondoPaginaOpt(raw: unknown): FondoPaginaOpt {
  if (!raw || raw === 'heredar') return 'heredar'
  return normalizarFondoCanvas(raw, 'topografia')
}

export function normalizarConfigFondosCanvas(raw: unknown): ConfigFondosCanvas {
  if (!raw || typeof raw !== 'object') {
    return {
      fondoGlobal: DEFAULT_CONFIG_FONDOS_CANVAS.fondoGlobal,
      fondosPorPagina: { ...DEFAULT_FONDOS_POR_PAGINA },
    }
  }
  const obj = raw as Record<string, unknown>
  const fp =
    obj.fondosPorPagina && typeof obj.fondosPorPagina === 'object'
      ? (obj.fondosPorPagina as Record<string, unknown>)
      : {}

  const fondosPorPagina: Record<PaginaFondoKey, FondoPaginaOpt> = {
    inicio: normalizarFondoPaginaOpt(fp.inicio),
    servicios: normalizarFondoPaginaOpt(fp.servicios),
    especialidades: normalizarFondoPaginaOpt(fp.especialidades),
    normativa: normalizarFondoPaginaOpt(fp.normativa),
    blog: normalizarFondoPaginaOpt(fp.blog),
    recursos: normalizarFondoPaginaOpt(fp.recursos),
    iuriscore: normalizarFondoPaginaOpt(fp.iuriscore),
    nosotros: normalizarFondoPaginaOpt(fp.nosotros),
    contacto: normalizarFondoPaginaOpt(fp.contacto),
  }

  return {
    fondoGlobal: normalizarFondoCanvas(obj.fondoGlobal, DEFAULT_CONFIG_FONDOS_CANVAS.fondoGlobal),
    fondosPorPagina,
  }
}

export function resolverPaginaFondoKey(routePath: string): PaginaFondoKey {
  const p = routePath.toLowerCase()
  if (p === '/' || p === '/index.html') return 'inicio'
  if (p.includes('servicios')) return 'servicios'
  if (p.includes('normativa')) return 'normativa'
  if (p.startsWith('/blog')) return 'blog'
  if (p.includes('recursos')) return 'recursos'
  if (p.includes('iuriscore')) return 'iuriscore'
  if (p.includes('acerca-de')) return 'nosotros'
  if (p.includes('contacto')) return 'contacto'
  if (
    p.includes('derecho') ||
    p.includes('catastro') ||
    p.includes('ordenamiento') ||
    p.includes('geografia') ||
    p.includes('topogeodesia') ||
    p.includes('geomatica') ||
    p.includes('desarrollo-software')
  ) {
    return 'especialidades'
  }
  return 'inicio'
}

export function resolverFondoParaRuta(
  cfg: ConfigFondosCanvas,
  routePath: string,
): TipoFondoCanvas {
  const key = resolverPaginaFondoKey(routePath)
  const override = cfg.fondosPorPagina[key]
  if (override && override !== 'heredar') {
    return normalizarFondoCanvas(override, cfg.fondoGlobal)
  }
  return normalizarFondoCanvas(cfg.fondoGlobal, 'topografia')
}
