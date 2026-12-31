export type FactorOpcion = {
  label: string
  multiplicador?: number
  precio_extra?: number
  ayuda?: string
}

export type FactorParam = {
  key: string
  label: string
  tipo: 'chips' | 'chips_multi' | 'number'
  requerido?: boolean
  min?: number
  max?: number
  placeholder?: string
  precio_unit?: number
  opciones?: FactorOpcion[]
}

export type FactorPrecio = {
  id: string
  etiqueta: string
  descripcion: string | null
  parametros: FactorParam[]
  activo: boolean
  created_at: string
}

export type Servicio = {
  id: string
  area: string
  label: string
  categoria: string
  descripcion: string | null
  tags: string[]
  img_url: string | null
  precio_min: number
  precio_max: number
  tiempo_min: string | null
  tiempo_max: string | null
  complejidad: string | null
  details_type: string
  unit_label: string | null
  orden: number
  activo: boolean
  created_at: string
  updated_at: string
}

export type Cotizacion = {
  id: string
  servicio_id: string
  area: string
  detalles: Record<string, string | string[] | number>
  nota: string
  rango_min: number | null
  rango_max: number | null
  multiplicador_aplicado: number
  extra_aplicado: number
  formula: string | null
  created_at: string
  contactado: boolean
  nota_seguimiento: string | null
}

export type NormativaGrupo = {
  id: string
  numeral: string
  nombre: string
  orden: number
  created_at: string
}

export type NormativaTipo = {
  id: string
  grupo_id: string
  numero: number
  nombre: string
  orden: number
  activo: boolean
  created_at: string
}

export type Normativa = {
  id: string
  titulo: string
  tipo_id: string
  numero_norma: string | null
  fecha_promulgacion: string | null
  fecha_publicacion: string | null
  estado: string
  activo: boolean
  resumen: string | null
  palabras_clave: string[]
  archivo_url: string | null
  archivo_path: string | null
  archivo_nombre: string | null
  imagen_url: string | null
  created_at: string
  updated_at: string
}

// ── CMS Integral, Profesionales y Blog Propio ────────────────────

export type CmsNavItem = {
  id: string
  label: string
  icon: string
  path: string
  external?: boolean
  visible: boolean
  group?: string | null
  orden: number
}

import type { ConfigFondosCanvas } from '../shared/backgrounds/catalog'

export type CmsHomeSections = {
  hero_eyebrow?: string
  hero_title?: string
  hero_subtitle?: string
  hero_desc?: string
  stat_servicios?: string
  stat_especialidades?: string
  cta_title?: string
  cta_desc?: string
  show_iuriscore?: boolean
  show_blog?: boolean
  show_recursos?: boolean
  canvas_bg?: ConfigFondosCanvas
}

export type SiteSocial = {
  facebook: string
  linkedin: string
  youtube: string
  whatsapp: string
}

export type SiteIurisCore = {
  home: string
  webApp: string
  api: string
  comprar: string
  descargar: string
  guias: string
  privacidad: string
  terminos: string
}

export type SiteConfig = {
  id: string
  name: string
  tagline: string
  email: string
  whatsapp: string
  whatsapp_number: string
  location: string
  founder: string
  rnt: string
  rpa: string
  footer_desc: string
  footer_copyright: string
  social: SiteSocial
  iuriscore: SiteIurisCore
  nav_items: CmsNavItem[]
  home_sections: CmsHomeSections
  comentarios_habilitados: boolean
  legal_privacidad_html: string | null
  legal_terminos_html: string | null
  updated_at: string
}

export type SitePage = {
  id: string
  slug: string
  titulo: string
  subtitulo: string | null
  badge: string | null
  icono: string | null
  meta_description: string | null
  contenido_html: string
  mostrar_en_menu: boolean
  orden: number
  activo: boolean
  created_at: string
  updated_at: string
}

export type EspecialidadFeature = {
  icon: string
  title: string
  desc: string
}

export type EspecialidadCms = {
  slug: string
  route_path: string
  icon: string
  label: string
  titulo: string
  descripcion: string
  intro_html: string
  features: EspecialidadFeature[]
  blog_category: string
  badge_cls: string
  blog_cta: string
  orden: number
  activo: boolean
  updated_at: string
}

export type ProfesionalRedes = {
  linkedin?: string
  facebook?: string
  web?: string
}

export type Profesional = {
  id: string
  nombre: string
  cargo: string
  especialidad_slug: string
  es_fundador: boolean
  foto_url: string | null
  foto_path: string | null
  titulos: string[]
  registros: string[]
  bio: string
  email: string | null
  whatsapp: string | null
  redes: ProfesionalRedes
  orden: number
  activo: boolean
  created_at: string
  updated_at: string
}

export type BlogPost = {
  id: string
  slug: string
  titulo: string
  resumen: string
  contenido_html: string
  portada_url: string | null
  portada_path: string | null
  categoria: string
  etiquetas: string[]
  autor_id: string | null
  autor_nombre: string
  estado: 'borrador' | 'publicado'
  destacado: boolean
  permitir_comentarios: boolean
  tiempo_lectura_min: number
  vistas: number
  publicado_en: string | null
  created_at: string
  updated_at: string
}

export type BlogComentario = {
  id: string
  post_id: string
  autor_nombre: string
  autor_email: string | null
  contenido: string
  respuesta_admin: string | null
  estado: 'pendiente' | 'aprobado' | 'oculto'
  created_at: string
}
