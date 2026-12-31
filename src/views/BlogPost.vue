<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import {
  fetchBlogComentariosPublic,
  fetchBlogPostBySlug,
  fetchBlogPostsPublic,
  incrementBlogPostView,
  insertBlogComentario,
} from '../lib/queries/blog'
import { mapPostToEntry } from '../features/blog/useBlogFeed'
import BlogCard from '../features/blog/BlogCard.vue'
import { sanitizeHtml } from '../shared/utils/sanitizeHtml'
import { checkSubmission, generateCaptcha, recordSubmission, type CaptchaChallenge } from '../features/cotizador/anti-spam'
import { useCmsStore } from '../stores/cms'
import { SITE_URL } from '../routes.meta'
import '../assets/scss/modules/article.scss'
import type { BlogComentario, BlogPost, Profesional } from '../types/supabase'

const route = useRoute()
const cms = useCmsStore()

const post = ref<BlogPost | null>(null)
const related = ref<BlogPost[]>([])
const comentarios = ref<BlogComentario[]>([])
const loading = ref(true)
const notFound = ref(false)
const copied = ref(false)
const progress = ref(0)
const bodyRef = ref<HTMLElement | null>(null)

// Comentarios form + anti-spam
const cmtOpenedAt = ref(Date.now())
const cmtChallenge = ref<CaptchaChallenge>(generateCaptcha())
const cmtNombre = ref('')
const cmtEmail = ref('')
const cmtTexto = ref('')
const cmtCaptcha = ref('')
const cmtHoneypot = ref('')
const cmtSubmitting = ref(false)
const cmtSuccess = ref(false)
const cmtError = ref('')

interface TocItem {
  id: string
  text: string
  level: number
}

const autorPerfil = computed<Profesional | null>(() => {
  if (!post.value) return null
  if (post.value.autor_id) {
    return cms.profesionales.find((p) => p.id === post.value!.autor_id) ?? null
  }
  return cms.fundador
})

const comentariosActivos = computed(
  () => Boolean(post.value?.permitir_comentarios && cms.config.comentarios_habilitados),
)

const parsedContent = computed<{ html: string; toc: TocItem[] }>(() => {
  const clean = sanitizeHtml(post.value?.contenido_html)
  if (!clean || typeof DOMParser === 'undefined') return { html: clean, toc: [] }
  const doc = new DOMParser().parseFromString(clean, 'text/html')
  const items: TocItem[] = []
  let idx = 0
  doc.querySelectorAll('h2, h3').forEach((el) => {
    const txt = (el.textContent || '').trim()
    if (!txt) return
    const id = `sec-${++idx}-${txt
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 32)}`
    el.id = id
    items.push({ id, text: txt, level: el.tagName === 'H3' ? 3 : 2 })
  })
  return { html: doc.body.innerHTML, toc: items }
})

const processedHtml = computed(() => parsedContent.value.html)
const toc = computed(() => parsedContent.value.toc)

const formattedDate = computed(() => {
  const raw = post.value?.publicado_en || post.value?.created_at
  if (!raw) return ''
  return new Date(raw).toLocaleDateString('es-BO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
})

const relatedEntries = computed(() => related.value.map((p) => mapPostToEntry(p)))

const currentUrl = computed(() =>
  post.value ? `${SITE_URL}/blog/${post.value.slug}` : `${SITE_URL}/blog`,
)

useHead(() => {
  if (!post.value) return { title: 'Blog | LexGeoCat' }
  const img = post.value.portada_url || `${SITE_URL}/og-image.png`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.value.titulo,
    description: post.value.resumen,
    image: [img],
    datePublished: post.value.publicado_en || post.value.created_at,
    dateModified: post.value.updated_at || post.value.created_at,
    author: { '@type': 'Person', name: post.value.autor_nombre || cms.config.founder },
    publisher: { '@type': 'Organization', name: cms.config.name, url: SITE_URL },
    mainEntityOfPage: { '@type': 'WebPage', '@id': currentUrl.value },
  }
  return {
    title: `${post.value.titulo} | Blog ${cms.config.name}`,
    meta: [
      { name: 'description', content: post.value.resumen || post.value.titulo },
      { property: 'og:type', content: 'article' },
      { property: 'og:title', content: post.value.titulo },
      { property: 'og:description', content: post.value.resumen || post.value.titulo },
      { property: 'og:image', content: img },
      { property: 'og:url', content: currentUrl.value },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: post.value.titulo },
      { name: 'twitter:image', content: img },
    ],
    script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(jsonLd) }],
  }
})

