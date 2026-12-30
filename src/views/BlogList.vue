<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchBlogPostsPublic } from '../lib/queries/blog'
import { mapPostToEntry } from '../features/blog/useBlogFeed'
import BlogCard from '../features/blog/BlogCard.vue'
import PageHeroCanvas from '../shared/components/PageHeroCanvas.vue'
import { useCmsStore } from '../stores/cms'
import type { BlogPost } from '../types/supabase'

const route = useRoute()
const router = useRouter()
const cms = useCmsStore()

const PAGE_SIZE = 9
const posts = ref<BlogPost[]>([])
const loading = ref(true)
const error = ref('')

const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
const filterCategoria = ref(typeof route.query.cat === 'string' ? route.query.cat : '')
const filterTag = ref(typeof route.query.tag === 'string' ? route.query.tag : '')
const filterYm = ref(typeof route.query.ym === 'string' ? route.query.ym : '')
const currentPage = ref(Math.max(1, Number(route.query.page) || 1))

function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function syncQuery() {
  const next: Record<string, string> = {}
  if (searchQuery.value.trim()) next.q = searchQuery.value.trim()
  if (filterCategoria.value) next.cat = filterCategoria.value
  if (filterTag.value) next.tag = filterTag.value
  if (filterYm.value) next.ym = filterYm.value
  if (currentPage.value > 1) next.page = String(currentPage.value)
  router.replace({ query: next })
}

watch([searchQuery, filterCategoria, filterTag, filterYm], () => {
  currentPage.value = 1
  syncQuery()
})
watch(currentPage, syncQuery)

const categorias = computed(() => {
  const map = new Map<string, number>()
  for (const p of posts.value) {
    const c = (p.categoria || 'General').trim()
    map.set(c, (map.get(c) || 0) + 1)
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1])
})

const etiquetas = computed(() => {
  const map = new Map<string, number>()
  for (const p of posts.value) {
    for (const t of p.etiquetas || []) {
      const clean = t.trim()
      if (clean) map.set(clean, (map.get(clean) || 0) + 1)
    }
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20)
})

const archivoMeses = computed(() => {
  const map = new Map<string, { ym: string; label: string; count: number }>()
  for (const p of posts.value) {
    const raw = p.publicado_en || p.created_at
    if (!raw) continue
    const d = new Date(raw)
    if (Number.isNaN(d.getTime())) continue
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = d.toLocaleDateString('es-BO', { year: 'numeric', month: 'long' })
    const prev = map.get(ym)
    if (prev) prev.count += 1
    else map.set(ym, { ym, label: label.charAt(0).toUpperCase() + label.slice(1), count: 1 })
  }
  return [...map.values()].sort((a, b) => b.ym.localeCompare(a.ym))
})

const masLeidos = computed(() =>
  [...posts.value].sort((a, b) => (b.vistas || 0) - (a.vistas || 0)).slice(0, 5),
)

