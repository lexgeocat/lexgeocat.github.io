import { getSupabase } from '../supabase/client'
import type { BlogComentario, BlogPost } from '../../types/supabase'

// ── Artículos (Blog Propio) ──────────────────────────────────────

export async function fetchBlogPostsPublic(opts?: {
  categoria?: string
  etiqueta?: string
  limit?: number
}): Promise<BlogPost[]> {
  let query = getSupabase()
    .from('blog_posts')
    .select('*')
    .eq('estado', 'publicado')
    .order('destacado', { ascending: false })
    .order('publicado_en', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (opts?.categoria) {
    query = query.ilike('categoria', opts.categoria)
  }
  if (opts?.etiqueta) {
    query = query.contains('etiquetas', [opts.etiqueta])
  }
  if (opts?.limit) {
    query = query.limit(opts.limit)
  }

  const { data, error } = await query
  if (error) throw new Error(`[blog_posts] ${error.message}`)
  return data ?? []
}

export async function fetchBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const { data, error } = await getSupabase()
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .eq('estado', 'publicado')
    .maybeSingle()
  if (error) throw new Error(`[blog_posts] ${error.message}`)
  return data
}

export async function incrementBlogPostView(slug: string): Promise<void> {
  try {
    await getSupabase().rpc('increment_blog_post_view', { p_slug: slug })
  } catch {
    /* contador no bloqueante */
  }
}

export async function fetchBlogPostsAdmin(): Promise<BlogPost[]> {
  const { data, error } = await getSupabase()
    .from('blog_posts')
    .select('*')
    .order('updated_at', { ascending: false })
  if (error) throw new Error(`[blog_posts] ${error.message}`)
  return data ?? []
}

export async function upsertBlogPost(
  payload: Partial<BlogPost> & Pick<BlogPost, 'slug' | 'titulo'>,
): Promise<string> {
  const { data, error } = await getSupabase()
    .from('blog_posts')
    .upsert(payload)
    .select('id')
    .single()
  if (error) throw new Error(`[blog_posts] ${error.message}`)
  return data.id
}

export async function deleteBlogPost(id: string): Promise<void> {
  const { error } = await getSupabase().from('blog_posts').delete().eq('id', id)
  if (error) throw new Error(`[blog_posts] ${error.message}`)
}

// ── Comentarios del Blog ─────────────────────────────────────────

export async function fetchBlogComentariosPublic(postId: string): Promise<BlogComentario[]> {
  const { data, error } = await getSupabase()
    .from('blog_comentarios')
    .select('*')
    .eq('post_id', postId)
    .eq('estado', 'aprobado')
    .order('created_at', { ascending: true })
  if (error) throw new Error(`[blog_comentarios] ${error.message}`)
  return data ?? []
}

export async function insertBlogComentario(payload: {
  post_id: string
  autor_nombre: string
  autor_email?: string | null
  contenido: string
}): Promise<void> {
  const { error } = await getSupabase().from('blog_comentarios').insert({
    post_id: payload.post_id,
    autor_nombre: payload.autor_nombre.trim(),
    autor_email: payload.autor_email?.trim() || null,
    contenido: payload.contenido.trim(),
    estado: 'pendiente',
  })
  if (error) throw new Error(`[blog_comentarios] ${error.message}`)
}

export async function fetchBlogComentariosAdmin(): Promise<BlogComentario[]> {
  const { data, error } = await getSupabase()
    .from('blog_comentarios')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(300)
  if (error) throw new Error(`[blog_comentarios] ${error.message}`)
  return data ?? []
}

export async function fetchBlogComentariosPendientesCount(): Promise<number> {
  const { count, error } = await getSupabase()
    .from('blog_comentarios')
    .select('id', { count: 'exact', head: true })
    .eq('estado', 'pendiente')
  if (error) return 0
  return count ?? 0
}

export async function updateBlogComentario(
  id: string,
  payload: { estado?: 'pendiente' | 'aprobado' | 'oculto'; respuesta_admin?: string | null },
): Promise<void> {
  const { error } = await getSupabase().from('blog_comentarios').update(payload).eq('id', id)
  if (error) throw new Error(`[blog_comentarios] ${error.message}`)
}

export async function deleteBlogComentario(id: string): Promise<void> {
  const { error } = await getSupabase().from('blog_comentarios').delete().eq('id', id)
  if (error) throw new Error(`[blog_comentarios] ${error.message}`)
}
