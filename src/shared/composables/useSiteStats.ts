import { ref } from 'vue'
import { SITE } from '../../config/site'

const WORKER_BASE = SITE.worker.replace(/\/+$/, '')
export const FLAG_CDN = 'https://flagcdn.com/24x18/'
export const FLAG_CDN_2X = 'https://flagcdn.com/48x36/'
export const NO_TRACK_KEY = 'lexgeocat_no_track'
const MAX_FLAGS = 6

export const COUNTRY_ES: Record<string, string> = {
  BO: 'Bolivia',
  AR: 'Argentina',
  CL: 'Chile',
  PE: 'Perú',
  CO: 'Colombia',
  MX: 'México',
  ES: 'España',
  US: 'Estados Unidos',
  BR: 'Brasil',
  EC: 'Ecuador',
  PY: 'Paraguay',
  UY: 'Uruguay',
  VE: 'Venezuela',
  PA: 'Panamá',
  CR: 'Costa Rica',
  GT: 'Guatemala',
  HN: 'Honduras',
  SV: 'El Salvador',
  NI: 'Nicaragua',
  CU: 'Cuba',
  DO: 'Rep. Dominicana',
  PR: 'Puerto Rico',
  DE: 'Alemania',
  FR: 'Francia',
  IT: 'Italia',
  GB: 'Reino Unido',
  PT: 'Portugal',
  NL: 'Países Bajos',
  RU: 'Rusia',
  CN: 'China',
  JP: 'Japón',
  KR: 'Corea del Sur',
  IN: 'India',
  AU: 'Australia',
  CA: 'Canadá',
  ZA: 'Sudáfrica',
  NG: 'Nigeria',
  EG: 'Egipto',
  SG: 'Singapur',
  CH: 'Suiza',
  SE: 'Suecia',
  NO: 'Noruega',
  DK: 'Dinamarca',
  FI: 'Finlandia',
  PL: 'Polonia',
  CZ: 'Rep. Checa',
  AT: 'Austria',
  BE: 'Bélgica',
  TR: 'Turquía',
  IL: 'Israel',
  UA: 'Ucrania',
  TH: 'Tailandia',
  ID: 'Indonesia',
}

export interface LocationStat {
  code: string
  count: number
  name: string
}

interface PublicStatsResponse {
  ok?: boolean
  mostrar?: boolean
  totalVistas?: number
  vistasHoy?: number
  enLinea?: number
  totalPaises?: number
  paises?: Array<{ codigo: string; vistas: number }>
}

const visible = ref(true)
const totalViews = ref(0)
const displayViews = ref(0)
const todayViews = ref(0)
const onlineCount = ref(0)
const totalCountries = ref(0)
const locations = ref<LocationStat[]>([])
const loaded = ref(false)

let currentPath = ''
let visibleStartMs = Date.now()
let accVisibleMs = 0
let listenersBound = false

function isNoTrack(): boolean {
  if (typeof window === 'undefined') return true
  if (navigator.webdriver) return true
  try {
    return localStorage.getItem(NO_TRACK_KEY) === '1'
  } catch {
    return false
  }
}

function getSessionId(): string {
  if (typeof window === 'undefined') return ''
  try {
    let s = sessionStorage.getItem('lg_sid')
    if (s && s.length >= 8) return s
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
    s = ''
    for (let i = 0; i < 12; i++) s += chars.charAt(Math.floor(Math.random() * chars.length))
    sessionStorage.setItem('lg_sid', s)
    return s
  } catch {
    return ''
  }
}

function sendPing(payload: Record<string, unknown>, preferBeacon = false): void {
  if (isNoTrack()) return
  try {
    const body = JSON.stringify({ site: 'main', ...payload })
    if (preferBeacon && navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' })
      if (navigator.sendBeacon(`${WORKER_BASE}/ping`, blob)) return
    }
    fetch(`${WORKER_BASE}/ping`, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body,
      keepalive: true,
    }).catch(() => {})
  } catch {
    /* silencioso */
  }
}

function flushDuration(): void {
  if (!currentPath || isNoTrack()) return
  if (document.visibilityState === 'visible') {
    accVisibleMs += Math.max(0, Date.now() - visibleStartMs)
    visibleStartMs = Date.now()
  }
  const segs = Math.round(accVisibleMs / 1000)
  if (segs >= 2) {
    sendPing({ t: 'd', p: currentPath, s: getSessionId(), d: segs }, true)
    accVisibleMs = 0
  }
}

