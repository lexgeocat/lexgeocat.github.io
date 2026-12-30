import { getSupabase } from '../supabase/client'
import type {
  EspecialidadCms,
  Profesional,
  SiteConfig,
  SitePage,
} from '../../types/supabase'

// ── Site Config (singleton) ──────────────────────────────────────
export async function fetchSiteConfig(): Promise<SiteConfig | null> {
  const { data, error } = await getSupabase()
    .from('site_config')
    .select('*')
    .eq('id', 'default')
    .maybeSingle()
  if (error) throw new Error(`[site_config] ${error.message}`)
  return data
}

export async function upsertSiteConfig(payload: Partial<SiteConfig>): Promise<void> {
  const { error } = await getSupabase()
    .from('site_config')
    .upsert({ ...payload, id: 'default' })
  if (error) throw new Error(`[site_config] ${error.message}`)
}

// ── Páginas Personalizadas (/p/:slug) ────────────────────────────
export async function fetchSitePagesPublic(): Promise<SitePage[]> {
  const { data, error } = await getSupabase()
    .from('site_pages')
    .select('*')
    .eq('activo', true)
    .order('orden', { ascending: true })
  if (error) throw new Error(`[site_pages] ${error.message}`)
  return data ?? []
}

export async function fetchSitePageBySlug(slug: string): Promise<SitePage | null> {
  const { data, error } = await getSupabase()
    .from('site_pages')
    .select('*')
    .eq('slug', slug)
    .eq('activo', true)
    .maybeSingle()
  if (error) throw new Error(`[site_pages] ${error.message}`)
  return data
}

export async function fetchSitePagesAdmin(): Promise<SitePage[]> {
  const { data, error } = await getSupabase()
    .from('site_pages')
    .select('*')
    .order('orden', { ascending: true })
    .order('created_at', { ascending: false })
  if (error) throw new Error(`[site_pages] ${error.message}`)
  return data ?? []
}

export async function upsertSitePage(
  payload: Partial<SitePage> & Pick<SitePage, 'slug' | 'titulo'>,
): Promise<void> {
  const { error } = await getSupabase().from('site_pages').upsert(payload)
  if (error) throw new Error(`[site_pages] ${error.message}`)
}

export async function deleteSitePage(id: string): Promise<void> {
  const { error } = await getSupabase().from('site_pages').delete().eq('id', id)
  if (error) throw new Error(`[site_pages] ${error.message}`)
}

// ── Especialidades ───────────────────────────────────────────────
export async function fetchEspecialidadesPublic(): Promise<EspecialidadCms[]> {
  const { data, error } = await getSupabase()
    .from('especialidades')
    .select('*')
    .eq('activo', true)
    .order('orden', { ascending: true })
  if (error) throw new Error(`[especialidades] ${error.message}`)
  return data ?? []
}

export async function fetchEspecialidadesAdmin(): Promise<EspecialidadCms[]> {
  const { data, error } = await getSupabase()
    .from('especialidades')
    .select('*')
    .order('orden', { ascending: true })
  if (error) throw new Error(`[especialidades] ${error.message}`)
  return data ?? []
}

export async function upsertEspecialidad(
  payload: Partial<EspecialidadCms> & Pick<EspecialidadCms, 'slug' | 'route_path' | 'titulo'>,
): Promise<void> {
  const { error } = await getSupabase().from('especialidades').upsert(payload)
  if (error) throw new Error(`[especialidades] ${error.message}`)
}

export async function deleteEspecialidad(slug: string): Promise<void> {
  const { error } = await getSupabase().from('especialidades').delete().eq('slug', slug)
  if (error) throw new Error(`[especialidades] ${error.message}`)
}

// ── Profesionales por Especialidad ───────────────────────────────
export async function fetchProfesionalesPublic(): Promise<Profesional[]> {
  const { data, error } = await getSupabase()
    .from('profesionales')
    .select('*')
    .eq('activo', true)
    .order('es_fundador', { ascending: false })
    .order('orden', { ascending: true })
  if (error) throw new Error(`[profesionales] ${error.message}`)
  return data ?? []
}

export async function fetchProfesionalesAdmin(): Promise<Profesional[]> {
  const { data, error } = await getSupabase()
    .from('profesionales')
    .select('*')
    .order('es_fundador', { ascending: false })
    .order('orden', { ascending: true })
  if (error) throw new Error(`[profesionales] ${error.message}`)
  return data ?? []
}

export async function upsertProfesional(
  payload: Partial<Profesional> & Pick<Profesional, 'nombre' | 'especialidad_slug'>,
): Promise<void> {
  const { error } = await getSupabase().from('profesionales').upsert(payload)
  if (error) throw new Error(`[profesionales] ${error.message}`)
}

export async function toggleProfesionalActivo(id: string, activo: boolean): Promise<void> {
  const { error } = await getSupabase().from('profesionales').update({ activo }).eq('id', id)
  if (error) throw new Error(`[profesionales] ${error.message}`)
}

export async function deleteProfesional(id: string): Promise<void> {
  const { error } = await getSupabase().from('profesionales').delete().eq('id', id)
  if (error) throw new Error(`[profesionales] ${error.message}`)
}
