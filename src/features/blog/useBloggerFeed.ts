import { ref } from 'vue'
import { SITE } from '../../config/site'
import { detectCategory } from '../../shared/utils/categories'
import type { BloggerEntry, BloggerFeed } from '../../types/blogger'

export interface BlogEntry {
  id: string
  title: string
  url: string
  thumb: string
  excerpt: string
  date: string
  truncated: boolean
  categoryLabel: string
  categoryCls: string
}

const FEED_CACHE_TTL_MS = 5 * 60 * 1000
const feedCache = new Map<string, { ts: number; entries: BloggerEntry[]; total: number }>()

function decodeHtmlEntities(input: string): string {
  if (!input) return ''
  if (typeof document !== 'undefined') {
    const ta = document.createElement('textarea')
    ta.innerHTML = input
    return ta.value
  }
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
}

function parseEntry(e: BloggerEntry, overrideCls?: string, overrideLabel?: string): BlogEntry {
  const rawTitle = e.title?.$t ?? ''
  const title =
    rawTitle.trim() ||
    (() => {
      const links = e.link || []
      for (const l of links) {
        if (l.rel === 'alternate') {
          const slug = l.href.replace(/\/+$/, '').split('/').pop() || ''
          const s = slug.replace(/-/g, ' ').trim()
          if (s.length > 5) return s.charAt(0).toUpperCase() + s.slice(1)
        }
      }
      return 'Sin título'
    })()

  const url = (e.link || []).find((l) => l.rel === 'alternate')?.href || SITE.blog.url
  const rawThumb = e['media$thumbnail']?.url || ''
  const thumb = rawThumb ? rawThumb.replace('/s72-c/', '/s600-c/').replace(/&amp;/g, '&') : ''
  const html = e.content?.$t || e.summary?.$t || ''
  const plainText = decodeHtmlEntities(html.replace(/<[^>]*>/g, ' '))
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const truncated = plainText.length > 130
  const excerpt = truncated ? plainText.slice(0, 130).trimEnd() : plainText
  const date = e.published?.$t
    ? new Date(e.published.$t).toLocaleDateString('es', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : ''
  const cat =
    overrideCls && overrideLabel
      ? { cls: overrideCls, label: overrideLabel }
      : detectCategory(e.category || [])

  return {
    id: url,
    title,
    url,
    thumb,
    excerpt,
    date,
    truncated,
    categoryLabel: cat.label,
    categoryCls: cat.cls,
  }
}

function jsonpFetch(url: string): Promise<{ entries: BloggerEntry[]; total: number }> {
  const cached = feedCache.get(url)
  if (cached && Date.now() - cached.ts < FEED_CACHE_TTL_MS) {
    return Promise.resolve({ entries: cached.entries, total: cached.total })
  }

  return new Promise((resolve, reject) => {
    const cbId = '_lgc_' + Math.random().toString(36).slice(2, 11)
    let done = false
    const scriptEl = document.createElement('script')

    function cleanup() {
      try {
        delete (window as unknown as Record<string, unknown>)[cbId]
      } catch {
        ;(window as unknown as Record<string, unknown>)[cbId] = undefined
      }
      if (scriptEl.parentNode) scriptEl.parentNode.removeChild(scriptEl)
    }

    const timer = setTimeout(() => {
      if (done) return
      done = true
      cleanup()
      reject(new Error('timeout'))
    }, 10000)

    ;(window as unknown as Record<string, unknown>)[cbId] = (data: BloggerFeed) => {
      if (done) return
      done = true
      clearTimeout(timer)
      cleanup()
      const list = data?.feed?.entry || []
      const rawTotal = parseInt(data?.feed?.openSearch$totalResults?.$t || '', 10)
      const result = {
        entries: list,
        total: !isNaN(rawTotal) && rawTotal > 0 ? rawTotal : list.length,
      }
      feedCache.set(url, { ts: Date.now(), ...result })
      resolve(result)
    }

    scriptEl.src = `${url}&alt=json-in-script&callback=${cbId}`
    scriptEl.async = true
    scriptEl.onerror = () => {
      if (done) return
      done = true
      clearTimeout(timer)
      cleanup()
      reject(new Error('network'))
    }
    document.body.appendChild(scriptEl)
  })
}

export function useBloggerFeed(options: {
  label?: string
  limit?: number
  categoryCls?: string
  categoryLabel?: string
}) {
  const entries = ref<BlogEntry[]>([])
  const totalResults = ref(0)
  const loading = ref(false)
  const error = ref('')

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const labelPart = options.label ? `/-/${encodeURIComponent(options.label)}` : ''
      const url = `${SITE.blog.feed}${labelPart}?max-results=${options.limit ?? 3}`
      const res = await jsonpFetch(url)
      entries.value = res.entries.map((e) =>
        parseEntry(e, options.categoryCls, options.categoryLabel),
      )
      totalResults.value = res.total
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Error cargando artículos'
    } finally {
      loading.value = false
    }
  }

  return { entries, totalResults, loading, error, load }
}
