import { getSupabase } from '../../lib/supabase/client'

export const SITE_MEDIA_BUCKET = 'site-media'
export const MAX_RAW_IMAGE_BYTES = 10 * 1024 * 1024

export type MediaFolder = 'blog' | 'profesionales' | 'sitio' | 'paginas'

export interface UploadedMedia {
  url: string
  path: string
}

function sanitizeBaseName(name: string): string {
  const base = name.replace(/\.[^.]+$/, '')
  return (
    base
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'imagen'
  )
}

/**
 * Convierte y redimensiona una imagen en el navegador a WebP optimizado
 * usando Canvas antes de subirla a Supabase Storage.
 */
export async function compressToWebP(
  file: File,
  maxWidth = 1600,
  quality = 0.84,
): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo seleccionado no es una imagen válida.')
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('La imagen supera el límite de 10 MB.')
  }
  if (file.type === 'image/svg+xml') return file

  const bitmapUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('No se pudo leer la imagen.'))
      el.src = bitmapUrl
    })

    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1
    const w = Math.max(1, Math.round(img.naturalWidth * scale))
    const h = Math.max(1, Math.round(img.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, w, h)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality),
    )
    if (!blob) return file
    return blob
  } finally {
    URL.revokeObjectURL(bitmapUrl)
  }
}

export async function uploadSiteMedia(
  file: File,
  folder: MediaFolder,
  maxWidth = 1600,
): Promise<UploadedMedia> {
  const webpBlob = await compressToWebP(file, maxWidth)
  const ext = webpBlob.type === 'image/webp' ? 'webp' : (file.name.split('.').pop() || 'jpg')
  const safe = sanitizeBaseName(file.name)
  const path = `${folder}/${Date.now()}-${safe}.${ext}`

  const { error } = await getSupabase()
    .storage.from(SITE_MEDIA_BUCKET)
    .upload(path, webpBlob, {
      upsert: true,
      contentType: webpBlob.type || 'image/webp',
      cacheControl: '31536000',
    })

  if (error) {
    throw new Error(`[site-media] ${error.message}`)
  }

  const { data } = getSupabase().storage.from(SITE_MEDIA_BUCKET).getPublicUrl(path)
  return { url: data.publicUrl, path }
}

export async function removeSiteMedia(path: string | null | undefined): Promise<void> {
  if (!path) return
  await getSupabase().storage.from(SITE_MEDIA_BUCKET).remove([path])
}
