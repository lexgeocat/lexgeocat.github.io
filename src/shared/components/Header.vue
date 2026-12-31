<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  ref,
  onMounted,
  onUnmounted,
  watch,
  nextTick,
  type Component,
} from 'vue'
import { SITE } from '../../config/site'
import { useTheme } from '../composables/useTheme'
import { PRIMARIOS } from '../theme/tema'
import IconoTema from './IconoTema.vue'
import { useSiteStats, FLAG_CDN, FLAG_CDN_2X } from '../composables/useSiteStats'
import { useFocusTrap } from '../composables/useFocusTrap'
import { usePwa } from '../composables/usePwa'
import isotipoSm from '@/assets/img/isotipo-sm.webp'
import { useRouter } from 'vue-router'
import { useCmsStore } from '../../stores/cms'
import type { BlogPost, Normativa, Servicio } from '../../types/supabase'

const ConfiguradorTema: Component = defineAsyncComponent(
  () => import('./ConfiguradorTema.vue') as Promise<{ default: Component }>,
)

const { config, esOscuro, alternarEsquema } = useTheme()
const { hasNativePrompt, promptInstall } = usePwa()
const router = useRouter()
const cms = useCmsStore()

const menuTemaDesktop = ref(false)
const menuTemaMovil = ref(false)
const refMenuTemaDesktop = ref<HTMLElement | null>(null)
const refMenuTemaMovil = ref<HTMLElement | null>(null)
const swatchPrimario = computed(
  () => (PRIMARIOS.find((p) => p.id === config.value.primary) ?? PRIMARIOS[0]).swatch,
)

const mobileOpen = ref(false)
const scrolled = ref(false)
const searchOpen = ref(false)
const searchQuery = ref('')
const openDeskDropdown = ref<string | null>(null)
const openMobDropdown = ref<string | null>(null)
const tip = ref<{ text: string; x: number; y: number } | null>(null)
const { visible: statsVisible, totalViews, displayViews, onlineCount, locations, load } = useSiteStats()

// Datos cargados perezosamente para el buscador unificado
const searchDataLoaded = ref(false)
const searchLoading = ref(false)
const serviciosIndex = ref<Servicio[]>([])
const normativaIndex = ref<Normativa[]>([])
const blogIndex = ref<BlogPost[]>([])

async function ensureSearchIndex() {
  if (searchDataLoaded.value || searchLoading.value) return
  searchLoading.value = true
  try {
    const { fetchServiciosActivos, fetchNormativaActiva, fetchBlogPostsPublic } = await import(
      '../../lib/queries'
    )
    const [sv, nm, bl] = await Promise.all([
      fetchServiciosActivos().catch(() => [] as Servicio[]),
      fetchNormativaActiva().catch(() => [] as Normativa[]),
      fetchBlogPostsPublic({ limit: 80 }).catch(() => [] as BlogPost[]),
    ])
    serviciosIndex.value = sv
    normativaIndex.value = nm
    blogIndex.value = bl
    searchDataLoaded.value = true
  } finally {
    searchLoading.value = false
  }
}

const searchModalRef = ref<HTMLElement | null>(null)
const mobMenuRef = ref<HTMLElement | null>(null)
const searchTrap = useFocusTrap(searchModalRef)
const mobTrap = useFocusTrap(mobMenuRef)

const searchCssReady = ref(false)

watch(searchOpen, async (val) => {
  if (val) {
    if (!searchCssReady.value) {
      await import('../../assets/scss/modules/search-modal.scss')
      searchCssReady.value = true
    }
    await nextTick()
    searchTrap.activate()
    void ensureSearchIndex()
    document.getElementById('srch-modal-input')?.focus()
  } else {
    searchTrap.deactivate()
  }
})
watch(mobileOpen, (val) => (val ? mobTrap.activate() : mobTrap.deactivate()))

function showTip(text: string, e: MouseEvent) {
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  const left = Math.max(8, Math.min(r.left + r.width / 2 - 40, window.innerWidth - 88))
  let top = r.bottom + 7
  if (top + 28 > window.innerHeight) top = r.top - 28 - 7
  tip.value = { text, x: left, y: top }
}