const filtered = computed(() => {
  const q = normalize(searchQuery.value.trim())
  return posts.value.filter((p) => {
    if (filterCategoria.value && p.categoria.toLowerCase() !== filterCategoria.value.toLowerCase()) {
      return false
    }
    if (filterTag.value && !(p.etiquetas || []).some((t) => t.toLowerCase() === filterTag.value.toLowerCase())) {
      return false
    }
    if (filterYm.value) {
      const raw = p.publicado_en || p.created_at || ''
      if (!raw.startsWith(filterYm.value)) return false
    }
    if (q) {
      const hay = normalize(`${p.titulo} ${p.resumen} ${p.categoria} ${(p.etiquetas || []).join(' ')}`)
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))

const pagedEntries = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return filtered.value.slice(start, start + PAGE_SIZE).map((p) => mapPostToEntry(p))
})

const hasFilters = computed(
  () => Boolean(searchQuery.value.trim() || filterCategoria.value || filterTag.value || filterYm.value),
)

function clearFilters() {
  searchQuery.value = ''
  filterCategoria.value = ''
  filterTag.value = ''
  filterYm.value = ''
}

async function loadPosts() {
  loading.value = true
  error.value = ''
  try {
    posts.value = await fetchBlogPostsPublic()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudieron cargar los artículos.'
  } finally {
    loading.value = false
  }
}

onMounted(loadPosts)
</script>

<template>
  <section class="page-hero">
    <PageHeroCanvas theme="blog" />
    <div class="c">
      <div class="page-hero-icon">
        <i
          aria-hidden="true"
          class="fa-solid fa-newspaper"
        />
      </div>
      <span class="sl">Blog Técnico {{ cms.config.name }}</span>
      <h1 class="st">
        Artículos, Guías y Análisis
      </h1>
      <p class="sd">
        Publicaciones propias sobre derecho territorial, catastro multifinalitario, ordenamiento,
        geodesia, geomática y software aplicado a Bolivia.
      </p>
    </div>
  </section>

  <section class="page-content">
    <div class="c">
      <div class="blg-layout">
        <div class="blg-main">
          <div class="blg-toolbar">
            <div class="blg-search">
              <i
                aria-hidden="true"
                class="fa-solid fa-magnifying-glass"
              />
              <input
                v-model="searchQuery"
                type="search"
                aria-label="Buscar artículos del blog"
                placeholder="Buscar por título, tema o etiqueta…"
              >
            </div>
            <select
              v-model="filterCategoria"
              class="norm-select"
              aria-label="Filtrar por categoría"
            >
              <option value="">
                Todas las categorías
              </option>
              <option
                v-for="[cat, cnt] in categorias"
                :key="cat"
                :value="cat"
              >
                {{ cat }} ({{ cnt }})
              </option>
            </select>
            <button
              v-if="hasFilters"
              type="button"
              class="btn btn-ghost"
              style="padding: 8px 14px; font-size: 0.8rem"
              @click="clearFilters"
            >
              Limpiar
            </button>
          </div>

          <div
            v-if="filterTag || filterYm"
            class="blg-active-chips"
          >
            <span
              v-if="filterTag"
              class="blg-chip"
            >
              Etiqueta: #{{ filterTag }}
              <button
                type="button"
                aria-label="Quitar filtro etiqueta"
                @click="filterTag = ''"
              >×</button>
            </span>
            <span
              v-if="filterYm"
              class="blg-chip"
            >
              Archivo: {{ filterYm }}
              <button
                type="button"
                aria-label="Quitar filtro archivo"
                @click="filterYm = ''"
              >×</button>
            </span>
          </div>

          <div
            v-if="loading"
            class="blg-state"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-spinner fa-spin"
            />
            <span>Cargando artículos…</span>
          </div>

          <div
            v-else-if="error"
            class="blg-state"
            role="alert"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-triangle-exclamation"
            />
            <span>{{ error }}</span>
            <button
              type="button"
              class="btn btn-gold"
              @click="loadPosts"
            >
              Reintentar
            </button>
          </div>

          <div
            v-else-if="!pagedEntries.length"
            class="blg-state"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-feather-pointed"
            />
            <span>
              {{
                hasFilters
                  ? 'No encontramos artículos para los filtros seleccionados.'
                  : 'Aún no hay artículos publicados. Publica el primero desde el Panel Admin.'
              }}
            </span>
            <button
              v-if="hasFilters"
              type="button"
              class="btn btn-ghost"
              @click="clearFilters"
            >
              Ver todos
            </button>
          </div>

          <template v-else>
            <div class="blg-grid">
              <BlogCard
                v-for="e in pagedEntries"
                :key="e.id"
                :entry="e"
              />
            </div>

            <nav
              v-if="totalPages > 1"
              class="blg-pager"
              aria-label="Paginación del blog"
            >
              <button
                type="button"
                class="btn btn-ghost"
                :disabled="currentPage <= 1"
                @click="currentPage--"
              >
                ← Anterior
              </button>
              <span class="blg-pager__info">Página {{ currentPage }} de {{ totalPages }}</span>
              <button
                type="button"
                class="btn btn-ghost"
                :disabled="currentPage >= totalPages"
                @click="currentPage++"
              >
                Siguiente →
              </button>
            </nav>
          </template>
        </div>

        <aside
          class="blg-sidebar"
          aria-label="Barra lateral del blog"
        >
          <div
            v-if="masLeidos.length"
            class="blg-widget"
          >
            <h3 class="blg-widget__hd">
              <i
                aria-hidden="true"
                class="fa-solid fa-fire"
              /> Más leídos
            </h3>
            <ol class="blg-top-list">
              <li
                v-for="(p, idx) in masLeidos"
                :key="p.id"
              >
                <router-link :to="`/blog/${p.slug}`">
                  <span class="blg-top-num">{{ idx + 1 }}</span>
                  <div>
                    <strong>{{ p.titulo }}</strong>
                    <small>{{ (p.vistas || 0).toLocaleString('es-BO') }} lecturas</small>
                  </div>
                </router-link>
              </li>
            </ol>
          </div>

          <div
            v-if="categorias.length"
            class="blg-widget"
          >
            <h3 class="blg-widget__hd">
              <i
                aria-hidden="true"
                class="fa-solid fa-layer-group"
              /> Categorías
            </h3>
            <ul class="blg-cat-list">
              <li
                v-for="[cat, cnt] in categorias"
                :key="cat"
              >
                <button
                  type="button"
                  :class="{ active: filterCategoria === cat }"
                  @click="filterCategoria = filterCategoria === cat ? '' : cat"
                >
                  <span>{{ cat }}</span>
                  <span class="blg-cnt">{{ cnt }}</span>
                </button>
              </li>
            </ul>
          </div>

          <div
            v-if="etiquetas.length"
            class="blg-widget"
          >
            <h3 class="blg-widget__hd">
              <i
                aria-hidden="true"
                class="fa-solid fa-tags"
              /> Etiquetas
            </h3>
            <div class="blg-tags">
              <button
                v-for="[tag, cnt] in etiquetas"
                :key="tag"
                type="button"
                :class="['blg-tag-btn', { active: filterTag === tag }]"
                @click="filterTag = filterTag === tag ? '' : tag"
              >
                #{{ tag }} <small>{{ cnt }}</small>
              </button>
            </div>
          </div>

          <div
            v-if="archivoMeses.length"
            class="blg-widget"
          >
            <h3 class="blg-widget__hd">
              <i
                aria-hidden="true"
                class="fa-solid fa-box-archive"
              /> Archivo
            </h3>
            <ul class="blg-cat-list">
              <li
                v-for="m in archivoMeses"
                :key="m.ym"
              >
                <button
                  type="button"
                  :class="{ active: filterYm === m.ym }"
                  @click="filterYm = filterYm === m.ym ? '' : m.ym"
                >
                  <span>{{ m.label }}</span>
                  <span class="blg-cnt">{{ m.count }}</span>
                </button>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.blg-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 310px;
  gap: 32px;
  align-items: start;

  @media (width <= 960px) {
    grid-template-columns: 1fr;
  }
}