function bindGlobalTrackers(): void {
  if (listenersBound || typeof window === 'undefined') return
  listenersBound = true

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      accVisibleMs += Math.max(0, Date.now() - visibleStartMs)
      flushDuration()
    } else {
      visibleStartMs = Date.now()
    }
  })

  window.addEventListener('pagehide', flushDuration)

  document.addEventListener(
    'click',
    (ev) => {
      if (isNoTrack()) return
      const target = ev.target as Element | null
      const el = target?.closest?.('a, button, [data-lg-ev]')
      if (!el) return
      let evName = el.getAttribute('data-lg-ev') || ''
      if (!evName && el.tagName === 'A') {
        const href = (el.getAttribute('href') || '').toLowerCase()
        if (href.includes('wa.me') || href.includes('whatsapp.com')) evName = 'clic_whatsapp'
        else if (href.includes('iuriscore') || href.includes('legal-hub')) evName = 'clic_iuriscore'
        else if (href.startsWith('/blog') || href.includes('/blog/')) evName = 'clic_blog'
        else if (href.includes('/contacto')) evName = 'clic_contacto'
        else if (href.includes('/servicios')) evName = 'clic_cotizar'
        else if (href.includes('/normativa') || href.includes('/recursos') || href.endsWith('.pdf')) {
          evName = 'clic_recurso'
        }
      }
      if (evName) {
        sendPing({ t: 'e', p: currentPath || location.pathname || '/', e: evName, s: getSessionId() })
      }
    },
    true,
  )
}

export function trackPageView(fullPath: string, title?: string): void {
  if (typeof window === 'undefined') return
  if (fullPath.startsWith('/admin')) return
  bindGlobalTrackers()
  if (currentPath && currentPath !== fullPath) {
    flushDuration()
  }
  currentPath = fullPath.split(/[?#]/)[0] || '/'
  visibleStartMs = Date.now()
  accVisibleMs = 0

  const qs = new URLSearchParams(location.search || '')
  sendPing({
    t: 'v',
    p: currentPath,
    tt: (title || document.title || '').slice(0, 140),
    r: document.referrer || '',
    s: getSessionId(),
    sc: `${screen.width || 0}x${screen.height || 0}`,
    us: qs.get('utm_source') || '',
    um: qs.get('utm_medium') || '',
    uc: qs.get('utm_campaign') || '',
  })
}

function animateCount(target: number): void {
  if (target <= 1 || typeof requestAnimationFrame === 'undefined') {
    displayViews.value = target
    return
  }
  const start = performance.now()
  const dur = 650
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / dur)
    const ease = 1 - Math.pow(1 - p, 3)
    displayViews.value = Math.round(target * ease)
    if (p < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

export function useSiteStats() {
  async function load(): Promise<void> {
    if (loaded.value) return
    loaded.value = true

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    try {
      const res = await fetch(`${WORKER_BASE}/public?site=main`, {
        cache: 'no-store',
        signal: controller.signal,
      })
      if (!res.ok) return
      const data = (await res.json()) as PublicStatsResponse
      visible.value = data.mostrar !== false
      totalViews.value = Number(data.totalVistas || 0)
      todayViews.value = Number(data.vistasHoy || 0)
      onlineCount.value = Number(data.enLinea || 0)
      totalCountries.value = Number(data.totalPaises || 0)
      animateCount(totalViews.value)

      const shown: LocationStat[] = []
      for (const loc of data.paises || []) {
        if (shown.length >= MAX_FLAGS) break
        const code = String(loc.codigo || '').toUpperCase().slice(0, 2)
        if (!/^[A-Z]{2}$/.test(code)) continue
        shown.push({
          code: code.toLowerCase(),
          count: Number(loc.vistas || 0),
          name: COUNTRY_ES[code] || code,
        })
      }
      locations.value = shown
    } catch {
      /* silencioso */
    } finally {
      clearTimeout(timeout)
    }
  }

  return {
    visible,
    totalViews,
    displayViews,
    todayViews,
    onlineCount,
    totalCountries,
    locations,
    load,
  }
}