function hideTip() {
  tip.value = null
}

function flagTip(loc: { name: string; count: number }) {
  return `${loc.name}: ${loc.count.toLocaleString('es-BO')} visitas`
}

interface NavItem {
  id: string
  label: string
  icon: string
  path: string
  external?: boolean
  children?: NavItem[]
}

const NAV_GROUP_META: Record<string, { id: string; icon: string }> = {
  Especialidades: { id: 'temas', icon: 'fa-tags' },
  Recursos: { id: 'recursos', icon: 'fa-folder-open' },
}

const nav = computed<NavItem[]>(() => {
  const result: NavItem[] = []
  const groupBuckets = new Map<string, { item: NavItem; order: number }>()

  for (const raw of cms.navItems) {
    const entry: NavItem = {
      id: raw.id,
      label: raw.label,
      icon: raw.icon || 'fa-circle',
      path: raw.path,
      external: Boolean(raw.external || /^https?:\/\//i.test(raw.path)),
    }
    if (raw.group) {
      let bucket = groupBuckets.get(raw.group)
      if (!bucket) {
        const meta = NAV_GROUP_META[raw.group] ?? {
          id: raw.group.toLowerCase().replace(/\s+/g, '-'),
          icon: 'fa-folder',
        }
        bucket = {
          item: { id: meta.id, label: raw.group, icon: meta.icon, path: '', children: [] },
          order: raw.orden,
        }
        groupBuckets.set(raw.group, bucket)
        result.push(bucket.item)
      }
      bucket.item.children!.push(entry)
    } else {
      result.push(entry)
    }
  }

  return result
})

const desktopNav = computed(() => nav.value)

function onScroll() {
  scrolled.value = window.scrollY > 24
}

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

const staticPagesIndex = computed(() =>
  router
    .getRoutes()
    .filter((r) => r.meta?.navLabel && !r.path.startsWith('/admin'))
    .map((r) => ({
      id: String(r.name || r.path),
      title: String(r.meta.navLabel),
      desc: String((r.meta as { description?: string }).description || ''),
      icon: String((r.meta as { navIcon?: string }).navIcon || 'fa-file-lines'),
      path: r.path,
    })),
)

const matchedPages = computed(() => {
  const q = normalizeText(searchQuery.value.trim())
  if (q.length < 2) return []
  return staticPagesIndex.value
    .filter((p) => normalizeText(`${p.title} ${p.desc}`).includes(q))
    .slice(0, 5)
})

const matchedServicios = computed(() => {
  const q = normalizeText(searchQuery.value.trim())
  if (q.length < 2) return []
  return serviciosIndex.value
    .filter((s) =>
      normalizeText(`${s.label} ${s.area} ${s.categoria} ${s.descripcion || ''} ${(s.tags || []).join(' ')}`).includes(q),
    )
    .slice(0, 6)
})

const matchedNormativa = computed(() => {
  const q = normalizeText(searchQuery.value.trim())
  if (q.length < 2) return []
  return normativaIndex.value
    .filter((n) =>
      normalizeText(`${n.titulo} ${n.numero_norma || ''} ${n.resumen || ''} ${(n.palabras_clave || []).join(' ')}`).includes(q),
    )
    .slice(0, 6)
})

const matchedBlog = computed(() => {
  const q = normalizeText(searchQuery.value.trim())
  if (q.length < 2) return []
  return blogIndex.value
    .filter((b) =>
      normalizeText(`${b.titulo} ${b.resumen || ''} ${b.categoria} ${(b.etiquetas || []).join(' ')}`).includes(q),
    )
    .slice(0, 6)
})

function goToSearchResult(to: string | { path: string; query?: Record<string, string> }) {
  searchOpen.value = false
  searchQuery.value = ''
  router.push(to)
}

function doSearch() {
  const q = searchQuery.value.trim()
  if (!q) return
  if (
    matchedPages.value.length === 1 &&
    !matchedServicios.value.length &&
    !matchedNormativa.value.length &&
    !matchedBlog.value.length
  ) {
    goToSearchResult(matchedPages.value[0]!.path)
    return
  }
  goToSearchResult({ path: '/blog', query: { q } })
}

function doMobSearch() {
  const q = (document.getElementById('mob-srch-input') as HTMLInputElement)?.value?.trim()
  if (!q) return
  mobileOpen.value = false
  searchQuery.value = q
  searchOpen.value = true
}

function toggleDeskDropdown(id: string) {
  openDeskDropdown.value = openDeskDropdown.value === id ? null : id
}

function toggleMobDropdown(id: string) {
  openMobDropdown.value = openMobDropdown.value === id ? null : id
}

function onKeyDown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 't') {
    e.preventDefault()
    alternarEsquema()
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    searchOpen.value = true
    return
  }
  if (e.key !== 'Escape') return
  searchOpen.value = false
  mobileOpen.value = false
  menuTemaDesktop.value = false
  menuTemaMovil.value = false
  openDeskDropdown.value = null
}