.blg-toolbar {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.blg-search {
  flex: 1 1 240px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--r);

  i { color: var(--copper); }

  input {
    border: 0;
    background: transparent;
    color: var(--text);
    width: 100%;
    font-size: 0.92rem;
    outline: none;
  }
}

.blg-active-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.blg-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 99px;
  background: var(--copper-lt);
  color: var(--copper);
  font-size: 0.78rem;
  font-weight: 600;

  button {
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 1rem;
    line-height: 1;
  }
}

.blg-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.blg-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 56px 24px;
  text-align: center;
  color: var(--text3);
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--r);

  i { font-size: 2rem; color: var(--copper); }
}

.blg-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 28px;

  &__info {
    font-size: 0.85rem;
    color: var(--text2);
  }
}

.blg-sidebar {
  display: flex;
  flex-direction: column;
  gap: 18px;
  position: sticky;
  top: calc(var(--h) + 56px);
}

.blg-widget {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--r);
  padding: 18px;
  box-shadow: var(--sh);

  &__hd {
    font-family: var(--font-heading);
    font-size: 0.82rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text);
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--border);

    i { color: var(--copper); }
  }
}

.blg-top-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;

  a {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    color: var(--text);

    &:hover strong { color: var(--copper); }

    strong {
      display: block;
      font-size: 0.84rem;
      line-height: 1.35;
      color: var(--text);
    }

    small {
      font-size: 0.72rem;
      color: var(--text3);
    }
  }
}

.blg-top-num {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: var(--copper-lt);
  color: var(--copper);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.blg-cat-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;

  button {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 7px 10px;
    border: 1px solid transparent;
    border-radius: 6px;
    background: transparent;
    color: var(--text2);
    font-size: 0.84rem;
    cursor: pointer;
    text-align: left;

    &:hover,
    &.active {
      background: var(--copper-lt);
      color: var(--copper);
      border-color: var(--copper-bd);
    }
  }
}

.blg-cnt {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  padding: 1px 7px;
  border-radius: 99px;
  background: var(--bg2);
  color: var(--text3);
}

.blg-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.blg-tag-btn {
  border: 1px solid var(--border);
  background: var(--bg2);
  color: var(--text2);
  border-radius: 99px;
  padding: 4px 10px;
  font-size: 0.75rem;
  cursor: pointer;

  small { color: var(--text3); margin-left: 2px; }

  &:hover,
  &.active {
    background: var(--primario);
    border-color: var(--primario);
    color: #fff;

    small { color: rgb(255 255 255 / 80%); }
  }
}
</style>
