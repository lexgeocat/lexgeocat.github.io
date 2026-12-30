import DOMPurify from 'dompurify'

/**
 * Sanitiza HTML enriquecido generado desde el editor TipTap/CMS
 * antes de renderizarlo con v-html en el sitio público.
 */
export function sanitizeHtml(dirty: string | null | undefined): string {
  if (!dirty) return ''
  if (typeof window === 'undefined') return dirty
  return DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel', 'class', 'id', 'style'],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  })
}
