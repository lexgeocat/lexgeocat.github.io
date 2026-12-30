import type {
  BlogComentario,
  BlogPost,
  Cotizacion,
  EspecialidadCms,
  FactorPrecio,
  Normativa,
  NormativaGrupo,
  NormativaTipo,
  Profesional,
  Servicio,
  SiteConfig,
  SitePage,
} from './supabase'

export interface Database {
  public: {
    Tables: {
      servicios: {
        Row: Servicio
        Insert: Partial<Servicio> & Pick<Servicio, 'area' | 'label' | 'categoria'>
        Update: Partial<Servicio>
        Relationships: []
      }
      factores_precio: {
        Row: FactorPrecio
        Insert: Partial<FactorPrecio> & Pick<FactorPrecio, 'id' | 'etiqueta' | 'parametros'>
        Update: Partial<FactorPrecio>
        Relationships: []
      }
      normativa: {
        Row: Normativa
        Insert: Partial<Normativa> & Pick<Normativa, 'titulo' | 'tipo_id' | 'estado'>
        Update: Partial<Normativa>
        Relationships: []
      }
      normativa_grupos: {
        Row: NormativaGrupo
        Insert: Partial<NormativaGrupo> & Pick<NormativaGrupo, 'id' | 'numeral' | 'nombre' | 'orden'>
        Update: Partial<NormativaGrupo>
        Relationships: []
      }
      normativa_tipos: {
        Row: NormativaTipo
        Insert: Partial<NormativaTipo> & Pick<NormativaTipo, 'id' | 'grupo_id' | 'numero' | 'nombre' | 'orden'>
        Update: Partial<NormativaTipo>
        Relationships: []
      }
      cotizaciones: {
        Row: Cotizacion
        Insert: Partial<Cotizacion> & Pick<Cotizacion, 'servicio_id' | 'area' | 'detalles'>
        Update: Partial<Cotizacion>
        Relationships: []
      }
      site_config: {
        Row: SiteConfig
        Insert: Partial<SiteConfig> & Pick<SiteConfig, 'id'>
        Update: Partial<SiteConfig>
        Relationships: []
      }
      site_pages: {
        Row: SitePage
        Insert: Partial<SitePage> & Pick<SitePage, 'slug' | 'titulo'>
        Update: Partial<SitePage>
        Relationships: []
      }
      especialidades: {
        Row: EspecialidadCms
        Insert: Partial<EspecialidadCms> & Pick<EspecialidadCms, 'slug' | 'route_path' | 'titulo'>
        Update: Partial<EspecialidadCms>
        Relationships: []
      }
      profesionales: {
        Row: Profesional
        Insert: Partial<Profesional> & Pick<Profesional, 'nombre' | 'especialidad_slug'>
        Update: Partial<Profesional>
        Relationships: []
      }
      blog_posts: {
        Row: BlogPost
        Insert: Partial<BlogPost> & Pick<BlogPost, 'slug' | 'titulo'>
        Update: Partial<BlogPost>
        Relationships: []
      }
      blog_comentarios: {
        Row: BlogComentario
        Insert: Partial<BlogComentario> & Pick<BlogComentario, 'post_id' | 'autor_nombre' | 'contenido'>
        Update: Partial<BlogComentario>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      increment_blog_post_view: {
        Args: { p_slug: string }
        Returns: undefined
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