function onScroll() {
  const el = bodyRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.5)
  const passed = Math.max(0, Math.min(total, -rect.top + window.innerHeight * 0.2))
  progress.value = Math.round((passed / total) * 100)
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    /* noop */
  }
}

function shareUrl(net: 'fb' | 'x' | 'wa' | 'tg'): string {
  const u = encodeURIComponent(currentUrl.value)
  const t = encodeURIComponent(post.value?.titulo || 'LexGeoCat')
  if (net === 'fb') return `https://www.facebook.com/sharer/sharer.php?u=${u}`
  if (net === 'x') return `https://twitter.com/intent/tweet?url=${u}&text=${t}`
  if (net === 'wa') return `https://wa.me/?text=${t}%20${u}`
  return `https://t.me/share/url?url=${u}&text=${t}`
}

async function submitComment() {
  if (!post.value || cmtSubmitting.value) return
  cmtError.value = ''
  cmtSuccess.value = false

  if (cmtNombre.value.trim().length < 2) {
    cmtError.value = 'Ingresa tu nombre (mínimo 2 caracteres).'
    return
  }
  if (cmtTexto.value.trim().length < 3) {
    cmtError.value = 'Escribe un comentario más detallado.'
    return
  }

  const verdict = checkSubmission({
    openedAt: cmtOpenedAt.value,
    challenge: cmtChallenge.value,
    userAnswer: cmtCaptcha.value,
    honeypot: cmtHoneypot.value,
  })
  if (!verdict.ok) {
    cmtError.value = verdict.message || 'Verificación anti-spam fallida.'
    cmtChallenge.value = generateCaptcha()
    cmtCaptcha.value = ''
    return
  }

  cmtSubmitting.value = true
  try {
    await insertBlogComentario({
      post_id: post.value.id,
      autor_nombre: cmtNombre.value,
      autor_email: cmtEmail.value || null,
      contenido: cmtTexto.value,
    })
    recordSubmission()
    cmtSuccess.value = true
    cmtNombre.value = ''
    cmtEmail.value = ''
    cmtTexto.value = ''
    cmtCaptcha.value = ''
    cmtChallenge.value = generateCaptcha()
  } catch (e) {
    cmtError.value = e instanceof Error ? e.message : 'No se pudo enviar tu comentario.'
  } finally {
    cmtSubmitting.value = false
  }
}

async function loadPost() {
  const slug = String(route.params.slug || '').trim()
  if (!slug) {
    notFound.value = true
    loading.value = false
    return
  }
  loading.value = true
  notFound.value = false
  toc.value = []
  cmtOpenedAt.value = Date.now()
  cmtChallenge.value = generateCaptcha()
  cmtSuccess.value = false
  cmtError.value = ''

  try {
    const found = await fetchBlogPostBySlug(slug)
    if (!found) {
      post.value = null
      notFound.value = true
      return
    }
    post.value = found
    void incrementBlogPostView(slug)

    const [cmts, rel] = await Promise.all([
      fetchBlogComentariosPublic(found.id).catch(() => [] as BlogComentario[]),
      fetchBlogPostsPublic({ categoria: found.categoria, limit: 6 }).catch(() => [] as BlogPost[]),
    ])
    comentarios.value = cmts
    related.value = rel.filter((x) => x.id !== found.id).slice(0, 3)
  } catch {
    notFound.value = true
  } finally {
    loading.value = false
  }
}

function initials(name: string): string {
  const p = name.trim().split(/\s+/).filter(Boolean)
  return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1]![0] : '')).toUpperCase() || 'LG'
}

