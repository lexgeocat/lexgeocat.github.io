<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, type Component } from 'vue'
import { useReveal } from '../shared/composables/useReveal'
import type { HeroMapLayer } from '@/shared/components/bolivia-map'
import { useCmsStore } from '../stores/cms'
import { useBlogFeed } from '../features/blog/useBlogFeed'
import BlogCard from '../features/blog/BlogCard.vue'
import IurisCoreLogo from '../shared/components/IurisCoreLogo.vue'
import founderPortrait from '@/assets/img/founder-cristian.webp'
import '../assets/scss/modules/iuriscore-home.scss'

const HeroBoliviaCanvas: Component = defineAsyncComponent(
  () => import('@/shared/components/HeroBoliviaCanvas.vue') as Promise<{ default: Component }>,
)

const cms = useCmsStore()
const activeMapLayer = ref<HeroMapLayer>(null)
const heroVisualRef = ref<HTMLElement | null>(null)
const boliviaReady = ref(false)
const founderPhotoSrc = computed(() => {
  const custom = cms.fundador?.foto_url?.trim()
  return custom ? custom : founderPortrait
})

const ESP_CARD_CLASS: Record<string, string> = {
  derecho: 'esp-derecho',
  catastro: 'esp-catastro',
  ordenamiento: 'esp-ordenamiento',
  geografia: 'esp-geografia',
  topogeodesia: 'esp-topografia',
  geomatica: 'esp-geomatica',
  'desarrollo-software': 'esp-software',
}

const especialidadesHome = computed(() =>
  cms.especialidades.filter((e) => e.slug !== 'recursos' && e.activo),
)

function setMapLayer(layer: HeroMapLayer) {
  activeMapLayer.value = layer
}

const {
  entries: blogEntries,
  totalResults: blogTotal,
  loading: blogLoading,
  error: blogError,
  load: loadBlog,
} = useBlogFeed({ limit: 3 })
const {
  entries: recursosEntries,
  totalResults: recursosTotal,
  loading: recursosLoading,
  error: recursosError,
  load: loadRecursos,
} = useBlogFeed({
  categoria: 'Recursos',
  limit: 6,
  categoryCls: 'def',
  categoryLabel: 'Recurso',
})
const reveal = useReveal()

let feedsIO: IntersectionObserver | null = null
let boliviaIO: IntersectionObserver | null = null
let feedsFallbackTimer = 0
let boliviaTimer = 0
let feedsLoaded = false

function triggerFeedsLoad() {
  if (feedsLoaded) return
  feedsLoaded = true
  if (feedsFallbackTimer) {
    window.clearTimeout(feedsFallbackTimer)
    feedsFallbackTimer = 0
  }
  feedsIO?.disconnect()
  feedsIO = null
  void loadBlog()
  void loadRecursos()
}

function enableBoliviaCanvas() {
  if (boliviaReady.value) return
  boliviaReady.value = true
  boliviaIO?.disconnect()
  boliviaIO = null
  if (boliviaTimer) {
    window.clearTimeout(boliviaTimer)
    boliviaTimer = 0
  }
}

onMounted(() => {
  requestAnimationFrame(() => {
    reveal.observe()
  })

  // En escritorio montamos el mapa 3D justo tras el primer paint; en móvil solo al entrar al viewport
  if (window.innerWidth >= 1120) {
    const winWithIdle = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number
    }
    if (typeof winWithIdle.requestIdleCallback === 'function') {
      winWithIdle.requestIdleCallback(enableBoliviaCanvas, { timeout: 350 })
    } else {
      boliviaTimer = window.setTimeout(enableBoliviaCanvas, 120)
    }
  } else if ('IntersectionObserver' in window && heroVisualRef.value) {
    boliviaIO = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          enableBoliviaCanvas()
        }
      },
      { threshold: 0.08 },
    )
    boliviaIO.observe(heroVisualRef.value)
  } else {
    boliviaTimer = window.setTimeout(enableBoliviaCanvas, 1800)
  }

  // Cargar Blog y Recursos solo cuando se acerquen al viewport (below-the-fold) o tras 4.5s
  const blogEl = document.getElementById('blog-section')
  const recEl = document.getElementById('recursos-servicios')
  if ('IntersectionObserver' in window && (blogEl || recEl)) {
    feedsIO = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          triggerFeedsLoad()
        }
      },
      { rootMargin: '240px 0px' },
    )
    if (blogEl) feedsIO.observe(blogEl)
    if (recEl) feedsIO.observe(recEl)
    feedsFallbackTimer = window.setTimeout(triggerFeedsLoad, 4500)
  } else {
    feedsFallbackTimer = window.setTimeout(triggerFeedsLoad, 2500)
  }
})

