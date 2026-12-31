<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { fetchSitePageBySlug } from '../lib/queries/cms'
import { sanitizeHtml } from '../shared/utils/sanitizeHtml'
import PageHeroCanvas from '../shared/components/PageHeroCanvas.vue'
import '../assets/scss/modules/article.scss'
import type { SitePage } from '../types/supabase'

const route = useRoute()
const page = ref<SitePage | null>(null)
const loading = ref(true)
const notFound = ref(false)

const safeContent = computed(() => sanitizeHtml(page.value?.contenido_html))

useHead(() => ({
  title: page.value ? `${page.value.titulo} | LexGeoCat` : 'LexGeoCat',
  meta: page.value?.meta_description
    ? [{ name: 'description', content: page.value.meta_description }]
    : [],
}))

async function loadPage() {
  const slug = String(route.params.slug || '').trim()
  if (!slug) {
    notFound.value = true
    loading.value = false
    return
  }
  loading.value = true
  notFound.value = false
  try {
    const found = await fetchSitePageBySlug(slug)
    page.value = found
    notFound.value = !found
  } catch {
    notFound.value = true
  } finally {
    loading.value = false
  }
}

watch(() => route.params.slug, loadPage)
onMounted(loadPage)
</script>

<template>
  <section
    v-if="loading"
    class="page-hero"
  >
    <div
      class="c"
      style="text-align: center; padding: 64px 0"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-spinner fa-spin"
        style="font-size: 1.6rem; color: var(--copper)"
      />
    </div>
  </section>

  <section
    v-else-if="notFound || !page"
    class="page-hero"
  >
    <div
      class="c"
      style="text-align: center"
    >
      <span class="sl">404</span>
      <h1 class="st">
        Página no encontrada
      </h1>
      <p
        class="sd"
        style="margin: 0 auto 24px"
      >
        La página solicitada no existe o ya no está publicada.
      </p>
      <router-link
        to="/"
        class="btn btn-gold"
      >
        Volver al inicio
      </router-link>
    </div>
  </section>

  <template v-else>
    <section class="page-hero">
      <PageHeroCanvas theme="default" />
      <div class="c">
        <div class="page-hero-icon">
          <i
            aria-hidden="true"
            :class="'fa-solid ' + (page.icono || 'fa-file-lines')"
          />
        </div>
        <span class="sl">{{ page.badge || 'LexGeoCat' }}</span>
        <h1 class="st">
          {{ page.titulo }}
        </h1>
        <p
          v-if="page.subtitulo"
          class="sd"
        >
          {{ page.subtitulo }}
        </p>
      </div>
    </section>

    <section class="page-content">
      <div class="c">
        <!-- eslint-disable vue/no-v-html -->
        <article
          class="at-body"
          v-html="safeContent"
        />
        <!-- eslint-enable vue/no-v-html -->
      </div>
    </section>
  </template>
</template>