watch(() => route.params.slug, loadPost)

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  loadPost()
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <div
    class="read-progress"
    :style="{ width: progress + '%' }"
    aria-hidden="true"
  />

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
    v-else-if="notFound || !post"
    class="page-hero"
  >
    <div
      class="c"
      style="text-align: center"
    >
      <span class="sl">404</span>
      <h1 class="st">
        Artículo no encontrado
      </h1>
      <p
        class="sd"
        style="margin: 0 auto 24px"
      >
        El artículo que buscas no existe o fue despublicado.
      </p>
      <router-link
        to="/blog"
        class="btn btn-gold"
      >
        Volver al Blog
      </router-link>
    </div>
  </section>

  <section
    v-else
    class="page-wrap"
    style="padding-top: calc(var(--h) + 56px + 28px); padding-bottom: 72px"
  >
    <div class="c">
      <div class="bp-layout">
        <article class="bp-article">
          <nav
            class="bp-crumb"
            aria-label="Migas de pan"
          >
            <router-link to="/">
              Inicio
            </router-link>
            <span>/</span>
            <router-link to="/blog">
              Blog
            </router-link>
            <span>/</span>
            <router-link :to="{ path: '/blog', query: { cat: post.categoria } }">
              {{ post.categoria }}
            </router-link>
          </nav>

          <div
            v-if="post.etiquetas?.length"
            class="bp-tags"
          >
            <router-link
              v-for="tag in post.etiquetas"
              :key="tag"
              :to="{ path: '/blog', query: { tag } }"
              class="bp-tag"
            >
              #{{ tag }}
            </router-link>
          </div>

          <h1 class="bp-title">
            {{ post.titulo }}
          </h1>

          <div class="bp-meta">
            <span>
              <i
                aria-hidden="true"
                class="fa-solid fa-user"
              /> {{ post.autor_nombre }}
            </span>
            <span v-if="formattedDate">
              <i
                aria-hidden="true"
                class="fa-regular fa-calendar"
              /> {{ formattedDate }}
            </span>
            <span>
              <i
                aria-hidden="true"
                class="fa-regular fa-clock"
              /> {{ post.tiempo_lectura_min || 3 }} min de lectura
            </span>
            <span>
              <i
                aria-hidden="true"
                class="fa-regular fa-eye"
              /> {{ (post.vistas || 0).toLocaleString('es-BO') }} lecturas
            </span>
          </div>

          <figure
            v-if="post.portada_url"
            class="bp-cover"
          >
            <img
              :src="post.portada_url"
              :alt="post.titulo"
              width="960"
              height="540"
              decoding="async"
            >
          </figure>

          <!-- eslint-disable vue/no-v-html -->
          <div
            ref="bodyRef"
            class="at-body bp-content"
            v-html="processedHtml"
          />
          <!-- eslint-enable vue/no-v-html -->

          <div class="bp-share">
            <span class="bp-share__lbl">
              <i
                aria-hidden="true"
                class="fa-solid fa-share-nodes"
              /> Compartir:
            </span>
            <a
              :href="shareUrl('fb')"
              target="_blank"
              rel="noopener"
              aria-label="Compartir en Facebook"
              class="bp-share__btn"
            ><i
              aria-hidden="true"
              class="fa-brands fa-facebook-f"
            /></a>
            <a
              :href="shareUrl('x')"
              target="_blank"
              rel="noopener"
              aria-label="Compartir en X"
              class="bp-share__btn"
            ><i
              aria-hidden="true"
              class="fa-brands fa-x-twitter"
            /></a>
            <a
              :href="shareUrl('wa')"
              target="_blank"
              rel="noopener"
              aria-label="Compartir en WhatsApp"
              class="bp-share__btn"
            ><i
              aria-hidden="true"
              class="fa-brands fa-whatsapp"
            /></a>
            <a
              :href="shareUrl('tg')"
              target="_blank"
              rel="noopener"
              aria-label="Compartir en Telegram"
              class="bp-share__btn"
            ><i
              aria-hidden="true"
              class="fa-brands fa-telegram"
            /></a>
            <button
              type="button"
              class="bp-share__btn"
              :aria-label="copied ? 'Enlace copiado' : 'Copiar enlace'"
              :title="copied ? 'Enlace copiado' : 'Copiar enlace'"
              @click="copyLink"
            >
              <i
                aria-hidden="true"
                :class="copied ? 'fa-solid fa-check' : 'fa-solid fa-link'"
              />
            </button>
          </div>

          <div
            v-if="autorPerfil"
            class="bp-author-box"
          >
            <img
              v-if="autorPerfil.foto_url"
              :src="autorPerfil.foto_url"
              :alt="autorPerfil.nombre"
              width="64"
              height="64"
              loading="lazy"
              decoding="async"
              class="bp-author-ava"
            >
            <div
              v-else
              class="bp-author-ava bp-author-ava--txt"
            >
              {{ initials(autorPerfil.nombre) }}
            </div>
            <div>
              <strong>{{ autorPerfil.nombre }}</strong>
              <div class="bp-author-role">
                {{ autorPerfil.cargo }}
              </div>
              <p v-if="autorPerfil.bio">
                {{ autorPerfil.bio }}
              </p>
            </div>
          </div>

          <!-- Comentarios -->
          <section
            v-if="comentariosActivos"
            class="bp-comments"
          >
            <h3>
              <i
                aria-hidden="true"
                class="fa-regular fa-comments"
              />
              Comentarios ({{ comentarios.length }})
            </h3>

            <div
              v-if="comentarios.length"
              class="bp-cmt-list"
            >
              <article
                v-for="c in comentarios"
                :key="c.id"
                class="bp-cmt-item"
              >
                <div class="bp-cmt-hd">
                  <strong>{{ c.autor_nombre }}</strong>
                  <span>{{ new Date(c.created_at).toLocaleDateString('es-BO', { year: 'numeric', month: 'short', day: 'numeric' }) }}</span>
                </div>
                <p>{{ c.contenido }}</p>
                <div
                  v-if="c.respuesta_admin"
                  class="bp-cmt-reply"
                >
                  <strong>Respuesta de {{ cms.config.name }}:</strong>
                  <p>{{ c.respuesta_admin }}</p>
                </div>
              </article>
            </div>
            <p
              v-else
              style="color: var(--text3); font-size: 0.88rem; margin-bottom: 18px"
            >
              Sé el primero en comentar este artículo.
            </p>

            <form
              class="bp-cmt-form"
              @submit.prevent="submitComment"
            >
              <h4>Deja un comentario</h4>
              <input
                v-model="cmtHoneypot"
                type="text"
                style="display: none"
                tabindex="-1"
                autocomplete="off"
              >
              <div class="bp-cmt-row">
                <input
                  v-model="cmtNombre"
                  type="text"
                  required
                  maxlength="80"
                  placeholder="Tu nombre *"
                  aria-label="Tu nombre"
                >
                <input
                  v-model="cmtEmail"
                  type="email"
                  maxlength="120"
                  placeholder="Correo (opcional, no se publica)"
                  aria-label="Tu correo electrónico"
                >
              </div>
              <textarea
                v-model="cmtTexto"
                required
                maxlength="2000"
                rows="4"
                placeholder="Escribe tu consulta o aporte…"
                aria-label="Comentario"
              />
              <div class="bp-cmt-captcha">
                <label :for="'cmt-cap'">Verificación: ¿Cuánto es <strong>{{ cmtChallenge.question }}</strong>?</label>
                <input
                  id="cmt-cap"
                  v-model="cmtCaptcha"
                  type="text"
                  inputmode="numeric"
                  required
                  placeholder="Resultado"
                >
              </div>
              <p
                v-if="cmtSuccess"
                role="status"
                class="bp-cmt-ok"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-circle-check"
                />
                ¡Gracias! Tu comentario fue enviado y se publicará tras moderación.
              </p>
              <p
                v-if="cmtError"
                role="alert"
                class="bp-cmt-err"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-triangle-exclamation"
                />
                {{ cmtError }}
              </p>
              <button
                type="submit"
                class="btn btn-gold"
                :disabled="cmtSubmitting"
              >
                <i
                  aria-hidden="true"
                  :class="cmtSubmitting ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-paper-plane'"
                />
                {{ cmtSubmitting ? 'Enviando…' : 'Publicar comentario' }}
              </button>
            </form>
          </section>

          <section
            v-if="relatedEntries.length"
            class="bp-related"
          >
            <h3>Artículos relacionados</h3>
            <div class="blog-grid">
              <BlogCard
                v-for="e in relatedEntries"
                :key="e.id"
                :entry="e"
              />
            </div>
          </section>
        </article>

        <aside
          v-if="toc.length"
          class="bp-toc"
          aria-label="Tabla de contenidos"
        >
          <h4>En este artículo</h4>
          <ul>
            <li
              v-for="item in toc"
              :key="item.id"
              :class="{ 'is-sub': item.level === 3 }"
            >
              <a :href="'#' + item.id">{{ item.text }}</a>
            </li>
          </ul>
        </aside>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.read-progress {
  position: fixed;
  top: 0;
  left: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--copper), var(--sapphire));
  z-index: 10002;
  pointer-events: none;
  transition: width 0.08s linear;
}

