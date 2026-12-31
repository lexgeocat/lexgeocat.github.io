<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import DefaultLayout from './shared/layouts/DefaultLayout.vue'
import { useCmsStore } from './stores/cms'

const route = useRoute()
const router = useRouter()
const cms = useCmsStore()
const SITE_URL = 'https://lexgeocat.github.io'

const ready = ref(false)
const scrollPct = ref(0)
router.isReady().then(() => { ready.value = true })

const SPOTLIGHT_SELECTOR =
  '.cat-card, .fd-card, .mv-card, .pc, .svc-item, .prof-dir-card, .cred-card, .process-step, .inst-founder-card'

let scrollRaf = 0

function onGlobalScroll() {
  if (scrollRaf) return
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = 0
    const doc = document.documentElement
    const max = Math.max(1, doc.scrollHeight - window.innerHeight)
    scrollPct.value = Math.min(100, Math.max(0, (window.scrollY / max) * 100))
  })
}

let activeSpotCard: HTMLElement | null = null
let spotRect: DOMRect | null = null

function onGlobalPointerMove(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  const target = e.target as Element | null
  const card = target?.closest?.(SPOTLIGHT_SELECTOR) as HTMLElement | null
  if (!card) {
    activeSpotCard = null
    spotRect = null
    return
  }
  if (card !== activeSpotCard || !spotRect) {
    activeSpotCard = card
    spotRect = card.getBoundingClientRect()
  }
  if (!spotRect.width || !spotRect.height) return
  card.style.setProperty('--mx', `${(((e.clientX - spotRect.left) / spotRect.width) * 100).toFixed(1)}%`)
  card.style.setProperty('--my', `${(((e.clientY - spotRect.top) / spotRect.height) * 100).toFixed(1)}%`)
}

let cmsDeferredTimer = 0
const cmsTriggerEvents = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const

function triggerCmsLoad() {
  if (cmsDeferredTimer) {
    window.clearTimeout(cmsDeferredTimer)
    cmsDeferredTimer = 0
  }
  for (const ev of cmsTriggerEvents) {
    window.removeEventListener(ev, triggerCmsLoad)
  }
  void cms.loadPublic()
}

onMounted(() => {
  // En Home diferimos Supabase hasta interacción o 3.2s para no competir con LCP; en otras rutas carga de inmediato
  if (route.path === '/' || route.path === '/index.html') {
    for (const ev of cmsTriggerEvents) {
      window.addEventListener(ev, triggerCmsLoad, { once: true, passive: true })
    }
    cmsDeferredTimer = window.setTimeout(triggerCmsLoad, 3200)
  } else {
    void cms.loadPublic()
  }
  window.addEventListener('scroll', onGlobalScroll, { passive: true })
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.addEventListener('pointermove', onGlobalPointerMove, { passive: true })
  }
})

onUnmounted(() => {
  if (cmsDeferredTimer) window.clearTimeout(cmsDeferredTimer)
  for (const ev of cmsTriggerEvents) {
    window.removeEventListener(ev, triggerCmsLoad)
  }
  if (scrollRaf) cancelAnimationFrame(scrollRaf)
  window.removeEventListener('scroll', onGlobalScroll)
  document.removeEventListener('pointermove', onGlobalPointerMove)
})

const isAdmin = computed(() => route.path.startsWith('/admin'))

const title = computed(
  () => (route.meta.title as string) || 'LexGeoCat — Derecho, Catastro y Geomática en Bolivia',
)
const description = computed(
  () =>
    (route.meta.description as string) ||
    'Servicios profesionales en Derecho, Catastro, Ordenamiento Territorial, Geografía, Topografía, Geodesia, Geomática y Desarrollo de Software en Bolivia.',
)
const canonical = computed(() => SITE_URL + route.path)
const robots = computed(() => (route.meta.noindex ? 'noindex,follow' : 'index,follow'))

// OG Image estática para que el cliente no pise la generada en build/SSR
const ogImage = 'https://lexgeocat.github.io/og-image.png'

useHead({
  title,
  meta: [
    { name: 'description', content: description },
    { name: 'robots', content: robots },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: canonical },
    { property: 'og:type', content: 'website' },
    { property: 'og:locale', content: 'es_BO' },
    { property: 'og:site_name', content: 'LexGeoCat' },
    { property: 'og:image', content: ogImage },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: ogImage },
  ],
  link: [{ rel: 'canonical', href: canonical }],
})
</script>

<template>
  <div
    v-if="ready && !isAdmin"
    class="site-scroll-progress"
    aria-hidden="true"
  >
    <span :style="{ width: `${scrollPct.toFixed(2)}%` }" />
  </div>
  <router-view v-if="ready && isAdmin" />
  <DefaultLayout v-else-if="ready" />
</template>

<style>
.site-scroll-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2.5px;
  z-index: 1200;
  pointer-events: none;
  background: transparent;
}

.site-scroll-progress span {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--copper), var(--sapphire), var(--copper));
  box-shadow: 0 0 10px var(--color-glow-copper);
  transition: width 0.08s linear;
}
</style>
