<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import DefaultLayout from './shared/layouts/DefaultLayout.vue'
import { useCmsStore } from './stores/cms'

const route = useRoute()
const router = useRouter()
const cms = useCmsStore()
const SITE_URL = 'https://lexgeocat.github.io'

const ready = ref(false)
router.isReady().then(() => { ready.value = true })

onMounted(() => {
  void cms.loadPublic()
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
    { name: 'twitter:image', content: ogImage },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
  ],
  link: [{ rel: 'canonical', href: canonical }],
})
</script>

<template>
  <router-view v-if="ready && isAdmin" />
  <DefaultLayout v-else-if="ready" />
</template>