.bp-layout {
  display: grid;
  grid-template-columns: minmax(0, 780px) 260px;
  justify-content: center;
  gap: 36px;
  align-items: start;

  @media (width <= 1040px) {
    grid-template-columns: minmax(0, 780px);
  }
}

.bp-crumb {
  display: flex;
  gap: 8px;
  font-size: 0.8rem;
  color: var(--text3);
  margin-bottom: 14px;
  flex-wrap: wrap;

  a { color: var(--text2); }
}

.bp-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.bp-tag {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 99px;
  background: var(--copper-lt);
  color: var(--copper);
}

.bp-title {
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 3.4vw, 2.8rem);
  line-height: 1.15;
  margin-bottom: 14px;
}

.bp-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 0.82rem;
  color: var(--text3);
  margin-bottom: 22px;

  i { color: var(--copper); margin-right: 4px; }
}

.bp-cover {
  margin: 0 0 28px;
  border-radius: var(--r);
  overflow: hidden;
  border: 1px solid var(--border);

  img {
    width: 100%;
    max-height: 440px;
    object-fit: cover;
  }
}

.bp-content :deep(img) {
  border-radius: var(--r);
  margin: 20px auto;
  border: 1px solid var(--border);
}

.bp-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 18px 0;
  font-size: 0.88rem;

  th,
  td {
    border: 1px solid var(--border);
    padding: 8px 12px;
    text-align: left;
  }

  th {
    background: var(--bg2);
    font-weight: 700;
  }
}