function onClickFueraTema(e: MouseEvent) {
  const target = e.target as Node | null
  if (!target) return
  if (menuTemaDesktop.value && !refMenuTemaDesktop.value?.contains(target)) {
    menuTemaDesktop.value = false
  }
  if (menuTemaMovil.value && !refMenuTemaMovil.value?.contains(target)) {
    menuTemaMovil.value = false
  }
  if (openDeskDropdown.value && !(target as Element).closest?.('.nav-dropdown')) {
    openDeskDropdown.value = null
  }
}

let statsBootTimer = 0

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('keydown', onKeyDown)
  document.addEventListener('mousedown', onClickFueraTema)
  // Diferir consulta de visitas para no competir con el LCP inicial
  statsBootTimer = window.setTimeout(() => {
    statsBootTimer = 0
    void load()
  }, 1800)
})
onUnmounted(() => {
  if (statsBootTimer) window.clearTimeout(statsBootTimer)
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('keydown', onKeyDown)
  document.removeEventListener('mousedown', onClickFueraTema)
})
</script>

<template>
  <!-- Floating Glassmorphic Pill Header -->
  <header
    id="hdr"
    :class="{ scrolled }"
  >
    <div class="hi">
      <div class="logo-wrap">
        <router-link
          to="/"
          class="logo-link"
          aria-label="Inicio LexGeoCat"
        >
          <div class="logo-icon">
            <img
              id="hdr-logo"
              :src="isotipoSm"
              alt="Isotipo LexGeoCat"
              width="38"
              height="38"
              decoding="async"
            >
          </div>
          <div class="logo-text">
            <div class="logo-title">
              Lex<span class="geo">Geo</span><span class="cat">Cat</span>
            </div>
            <span class="brand-status">
              <span
                class="status-dot"
                aria-hidden="true"
              />
              Disponible · Bolivia
            </span>
          </div>
        </router-link>
      </div>

      <!-- Inline Pill Navigation -->
      <nav
        class="hdr-nav"
        aria-label="Navegación principal"
      >
        <template
          v-for="item in desktopNav"
          :key="item.id"
        >
          <div
            v-if="item.children"
            class="nav-dropdown"
            :class="{ 'is-open': openDeskDropdown === item.id }"
          >
            <button
              type="button"
              class="nav-link nav-dropbtn"
              aria-haspopup="true"
              :aria-expanded="openDeskDropdown === item.id"
              @click="toggleDeskDropdown(item.id)"
            >
              {{ item.label }}
              <i
                aria-hidden="true"
                class="fa-solid fa-chevron-down nav-chevron"
              />
            </button>
            <div class="nav-dropdown-content">
              <router-link
                v-for="child in item.children"
                :key="child.id"
                :to="child.path"
                @click="openDeskDropdown = null"
              >
                <i
                  aria-hidden="true"
                  :class="'fa-solid ' + child.icon"
                />{{ child.label }}
              </router-link>
            </div>
          </div>
          <a
            v-else-if="item.external"
            :href="item.path"
            target="_blank"
            rel="noopener"
            class="nav-link"
          >
            {{ item.label }}
          </a>
          <router-link
            v-else
            :to="item.path"
            class="nav-link"
            active-class="active"
          >
            {{ item.label }}
          </router-link>
        </template>
      </nav>

      <!-- Right Actions -->
      <div class="hr">
        <!-- Compact Live Stats Pill -->
        <div
          v-if="statsVisible"
          id="lg-stats-widget"
          class="lg-stats-bar hdr-stats-pill"
        >
          <span class="lg-stat-item lg-views">
            <i
              aria-hidden="true"
              class="fa-solid fa-eye"
            />
            <span class="lg-val">{{ totalViews ? displayViews.toLocaleString('es-BO') : '—' }}</span>
          </span>
          <span
            v-if="onlineCount > 0"
            class="lg-stat-item lg-live"
            @mouseenter="showTip(`${onlineCount} en línea ahora`, $event)"
            @mouseleave="hideTip"
          >
            <span
              class="lg-live-dot"
              aria-hidden="true"
            />
            <span>{{ onlineCount }}</span>
          </span>
          <span
            v-if="locations.length"
            class="lg-stat-item lg-locs"
          >
            <span
              v-for="loc in locations.slice(0, 3)"
              :key="loc.code"
              class="lg-flag-item"
              @mouseenter="showTip(flagTip(loc), $event)"
              @mouseleave="hideTip"
              @click.stop="tip ? hideTip() : showTip(flagTip(loc), $event)"
            >
              <img
                class="lg-flag-img"
                :src="`${FLAG_CDN}${loc.code}.png`"
                :srcset="`${FLAG_CDN_2X}${loc.code}.png 2x`"
                :alt="loc.name"
                width="14"
                height="10"
                loading="lazy"
              >
            </span>
          </span>
        </div>

        <button
          aria-label="Buscar en LexGeoCat (Ctrl+K)"
          title="Buscar en el sitio y blog (Ctrl+K)"
          class="icon-btn srch-open-btn"
          type="button"
          @click="searchOpen = true"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-magnifying-glass"
          />
        </button>

        <div
          ref="refMenuTemaDesktop"
          class="nav-tema-grupo"
        >
          <button
            type="button"
            class="icon-btn"
            title="Cambiar entre modo claro y oscuro (Ctrl+Shift+T)"
            :aria-label="esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
            @click="alternarEsquema"
          >
            <IconoTema
              tipo="tema"
              :oscuro="esOscuro"
              :tam="15"
            />
          </button>
          <button
            type="button"
            :class="['icon-btn', { activo: menuTemaDesktop }]"
            aria-label="Personalizar tema (Primary, Surface, Preset, Layout)"
            aria-haspopup="dialog"
            :aria-expanded="menuTemaDesktop"
            title="Personalizar tema y paleta de colores"
            @click="menuTemaDesktop = !menuTemaDesktop"
          >
            <IconoTema
              tipo="paleta"
              :tam="15"
              :color="swatchPrimario"
            />
          </button>

          <div
            v-if="menuTemaDesktop"
            class="nav-tema-popover"
          >
            <ConfiguradorTema
              variante="popover"
              @cerrar="menuTemaDesktop = false"
            />
          </div>
        </div>

        <button
          aria-label="Menú"
          class="hdr-ham"
          :class="{ active: mobileOpen }"
          type="button"
          :aria-expanded="mobileOpen"
          aria-controls="mob-menu"
          @click="mobileOpen = !mobileOpen"
        >
          <span />
          <span />
        </button>
      </div>
    </div>
  </header>

  <!-- Mobile / Drawer backdrop -->
  <div
    class="mob-backdrop"
    :class="{ open: mobileOpen }"
    aria-hidden="true"
    @click="mobileOpen = false"
  />

  <!-- Floating Rounded Right Drawer -->
  <div
    id="mob-menu"
    ref="mobMenuRef"
    class="mob-menu"
    :class="{ open: mobileOpen }"
    role="dialog"
    aria-modal="true"
    aria-label="Menú de navegación"
  >
    <div class="mob-menu-hd">
      <div class="mob-brand">
        <div
          class="mob-brand-icon"
          style="padding: 4px"
        >
          <img
            :src="isotipoSm"
            alt="Isotipo LexGeoCat"
            width="32"
            height="32"
            loading="lazy"
            decoding="async"
            style="width: 100%; height: 100%; object-fit: contain"
          >
        </div>
        <span class="mob-brand-title">{{ SITE.name.slice(0, 3) }}<span class="geo">Geo</span><span class="cat">Cat</span></span>
      </div>
      <div class="mob-actions">
        <div
          ref="refMenuTemaMovil"
          class="nav-tema-grupo"
        >
          <button
            type="button"
            class="nav-btn-tema"
            :aria-label="esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
            @click="alternarEsquema"
          >
            <IconoTema
              tipo="tema"
              :oscuro="esOscuro"
              :tam="15"
            />
            <span>{{ esOscuro ? 'Claro' : 'Oscuro' }}</span>
          </button>
          <button
            type="button"
            :class="['nav-btn-paleta', { activo: menuTemaMovil }]"
            aria-label="Personalizar tema"
            aria-haspopup="dialog"
            :aria-expanded="menuTemaMovil"
            @click="menuTemaMovil = !menuTemaMovil"
          >
            <IconoTema
              tipo="paleta"
              :tam="15"
              :color="swatchPrimario"
            />
          </button>

          <div
            v-if="menuTemaMovil"
            class="nav-tema-popover"
          >
            <ConfiguradorTema
              variante="popover"
              @cerrar="menuTemaMovil = false"
            />
          </div>
        </div>
        <button
          class="mob-close"
          type="button"
          aria-label="Cerrar menú"
          @click="mobileOpen = false"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-xmark"
          />
        </button>
      </div>
    </div>

    <div class="mob-search-wrap">
      <i
        aria-hidden="true"
        class="fa-solid fa-magnifying-glass"
      />
      <input
        id="mob-srch-input"
        type="text"
        autocomplete="off"
        placeholder="Buscar en el sitio y blog..."
        @keydown.enter="doMobSearch"
      >
      <button
        class="mob-search-btn"
        type="button"
        @click="doMobSearch"
      >
        Buscar
      </button>
    </div>

    <!-- Mobile Site Stats -->
    <div
      v-if="statsVisible"
      id="lg-stats-widget-mob"
      class="lg-stats-bar mob-lg-stats"
    >
      <span class="lg-stat-item lg-views">
        <i
          aria-hidden="true"
          class="fa-solid fa-eye"
        />
        <span class="lg-val">{{ totalViews ? displayViews.toLocaleString('es-BO') : '—' }}</span>
        <span class="lg-lbl">{{ totalViews === 1 ? 'visita' : 'visitas' }}</span>
      </span>
      <span
        v-if="onlineCount > 0"
        class="lg-stat-item lg-live"
      >
        <span
          class="lg-live-dot"
          aria-hidden="true"
        />
        <span>{{ onlineCount }} en línea</span>
      </span>
      <span
        v-if="locations.length"
        class="lg-sep"
      >|</span>
      <span
        v-if="locations.length"
        class="lg-stat-item lg-locs"
      >
        <span
          v-for="loc in locations"
          :key="loc.code"
          class="lg-flag-item"
          @mouseenter="showTip(flagTip(loc), $event)"
          @mouseleave="hideTip"
        >
          <img
            class="lg-flag-img"
            :src="`${FLAG_CDN}${loc.code}.png`"
            :srcset="`${FLAG_CDN_2X}${loc.code}.png 2x`"
            :alt="loc.name"
            width="16"
            height="12"
            loading="lazy"
          >
        </span>
      </span>
    </div>

    <ul class="mob-nav">
      <template
        v-for="item in nav"
        :key="item.id"
      >
        <li
          v-if="item.children"
          class="mob-dropdown"
          :class="{ active: openMobDropdown === item.id }"
        >
          <button
            class="mob-dropbtn"
            type="button"
            :aria-expanded="openMobDropdown === item.id"
            :aria-controls="'mob-submenu-' + item.id"
            @click="toggleMobDropdown(item.id)"
          >
            <span><i
              aria-hidden="true"
              :class="'fa-solid ' + item.icon"
            />{{ item.label }}</span>
            <i
              aria-hidden="true"
              class="fa-solid fa-chevron-down arrow"
            />
          </button>
          <ul
            :id="'mob-submenu-' + item.id"
            class="mob-submenu"
          >
            <li
              v-for="child in item.children"
              :key="child.id"
            >
              <router-link
                :to="child.path"
                @click="mobileOpen = false"
              >
                <i
                  aria-hidden="true"
                  :class="'fa-solid ' + child.icon"
                />{{ child.label }}
              </router-link>
            </li>
          </ul>
        </li>
        <li v-else-if="item.external">
          <a
            :href="item.path"
            target="_blank"
            rel="noopener"
            @click="mobileOpen = false"
          >
            <i
              aria-hidden="true"
              :class="'fa-solid ' + item.icon"
            />{{ item.label }}
          </a>
        </li>
        <li v-else>
          <router-link
            :to="item.path"
            @click="mobileOpen = false"
          >
            <i
              aria-hidden="true"
              :class="'fa-solid ' + item.icon"
            />{{ item.label }}
          </router-link>
        </li>
      </template>
    </ul>

    <div
      v-if="hasNativePrompt"
      style="margin-top: 14px"
    >
      <button
        type="button"
        class="btn btn-gold"
        style="width: 100%; justify-content: center"
        @click="promptInstall(); mobileOpen = false"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-download"
        /> Instalar App (PWA)
      </button>
    </div>

    <div
      style="display: flex; gap: 8px; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--border)"
    >
      <a
        v-if="cms.config.social.facebook"
        aria-label="Facebook"
        class="icon-btn"
        :href="cms.config.social.facebook"
        rel="noopener"
        target="_blank"
      ><i
        aria-hidden="true"
        class="fa-brands fa-facebook-f"
      /></a>
      <a
        v-if="cms.config.social.youtube"
        aria-label="YouTube"
        class="icon-btn"
        :href="cms.config.social.youtube"
        rel="noopener"
        target="_blank"
      ><i
        aria-hidden="true"
        class="fa-brands fa-youtube"
      /></a>
      <a
        v-if="cms.config.social.linkedin"
        aria-label="LinkedIn"
        class="icon-btn"
        :href="cms.config.social.linkedin"
        rel="noopener"
        target="_blank"
      ><i
        aria-hidden="true"
        class="fa-brands fa-linkedin-in"
      /></a>
      <a
        v-if="cms.config.social.whatsapp"
        aria-label="WhatsApp"
        class="icon-btn"
        :href="cms.config.social.whatsapp"
        rel="noopener"
        target="_blank"
      ><i
        aria-hidden="true"
        class="fa-brands fa-whatsapp"
      /></a>
    </div>
  </div>

  <!-- Tooltip -->
  <Teleport to="body">
    <div
      v-if="tip"
      class="lg-tooltip"
      :style="{ left: tip.x + 'px', top: tip.y + 'px' }"
    >
      {{ tip.text }}
    </div>
  </Teleport>

  <!-- Search overlay -->
  <div
    v-if="searchOpen && searchCssReady"
    id="srch-overlay"
    aria-modal="true"
    class="open"
    role="dialog"
    @click.self="searchOpen = false"
  >
    <div
      ref="searchModalRef"
      class="srch-modal"
    >
      <div class="srch-modal-header">
        <i
          aria-hidden="true"
          class="fa-solid fa-magnifying-glass"
        />
        <input
          id="srch-modal-input"
          v-model="searchQuery"
          autocomplete="off"
          placeholder="Buscar servicios, normativa, especialidades o blog..."
          type="text"
          @keydown.enter="doSearch"
          @keydown.escape="searchOpen = false"
        >
        <button
          aria-label="Cerrar búsqueda"
          class="srch-modal-close"
          type="button"
          @click="searchOpen = false"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-xmark"
          />
        </button>
      </div>
      <div class="srch-modal-body">
        <div
          v-if="searchQuery.trim().length < 2"
          class="srch-status"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-magnifying-glass"
          />
          <span>Escribe al menos 2 caracteres para buscar en Servicios, Normativa, Especialidades y Blog.</span>
        </div>
        <template v-else>
          <div
            v-if="searchLoading && !searchDataLoaded"
            class="srch-status"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-spinner fa-spin"
            />
            <span>Cargando índice de búsqueda…</span>
          </div>

          <div
            v-if="matchedPages.length"
            class="srch-group"
          >
            <div class="srch-group__title">
              <i
                aria-hidden="true"
                class="fa-solid fa-compass"
              />
              Secciones y especialidades
            </div>
            <button
              v-for="p in matchedPages"
              :key="p.id"
              type="button"
              class="srch-item"
              @click="goToSearchResult(p.path)"
            >
              <span class="srch-item__icon"><i
                aria-hidden="true"
                :class="'fa-solid ' + p.icon"
              /></span>
              <span class="srch-item__txt">
                <b>{{ p.title }}</b>
                <small v-if="p.desc">{{ p.desc }}</small>
              </span>
              <i
                aria-hidden="true"
                class="fa-solid fa-arrow-right srch-item__go"
              />
            </button>
          </div>

          <div
            v-if="matchedServicios.length"
            class="srch-group"
          >
            <div class="srch-group__title">
              <i
                aria-hidden="true"
                class="fa-solid fa-briefcase"
              />
              Servicios y cotización
            </div>
            <button
              v-for="s in matchedServicios"
              :key="s.id"
              type="button"
              class="srch-item"
              @click="goToSearchResult({ path: '/pages/servicios.html', query: { cotizar: s.id } })"
            >
              <span class="srch-item__icon"><i
                aria-hidden="true"
                class="fa-solid fa-calculator"
              /></span>
              <span class="srch-item__txt">
                <b>{{ s.label }}</b>
                <small>{{ s.categoria || s.area }} · Bs {{ Number(s.precio_min || 0).toLocaleString('es-BO') }}+</small>
              </span>
              <i
                aria-hidden="true"
                class="fa-solid fa-arrow-right srch-item__go"
              />
            </button>
          </div>

          <div
            v-if="matchedNormativa.length"
            class="srch-group"
          >
            <div class="srch-group__title">
              <i
                aria-hidden="true"
                class="fa-solid fa-gavel"
              />
              Biblioteca jurídica (Normativa)
            </div>
            <button
              v-for="n in matchedNormativa"
              :key="n.id"
              type="button"
              class="srch-item"
              @click="goToSearchResult({ path: '/pages/normativa.html', query: { q: n.numero_norma || n.titulo } })"
            >
              <span class="srch-item__icon"><i
                aria-hidden="true"
                class="fa-solid fa-file-pdf"
              /></span>
              <span class="srch-item__txt">
                <b>{{ n.titulo }}</b>
                <small>{{ n.numero_norma ? n.numero_norma + ' · ' : '' }}{{ n.estado }}</small>
              </span>
              <i
                aria-hidden="true"
                class="fa-solid fa-arrow-right srch-item__go"
              />
            </button>
          </div>

          <div
            v-if="matchedBlog.length"
            class="srch-group"
          >
            <div class="srch-group__title">
              <i
                aria-hidden="true"
                class="fa-solid fa-newspaper"
              />
              Artículos del Blog
            </div>
            <button
              v-for="b in matchedBlog"
              :key="b.id"
              type="button"
              class="srch-item"
              @click="goToSearchResult(`/blog/${b.slug}`)"
            >
              <span class="srch-item__icon"><i
                aria-hidden="true"
                class="fa-solid fa-file-lines"
              /></span>
              <span class="srch-item__txt">
                <b>{{ b.titulo }}</b>
                <small>{{ b.categoria }} · {{ b.tiempo_lectura_min || 3 }} min de lectura</small>
              </span>
              <i
                aria-hidden="true"
                class="fa-solid fa-arrow-right srch-item__go"
              />
            </button>
          </div>

          <router-link
            class="srch-blog-cta"
            :to="{ path: '/blog', query: { q: searchQuery.trim() } }"
            @click="searchOpen = false"
          >
            <span><i
              aria-hidden="true"
              class="fa-solid fa-newspaper"
            /> Buscar “{{ searchQuery.trim() }}” en el Blog Técnico</span>
            <i
              aria-hidden="true"
              class="fa-solid fa-arrow-right"
            />
          </router-link>
        </template>
      </div>
    </div>
  </div>
</template>
