import { computed, ref } from 'vue'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const DISMISS_KEY = 'lgc_pwa_dismiss_until'
const DISMISS_MS = 7 * 24 * 60 * 60 * 1000

const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null)
const isInstalled = ref(false)
const isOffline = ref(typeof navigator !== 'undefined' ? !navigator.onLine : false)
const updateReady = ref(false)
const bannerDismissed = ref(false)
const isIosSafari = ref(false)
let waitingWorker: ServiceWorker | null = null
let initialized = false

function readDismissed(): boolean {
  try {
    const until = Number(localStorage.getItem(DISMISS_KEY) || '0')
    return until > Date.now()
  } catch {
    return false
  }
}

export function initPwa(): void {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  bannerDismissed.value = readDismissed()

  const nav = window.navigator as Navigator & { standalone?: boolean }
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches || Boolean(nav.standalone)
  isInstalled.value = standalone

  const ua = navigator.userAgent || ''
  const ios = /iPad|iPhone|iPod/i.test(ua)
  const webkit = /WebKit/i.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua)
  isIosSafari.value = ios && webkit && !standalone

  window.addEventListener('online', () => {
    isOffline.value = false
  })
  window.addEventListener('offline', () => {
    isOffline.value = true
  })

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt.value = e as BeforeInstallPromptEvent
  })

  window.addEventListener('appinstalled', () => {
    isInstalled.value = true
    deferredPrompt.value = null
  })

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((reg) => {
          if (reg.waiting) {
            waitingWorker = reg.waiting
            updateReady.value = true
          }
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing
            if (!nw) return
            nw.addEventListener('statechange', () => {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                waitingWorker = nw
                updateReady.value = true
              }
            })
          })
        })
        .catch(() => {
          /* SW opcional si el navegador lo restringe */
        })
    })
  }
}

export function usePwa() {
  const canInstall = computed(() => !isInstalled.value && (Boolean(deferredPrompt.value) || isIosSafari.value))
  const showInstallBanner = computed(() => canInstall.value && !bannerDismissed.value)

  async function promptInstall(): Promise<boolean> {
    if (!deferredPrompt.value) return false
    const ev = deferredPrompt.value
    deferredPrompt.value = null
    await ev.prompt()
    const choice = await ev.userChoice
    if (choice.outcome === 'accepted') {
      isInstalled.value = true
      return true
    }
    dismissInstall()
    return false
  }

  function dismissInstall() {
    bannerDismissed.value = true
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_MS))
    } catch {
      /* ignore storage quota */
    }
  }

  function applyUpdate() {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' })
    }
    updateReady.value = false
    window.location.reload()
  }

  return {
    canInstall,
    hasNativePrompt: computed(() => Boolean(deferredPrompt.value)),
    isIosSafari,
    isInstalled,
    isOffline,
    updateReady,
    showInstallBanner,
    promptInstall,
    dismissInstall,
    applyUpdate,
  }
}