.bp-share {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 16px 0;
  margin: 28px 0;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);

  &__lbl {
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--text2);
    margin-right: 6px;
  }

  &__btn {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--bg2);
    color: var(--text2);
    display: grid;
    place-items: center;
    cursor: pointer;
    transition: all 0.16s var(--ease);

    &:hover {
      background: var(--primario);
      border-color: var(--primario);
      color: #fff;
    }
  }
}

.bp-author-box {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 20px;
  border-radius: var(--r);
  background: var(--card);
  border: 1px solid var(--border);
  margin-bottom: 32px;

  strong { font-size: 1rem; color: var(--text); }
  p { font-size: 0.86rem; color: var(--text2); margin-top: 6px; }
}

.bp-author-ava {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 2px solid var(--copper-bd);

  &--txt {
    display: grid;
    place-items: center;
    background: var(--copper-lt);
    color: var(--copper);
    font-family: var(--font-heading);
    font-weight: 800;
    font-size: 1.15rem;
  }
}

.bp-author-role {
  font-size: 0.78rem;
  color: var(--copper);
  font-weight: 600;
}

.bp-comments {
  margin-top: 32px;
  padding-top: 28px;
  border-top: 1px solid var(--border);

  h3 {
    font-size: 1.2rem;
    margin-bottom: 18px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.bp-cmt-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}

.bp-cmt-item {
  padding: 14px 16px;
  border-radius: var(--r);
  background: var(--card);
  border: 1px solid var(--border);

  p { font-size: 0.9rem; color: var(--text2); white-space: pre-line; }
}

.bp-cmt-hd {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
  font-size: 0.84rem;

  span { color: var(--text3); font-size: 0.76rem; }
}

.bp-cmt-reply {
  margin-top: 10px;
  padding: 10px 12px;
  border-left: 3px solid var(--copper);
  background: var(--bg2);
  border-radius: 6px;
  font-size: 0.84rem;

  strong { display: block; color: var(--copper); margin-bottom: 4px; }
}

.bp-cmt-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  border-radius: var(--r);
  background: var(--card);
  border: 1px solid var(--border);

  h4 { font-size: 0.98rem; }

  input,
  textarea {
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg2);
    color: var(--text);
    font-family: var(--font-body);
    font-size: 0.9rem;
  }
}

.bp-cmt-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;

  @media (width <= 600px) {
    grid-template-columns: 1fr;
  }
}

.bp-cmt-captcha {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 0.85rem;

  input { width: 120px; }
}

.bp-cmt-ok {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--ok-bg);
  border: 1px solid var(--ok-borde);
  color: var(--ok);
  font-size: 0.85rem;
}

.bp-cmt-err {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--err-bg);
  border: 1px solid var(--err-borde);
  color: var(--err);
  font-size: 0.85rem;
}

.bp-related {
  margin-top: 40px;
  padding-top: 28px;
  border-top: 1px solid var(--border);

  h3 { margin-bottom: 18px; }
}

.bp-toc {
  position: sticky;
  top: calc(var(--h) + 56px);
  padding: 16px;
  border-radius: var(--r);
  background: var(--card);
  border: 1px solid var(--border);

  h4 {
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text3);
    margin-bottom: 10px;
  }

  ul {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  li.is-sub { padding-left: 12px; }

  a {
    font-size: 0.82rem;
    color: var(--text2);
    line-height: 1.35;

    &:hover { color: var(--copper); }
  }

  @media (width <= 1040px) {
    display: none;
  }
}
</style>