onUnmounted(() => {
  if (feedsFallbackTimer) window.clearTimeout(feedsFallbackTimer)
  if (boliviaTimer) window.clearTimeout(boliviaTimer)
  feedsIO?.disconnect()
  boliviaIO?.disconnect()
  reveal.disconnect()
})
</script>

<template>
  <section class="hero">
    <div class="hero-bg">
      <div
        class="hero-bg-fade"
        aria-hidden="true"
      />
      <div class="hero-bg-glow1" />
      <div class="hero-bg-glow2" />
    </div>

    <div class="c">
      <div class="hero-grid">
        <div class="hero-content">
          <div class="hero-eyebrow">
            <span
              class="pulse-dot"
              aria-hidden="true"
            />
            <span>{{ cms.config.location.toUpperCase() }}</span>
            <span class="eyebrow-sep">|</span>
            <span class="eyebrow-hl">{{ cms.homeSections.hero_eyebrow || 'INGENIERÍA TERRITORIAL & DERECHO' }}</span>
          </div>

          <h1 class="hero-title">
            {{ cms.homeSections.hero_title || 'Derecho, Catastro y Geomática' }}
            <span
              v-if="cms.homeSections.hero_subtitle"
              class="accent-teal"
            >{{ cms.homeSections.hero_subtitle }}</span>
          </h1>

          <p class="hero-desc">
            {{ cms.homeSections.hero_desc }}
          </p>

          <div class="hero-btns">
            <router-link
              class="btn btn-gold"
              to="/pages/servicios.html"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-briefcase"
              /> Catálogo y Cotizador
            </router-link>
            <router-link
              class="btn btn-teal"
              to="/pages/normativa.html"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-scale-balanced"
              /> Biblioteca Normativa
            </router-link>
            <router-link
              class="btn btn-ghost"
              to="/blog"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-newspaper"
              /> Explorar Blog
            </router-link>
          </div>

          <div class="hero-stats">
            <div class="hstat">
              <div
                id="stat-especialidades"
                class="hstat-n"
                :data-count="especialidadesHome.length || 7"
              >
                {{ cms.homeSections.stat_especialidades || especialidadesHome.length || 7 }}
              </div>
              <div class="hstat-l">
                Especialidades
              </div>
            </div>
            <div class="hstat">
              <div
                id="stat-servicios"
                class="hstat-n"
                data-count="40"
              >
                {{ cms.homeSections.stat_servicios || '40+' }}
              </div>
              <div class="hstat-l">
                Servicios
              </div>
            </div>
            <div class="hstat">
              <div
                id="stat-articulos"
                class="hstat-n"
              >
                {{ blogTotal > 0 ? `${blogTotal}+` : '—' }}
              </div>
              <div class="hstat-l">
                Artículos
              </div>
            </div>
            <div class="hstat">
              <div
                id="stat-recursos"
                class="hstat-n"
              >
                {{ recursosTotal > 0 ? `${recursosTotal}+` : '—' }}
              </div>
              <div class="hstat-l">
                Recursos
              </div>
            </div>
          </div>
        </div>

        <div
          ref="heroVisualRef"
          class="hero-visual"
        >
          <div class="floating-dashboard floating-dashboard--canvas">
            <HeroBoliviaCanvas
              v-if="boliviaReady"
              :active-layer="activeMapLayer"
            />
            <div
              v-else
              class="bol-stage-placeholder"
              aria-hidden="true"
            />

            <router-link
              to="/pages/derecho.html"
              class="fd-card fdc-1"
              :class="{ 'is-active': activeMapLayer === 'derecho' }"
              @mouseenter="setMapLayer('derecho')"
              @mouseleave="setMapLayer(null)"
              @focus="setMapLayer('derecho')"
              @blur="setMapLayer(null)"
            >
              <div class="fd-icon">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-scale-balanced"
                />
              </div>
              <div>
                <span class="fd-title">Derecho</span>
                <p>Civil, Agrario y Registral</p>
              </div>
            </router-link>

            <router-link
              to="/pages/catastro.html"
              class="fd-card fdc-2"
              :class="{ 'is-active': activeMapLayer === 'catastro' }"
              @mouseenter="setMapLayer('catastro')"
              @mouseleave="setMapLayer(null)"
              @focus="setMapLayer('catastro')"
              @blur="setMapLayer(null)"
            >
              <div class="fd-icon">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-map-location-dot"
                />
              </div>
              <div>
                <span class="fd-title">Catastro</span>
                <p>Valuación y registro predial</p>
              </div>
            </router-link>

            <router-link
              to="/pages/ordenamiento.html"
              class="fd-card fdc-3"
              :class="{ 'is-active': activeMapLayer === 'ordenamiento' }"
              @mouseenter="setMapLayer('ordenamiento')"
              @mouseleave="setMapLayer(null)"
              @focus="setMapLayer('ordenamiento')"
              @blur="setMapLayer(null)"
            >
              <div class="fd-icon">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-compass-drafting"
                />
              </div>
              <div>
                <span class="fd-title">Ordenamiento Territorial</span>
                <p>Zonificación y uso de suelo</p>
              </div>
            </router-link>

            <router-link
              to="/pages/geografia.html"
              class="fd-card fdc-4"
              :class="{ 'is-active': activeMapLayer === 'geografia' }"
              @mouseenter="setMapLayer('geografia')"
              @mouseleave="setMapLayer(null)"
              @focus="setMapLayer('geografia')"
              @blur="setMapLayer(null)"
            >
              <div class="fd-icon">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-earth-americas"
                />
              </div>
              <div>
                <span class="fd-title">Geografía</span>
                <p>Análisis territorial y riesgos</p>
              </div>
            </router-link>

            <router-link
              to="/pages/topogeodesia.html"
              class="fd-card fdc-5"
              :class="{ 'is-active': activeMapLayer === 'topogeodesia' }"
              @mouseenter="setMapLayer('topogeodesia')"
              @mouseleave="setMapLayer(null)"
              @focus="setMapLayer('topogeodesia')"
              @blur="setMapLayer(null)"
            >
              <div class="fd-icon">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-mountain"
                />
              </div>
              <div>
                <span class="fd-title">Topografía y Geodesia</span>
                <p>GNSS y redes SIRGAS-BOL</p>
              </div>
            </router-link>

            <router-link
              to="/pages/geomatica.html"
              class="fd-card fdc-6"
              :class="{ 'is-active': activeMapLayer === 'geomatica' }"
              @mouseenter="setMapLayer('geomatica')"
              @mouseleave="setMapLayer(null)"
              @focus="setMapLayer('geomatica')"
              @blur="setMapLayer(null)"
            >
              <div class="fd-icon">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-layer-group"
                />
              </div>
              <div>
                <span class="fd-title">Geomática</span>
                <p>PostGIS, QGIS y Teledetección</p>
              </div>
            </router-link>

            <router-link
              to="/pages/desarrollo-software.html"
              class="fd-card fdc-7"
              :class="{ 'is-active': activeMapLayer === 'software' }"
              @mouseenter="setMapLayer('software')"
              @mouseleave="setMapLayer(null)"
              @focus="setMapLayer('software')"
              @blur="setMapLayer(null)"
            >
              <div class="fd-icon">
                <i
                  aria-hidden="true"
                  class="fa-solid fa-code"
                />
              </div>
              <div>
                <span class="fd-title">Software &amp; Web GIS</span>
                <p>Geoportales y apps a medida</p>
              </div>
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section
    id="categorias-servicios"
    class="sec-stripe"
  >
    <div class="c">
      <div class="sh center">
        <span class="sl">Especialidades</span>
        <h2 class="st">
          Áreas de Especialización
        </h2>
        <p class="sd">
          Siete disciplinas en la intersección del derecho, la ingeniería territorial, la geomática
          y el desarrollo de software aplicadas al contexto boliviano.
        </p>
      </div>
      <div
        id="especialidades-grid"
        class="g g-auto"
      >
        <router-link
          v-for="esp in especialidadesHome"
          :key="esp.slug"
          class="cat-card reveal"
          :class="ESP_CARD_CLASS[esp.slug] || ''"
          :to="esp.route_path"
        >
          <i
            aria-hidden="true"
            :class="`fa-solid ${esp.icon} ci`"
          />
          <h3 class="ct">
            {{ esp.titulo }}
          </h3>
          <p class="cd">
            {{ esp.descripcion }}
          </p>
          <span class="cat-tag"><i
            aria-hidden="true"
            class="fa-solid fa-arrow-right"
          /> Explorar área</span>
        </router-link>
      </div>
    </div>
  </section>

  <section
    v-if="cms.homeSections.show_blog !== false"
    id="blog-section"
    class="sec"
  >
    <div class="c">
      <div class="sh center">
        <span class="sl">BLOG TÉCNICO</span>
        <h2 class="st">
          Últimos Artículos
        </h2>
        <p class="sd">
          Análisis, guías y recursos desde la práctica profesional en derecho territorial, catastro,
          geomática y desarrollo de software en Bolivia.
        </p>
      </div>
      <div
        v-if="blogLoading"
        style="text-align: center; padding: 36px; color: var(--text3); font-size: 0.9rem"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-spinner fa-spin"
          style="margin-right: 8px"
        />
        Cargando artículos recientes…
      </div>
      <div
        v-else-if="blogError || !blogEntries.length"
        style="text-align: center; padding: 36px; color: var(--text3); font-size: 0.9rem"
      >
        {{ blogError ? 'No se pudieron cargar los artículos en este momento.' : 'Próximamente nuevos artículos técnicos.' }}
        <router-link
          to="/blog"
          style="color: var(--copper); font-weight: 600"
        >
          Ir al Blog
        </router-link>
      </div>
      <div
        v-else
        class="blog-grid"
      >
        <BlogCard
          v-for="e in blogEntries"
          :key="e.id"
          :entry="e"
        />
      </div>
      <div style="text-align: center; margin-top: 44px">
        <router-link
          class="btn btn-gold"
          to="/blog"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-newspaper"
          /> Ver todos en el Blog
        </router-link>
      </div>
    </div>
  </section>

  <section
    v-if="cms.homeSections.show_iuriscore !== false"
    id="iuriscore-destacado"
    class="sec"
  >
    <div class="c">
      <div class="ic-home-showcase reveal">
        <div class="ic-home-texto">
          <span class="sl">SOFTWARE JURÍDICO · PRODUCTO OFICIAL</span>
          <div class="ic-home-head">
            <IurisCoreLogo
              class="ic-home-logo"
              label="IurisCore Legal Hub"
            />
            <div>
              <h2 class="st">
                IurisCore · Legal Hub
              </h2>
              <p class="ic-home-sub">
                Windows 10/11 · Windows 7 Offline · Android · App Web (Mac / iOS / PC)
              </p>
            </div>
          </div>
          <p class="ic-home-desc">
            Administra expedientes en 5 etapas, redacta con motor de campos e IA jurídica en formato
            Carta, Oficio y A4, calcula plazos procesales y asistencia familiar, explora códigos en
            organigramas y jurisprudencia TSJ/TCP <strong>sin depender de servidores terceros</strong>.
            Sincroniza cifrado entre Windows, Android y nuestra nueva App Web mediante Google Drive.
          </p>
          <div class="ic-home-bullets">
            <span><i
              aria-hidden="true"
              class="fa-solid fa-shield-halved"
            /> Privacidad 100 % Local-First + ChaCha20</span>
            <span><i
              aria-hidden="true"
              class="fa-solid fa-globe"
            /> Nueva App Web (Mac, iPhone, iPad y PC)</span>
            <span><i
              aria-hidden="true"
              class="fa-solid fa-diagram-project"
            /> Organigramas, Flujogramas y Plazos</span>
            <span><i
              aria-hidden="true"
              class="fa-solid fa-mobile-screen-button"
            /> Licencia unificada PC + Android + Web</span>
          </div>
          <div class="ic-home-ctas">
            <a
              class="btn btn-gold"
              :href="cms.config.iuriscore.webApp"
              target="_blank"
              rel="noopener"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-globe"
              /> Abrir App Web ↗
            </a>
            <router-link
              class="btn btn-teal"
              to="/pages/iuriscore.html"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-scale-balanced"
              /> Ficha técnica y descargas
            </router-link>
            <a
              class="btn btn-ghost"
              :href="cms.config.iuriscore.home"
              target="_blank"
              rel="noopener"
            >
              Portal IurisCore ↗
            </a>
          </div>
        </div>
        <div class="ic-home-visual">
          <div class="ic-preview-card">
            <div class="ic-preview-top">
              <span class="ic-dot" />
              <span class="ic-dot" />
              <span class="ic-dot" />
              <span class="ic-preview-tit">Ecosistema IurisCore · PC, Móvil &amp; Web</span>
            </div>
            <ul class="ic-preview-lista">
              <li>
                <i
                  aria-hidden="true"
                  class="fa-solid fa-globe"
                />
                <div>
                  <strong>App Web / PWA (Sin instalar)</strong>
                  <span>SQLite WASM + OPFS privado en Windows, macOS, iPhone e iPad</span>
                </div>
              </li>
              <li>
                <i
                  aria-hidden="true"
                  class="fa-solid fa-pen-nib"
                />
                <div>
                  <strong>Redactor 1:1 + Motor de Campos e IA</strong>
                  <span>Impresión exacta Carta, Oficio y A4 y calculadoras legales</span>
                </div>
              </li>
              <li>
                <i
                  aria-hidden="true"
                  class="fa-solid fa-gavel"
                />
                <div>
                  <strong>Jurisprudencia TSJ &amp; TCP + Normativa</strong>
                  <span>Biblioteca offline y mapas jerárquicos por libro, título y artículo</span>
                </div>
              </li>
              <li>
                <i
                  aria-hidden="true"
                  class="fa-solid fa-rotate"
                />
                <div>
                  <strong>Sync Incremental Cifrada</strong>
                  <span>Transfiere solo los cambios entre ordenador, móvil y navegador</span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section
    v-if="cms.homeSections.show_recursos !== false"
    id="recursos-servicios"
    class="sec-stripe"
  >
    <div class="c">
      <div class="sh center">
        <span class="sl">Recursos</span>
        <h2 class="st">
          Herramientas y Materiales
        </h2>
        <p class="sd">
          Recursos útiles para profesionales del derecho, catastro y geomática en Bolivia.
        </p>
      </div>
      <div
        v-if="recursosLoading"
        style="text-align: center; padding: 36px; color: var(--text3); font-size: 0.9rem"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-spinner fa-spin"
          style="margin-right: 8px"
        />
        Cargando recursos…
      </div>
      <div
        v-else-if="recursosError || !recursosEntries.length"
        style="text-align: center; padding: 36px; color: var(--text3); font-size: 0.9rem"
      >
        {{ recursosError ? 'No se pudieron cargar los recursos en este momento.' : 'Explora la biblioteca completa de recursos.' }}
      </div>
      <div
        v-else
        class="g g-auto"
      >
        <BlogCard
          v-for="e in recursosEntries"
          :key="e.id"
          :entry="e"
        />
      </div>
      <div style="text-align: center; margin-top: 40px">
        <router-link
          class="btn btn-gold"
          to="/pages/recursos.html"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-folder-open"
          /> Ver todos los recursos
        </router-link>
      </div>
    </div>
  </section>

  <section
    id="contacto-servicios"
    class="sec"
  >
    <div class="c">
      <div class="sh center">
        <span class="sl">Contacto</span>
        <h2 class="st">
          Contacto Directo
        </h2>
        <p class="sd">
          Consultas profesionales, diagnósticos técnico-legales o asesoramiento especializado.
        </p>
      </div>
      <div class="contact-wrap">
        <div class="contact-info">
          <h3>Información Institucional</h3>
          <p>
            Disponible para consultas en derecho, catastro, sistemas de información geográfica y
            proyectos de gestión territorial y ordenamiento urbano en Bolivia.
          </p>
          <div class="contact-item">
            <div class="contact-icon">
              <i
                aria-hidden="true"
                class="fa-solid fa-location-dot"
              />
            </div>
            <div class="contact-text">
              <h4>Ubicación</h4>
              <p>{{ cms.config.location }}</p>
            </div>
          </div>
          <div class="contact-item">
            <div class="contact-icon">
              <i
                aria-hidden="true"
                class="fa-solid fa-globe"
              />
            </div>
            <div class="contact-text">
              <h4>Cobertura y Modalidad</h4>
              <p>Atención presencial en La Paz y consultoría remota en toda Bolivia</p>
            </div>
          </div>
          <div class="contact-item">
            <div class="contact-icon">
              <i
                aria-hidden="true"
                class="fa-solid fa-id-badge"
              />
            </div>
            <div class="contact-text">
              <h4>Respaldo Profesional</h4>
              <p>
                Habilitación legal, catastral y equipo técnico en
                <router-link to="/pages/acerca-de.html">
                  Sobre Nosotros
                </router-link>
              </p>
            </div>
          </div>
          <div class="contact-wa-wrap">
            <a
              class="btn btn-whatsapp"
              :href="cms.config.social.whatsapp"
              target="_blank"
              rel="noopener"
            ><i
              aria-hidden="true"
              class="fa-brands fa-whatsapp"
            /> Consulta rápida por WhatsApp</a>
          </div>
        </div>
        <div class="contact-right-stack">
          <div class="cf-form-cta">
            <span class="cta-badge">
              <i
                aria-hidden="true"
                class="fa-solid fa-clock"
              /> Respuesta en menos de 24h hábiles
            </span>
            <h3 class="cta-lead">
              {{ cms.homeSections.cta_title || '¿Necesitas una cotización o diagnóstico?' }}
            </h3>
            <p class="cta-sub">
              {{ cms.homeSections.cta_desc || 'Simula el presupuesto referencial de tu trámite o proyecto en línea, o envíanos los detalles mediante el formulario de contacto.' }}
            </p>
            <div class="cta-email">
              <i
                aria-hidden="true"
                class="fa-solid fa-envelope"
              />
              <strong>{{ cms.config.email }}</strong>
            </div>
            <div class="cta-actions">
              <router-link
                class="btn btn-gold"
                to="/pages/contacto.html"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-paper-plane"
                /> Formulario de contacto
              </router-link>
              <router-link
                class="btn btn-ghost"
                to="/pages/servicios.html"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-calculator"
                /> Cotizador de servicios
              </router-link>
            </div>
          </div>

          <router-link
            to="/pages/acerca-de.html"
            class="inst-founder-card"
            aria-label="Conocer al fundador y al equipo profesional de LexGeoCat"
          >
            <div class="inst-founder-card__portrait">
              <span
                class="inst-founder-card__halo"
                aria-hidden="true"
              />
              <img
                :src="founderPhotoSrc"
                :alt="cms.fundador?.nombre || cms.config.founder"
                width="88"
                height="88"
                loading="lazy"
                decoding="async"
              >
            </div>
            <div class="inst-founder-card__meta">
              <span class="inst-founder-card__eyebrow">Dirección Técnico-Jurídica</span>
              <div class="inst-founder-card__top">
                <strong class="inst-founder-card__name">{{ cms.fundador?.nombre || cms.config.founder }}</strong>
                <span
                  class="inst-founder-card__verified"
                  title="Registro profesional habilitado"
                >
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-circle-check"
                  />
                </span>
              </div>
              <p class="inst-founder-card__role">
                {{ cms.fundador?.cargo || 'Fundador y Director Técnico-Jurídico' }}
              </p>
              <div class="inst-founder-card__creds">
                <span><i
                  aria-hidden="true"
                  class="fa-solid fa-scale-balanced"
                /> R.P.A. {{ cms.config.rpa }}</span>
                <span><i
                  aria-hidden="true"
                  class="fa-solid fa-compass-drafting"
                /> R.N.T. {{ cms.config.rnt }}</span>
              </div>
            </div>
            <span
              class="inst-founder-card__go"
              aria-hidden="true"
            >
              <i class="fa-solid fa-arrow-right" />
            </span>
          </router-link>
        </div>
      </div>
    </div>
  </section>
</template>
