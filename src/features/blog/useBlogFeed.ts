import { ref } from 'vue'
import { detectCategory } from '../../shared/utils/categories'
import type { BlogPost } from '../../types/supabase'

export interface BlogEntry {
  id: string
  slug: string
  title: string
  to: string
  thumb: string
  excerpt: string
  date: string
  readTime: number
  views: number
  categoryLabel: string
  categoryCls: string
  author: string
  tags: string[]
  featured: boolean
}

export function mapPostToEntry(
  p: BlogPost,
  overrideCls?: string,
  overrideLabel?: string,
): BlogEntry {
  const plain = (p.resumen || p.contenido_html.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
  const excerpt = plain.length > 150 ? `${plain.slice(0, 150).trimEnd()}…` : plain
  const rawDate = p.publicado_en || p.created_at
  const date = rawDate
    ? new Date(rawDate).toLocaleDateString('es-BO', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : ''
  const cat =
    overrideCls && overrideLabel
      ? { cls: overrideCls, label: overrideLabel }
      : detectCategory(p.categoria)

  return {
    id: p.id,
    slug: p.slug,
    title: p.titulo,
    to: `/blog/${p.slug}`,
    thumb: p.portada_url || '',
    excerpt,
    date,
    readTime: p.tiempo_lectura_min || 3,
    views: p.vistas || 0,
    categoryLabel: cat.label,
    categoryCls: cat.cls,
    author: p.autor_nombre || 'LexGeoCat',
    tags: p.etiquetas || [],
    featured: Boolean(p.destacado),
  }
}

export function useBlogFeed(options: {
  categoria?: string
  etiqueta?: string
  limit?: number
  categoryCls?: string
  categoryLabel?: string
} = {}) {
  const entries = ref<BlogEntry[]>([])
  const totalResults = ref(0)
  const loading = ref(false)
  const error = ref('')

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const { fetchBlogPostsPublic } = await import('../../lib/queries/blog')
      const rows = await fetchBlogPostsPublic({
        categoria: options.categoria,
        etiqueta: options.etiqueta,
        limit: options.limit,
      })
      entries.value = rows.map((p) =>
        mapPostToEntry(p, options.categoryCls, options.categoryLabel),
      )
      totalResults.value = rows.length
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Error cargando artículos'
    } finally {
      loading.value = false
    }
  }

  return { entries, totalResults, loading, error, load }
}
