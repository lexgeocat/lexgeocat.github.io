<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useReveal } from '../shared/composables/useReveal'
import { useCmsStore } from '../stores/cms'
import { useCotizadorStore } from '../features/cotizador/store'
import {
  CAT_CONFIG,
  loadFactoresPrecio,
  loadServiciosCatalog,
  type ServiceItem,
} from '../features/servicios/useServiciosCatalog'
import { useBlogFeed } from '../features/blog/useBlogFeed'
import BlogCard from '../features/blog/BlogCard.vue'
import CotizadorModal from '../features/cotizador/CotizadorModal.vue'
import PageHeroCanvas from '../shared/components/PageHeroCanvas.vue'
import '../assets/scss/modules/servicios.scss'
import type { FactorPrecio } from '../types/supabase'

interface AreaMeta {
  key: string
  jumpLabel: string
  icon: string
  iconClass: string
  title: string
  desc: string
  creds: { icon: string; label: string }[]
}

const AREAS_META: AreaMeta[] = [
  {
    key: 'derecho',
    jumpLabel: 'Derecho',
    icon: 'fa-scale-balanced',
    iconClass: 'area-derecho',
    title: 'Asesoría Legal Territorial',
    desc: 'Consultoría jurídica especializada en derechos reales, normativa territorial y procesos registrales en Bolivia, con un enfoque técnico-jurídico integrado.',
    creds: [
      { icon: 'fa-scale-balanced', label: 'Derechos Reales y Normativa' },
      { icon: 'fa-globe', label: 'Cobertura Nacional' },
      { icon: 'fa-comments', label: 'Consulta inicial gratuita' },
    ],
  },
  {
    key: 'catastro',
    jumpLabel: 'Catastro',
    icon: 'fa-map-location-dot',
    iconClass: 'area-catastro',
    title: 'Gestión y Catastro Multifinalitario',
    desc: 'Registro predial, valoración, nomenclatura y sistemas de información territorial. Especialización en catastro urbano y rural de municipios bolivianos, con manejo de plataformas SIG y normativa catastral vigente.',
    creds: [
      { icon: 'fa-map', label: 'Catastro Multifinalitario' },
      { icon: 'fa-layer-group', label: 'SIG y Avalúo Predial' },
      { icon: 'fa-building', label: 'Catastro Urbano y Rural' },
    ],
  },
  {
    key: 'ordenamiento',
    jumpLabel: 'Ordenamiento',
    icon: 'fa-compass-drafting',
    iconClass: 'area-ordenamiento',
    title: 'Ordenamiento Territorial',
    desc: 'Planes de uso de suelo, zonificación, regulación municipal y asesoría técnica a Gobiernos Autónomos.',
    creds: [
      { icon: 'fa-file-contract', label: 'PLOT / PDM / POT' },
      { icon: 'fa-building-columns', label: 'Asesoría a GAMs' },
    ],
  },
  {
    key: 'geografia',
    jumpLabel: 'Geografía',
    icon: 'fa-earth-americas',
    iconClass: 'area-geografia',
    title: 'Estudios y Análisis Geográficos',
    desc: 'Investigación geoespacial, caracterización regional, estudios de impacto territorial y análisis de vulnerabilidad ante amenazas naturales.',
    creds: [],
  },
  {
    key: 'topografia',
    jumpLabel: 'Topografía y Geodesia',
    icon: 'fa-mountain',
    iconClass: 'area-topografia',
    title: 'Topografía y Geodesia Aplicada',
    desc: 'Levantamientos de campo, control altimétrico, posicionamiento GNSS y georreferenciación en el sistema SIRGAS-BOL.',
    creds: [
      { icon: 'fa-satellite', label: 'GNSS / SIRGAS-BOL' },
      { icon: 'fa-drafting-compass', label: 'Estación Total' },
    ],
  },
  {
    key: 'geomatica',
    jumpLabel: 'Geomática',
    icon: 'fa-layer-group',
    iconClass: 'area-geomatica',
    title: 'Geomática y Sistemas de Información Geográfica',
    desc: 'Implementación de infraestructuras de datos espaciales, análisis con PostGIS, cartografía temática, teledetección y geoservicios OGC.',
    creds: [
      { icon: 'fa-database', label: 'PostGIS / GeoServer' },
      { icon: 'fa-python', label: 'Python / GeoPandas' },
      { icon: 'fa-globe', label: 'WMS / WFS / WCS' },
    ],
  },
  {
    key: 'software',
    jumpLabel: 'Software',
    icon: 'fa-code',
    iconClass: 'area-software',
    title: 'Desarrollo de Software y Aplicaciones Web',
    desc: 'Aplicaciones web geográficas, sistemas de gestión territorial, APIs y portales institucionales.',
    creds: [
      { icon: 'fa-js', label: 'JavaScript / Python' },
      { icon: 'fa-map', label: 'Leaflet / MapLibre' },
      { icon: 'fa-github', label: 'GitHub Pages' },
    ],
  },
]

const route = useRoute()
const reveal = useReveal()
const cms = useCmsStore()
const cot = useCotizadorStore()
const {
  entries: blogEntries,
  loading: blogLoading,
  error: blogError,
  load: loadBlog,
} = useBlogFeed({ limit: 3 })

const catalogLoading = ref(true)
const catalogError = ref('')
const categoriaServices = ref<Record<string, Record<string, ServiceItem[]>>>({})
const openSpecs = ref<Record<string, boolean>>({})
const filterQuery = ref('')

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function credIconClass(icon: string): string {
  if (icon === 'fa-python' || icon === 'fa-js' || icon === 'fa-github') {
    return `fa-brands ${icon}`
  }
  return `fa-solid ${icon}`
}

function scrollToPanel(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function specKey(areaKey: string, cat: string) {
  return `${areaKey}::${cat}`
}

function isSpecOpen(areaKey: string, cat: string): boolean {
  if (filterQuery.value.trim()) return true
  return Boolean(openSpecs.value[specKey(areaKey, cat)])
}

function toggleSpecGroup(areaKey: string, cat: string) {
  const k = specKey(areaKey, cat)
  openSpecs.value = { ...openSpecs.value, [k]: !openSpecs.value[k] }
}

const filteredCategoriasByArea = computed(() => {
  const q = normalize(filterQuery.value.trim())
  const out: Record<string, { cat: string; items: ServiceItem[] }[]> = {}
  for (const area of AREAS_META) {
    const rawCats = categoriaServices.value[area.key] ?? {}
    const groups: { cat: string; items: ServiceItem[] }[] = []
    for (const [cat, list] of Object.entries(rawCats)) {
      if (!q) {
        groups.push({ cat, items: list })
      } else {
        const matched = list.filter((svc) =>
          normalize(`${area.title} ${cat} ${svc.l} ${svc.descripcion} ${(svc.tags || []).join(' ')}`).includes(q),
        )
        if (matched.length) groups.push({ cat, items: matched })
      }
    }
    out[area.key] = groups
  }
  return out
})

const totalFilteredServicios = computed(() => {
  let n = 0
  for (const groups of Object.values(filteredCategoriasByArea.value)) {
    for (const g of groups) n += g.items.length
  }
  return n
})

function openDeepLinkIfPresent() {
  const targetId = typeof route.query.cotizar === 'string' ? route.query.cotizar.trim() : ''
  if (!targetId) return
  if (cot.catalog[targetId]) {
    cot.openModal(targetId)
  }
}

async function loadCatalog() {
  catalogLoading.value = true
  catalogError.value = ''
  try {
    const catalog = await loadServiciosCatalog()
    cot.catalog = catalog.cotData
    cot.areaServices = catalog.areaServices
    cot.catalogLoaded = true
    categoriaServices.value = catalog.categoriaServices

    const nextOpen: Record<string, boolean> = {}
    for (const area of AREAS_META) {
      const firstCat = Object.keys(catalog.categoriaServices[area.key] ?? {})[0]
      if (firstCat) nextOpen[specKey(area.key, firstCat)] = true
    }
    openSpecs.value = nextOpen
    openDeepLinkIfPresent()
  } catch (err) {
    console.error('[LexGeoCat] Error cargando catálogo:', err)
    catalogError.value =
      err instanceof Error ? err.message : 'No se pudo cargar el catálogo de servicios.'
  } finally {
    catalogLoading.value = false
  }

  try {
    const rows = await loadFactoresPrecio()
    const fp: Record<string, FactorPrecio> = {}
    rows.forEach((r: FactorPrecio) => {
      fp[r.id] = r
    })
    cot.factores = fp
  } catch (err) {
    console.warn('[LexGeoCat] Error cargando factores_precio:', err)
  }
}

onMounted(() => {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      reveal.observe()
    })
  })
  loadBlog()
  loadCatalog()
})

onUnmounted(() => {
  reveal.disconnect()
})
</script>

<template>
  <section class="svc-hero">
    <PageHeroCanvas theme="servicios" />
    <div class="c">
      <div class="svc-hero-inner">
        <div>
          <div class="svc-hero-badge">
            <i
              aria-hidden="true"
              class="fa-solid fa-briefcase"
              style="font-size: 10px"
            /> Centro de
            Servicios Profesionales
          </div>
          <h1 class="svc-hero-title">
            Consultoría <em>integral</em><br>en Territorio y Derecho
          </h1>
          <p class="svc-hero-desc">
            Siete áreas de especialización con más de 40 servicios específicos. Desde usucapión y
            catastro predial hasta visores GIS y aplicaciones web a medida — todo con respaldo
            profesional habilitado y registro oficial.
          </p>
          <div class="svc-hero-actions">
            <button
              class="btn btn-gold"
              @click="scrollToPanel('panel-derecho')"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-list"
              /> Explorar Servicios
            </button>
            <button
              class="btn btn-ghost"
              @click="cot.openModal()"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-calculator"
              /> Simular Cotización
            </button>
          </div>
        </div>
        <div class="svc-hero-stats">
          <div class="svc-hstat">
            <div class="svc-hstat-n">
              7
            </div>
            <div class="svc-hstat-l">
              Áreas
            </div>
            <i
              aria-hidden="true"
              class="fa-solid fa-layer-group svc-hstat-i"
            />
          </div>
          <div class="svc-hstat">
            <div class="svc-hstat-n">
              40+
            </div>
            <div class="svc-hstat-l">
              Servicios
            </div>
            <i
              aria-hidden="true"
              class="fa-solid fa-list-check svc-hstat-i"
            />
          </div>
          <div class="svc-hstat">
            <div class="svc-hstat-n">
              2
            </div>
            <div class="svc-hstat-l">
              Registros
            </div>
            <i
              aria-hidden="true"
              class="fa-solid fa-id-card svc-hstat-i"
            />
          </div>
          <div class="svc-hstat">
            <div class="svc-hstat-n">
              BO
            </div>
            <div class="svc-hstat-l">
              Cobertura
            </div>
            <i
              aria-hidden="true"
              class="fa-solid fa-earth-americas svc-hstat-i"
            />
          </div>
        </div>
      </div>
    </div>
  </section>

  <div class="svc-jump-wrap">
    <div class="c">
      <div
        class="svc-jump-bar"
        role="navigation"
        aria-label="Navegación rápida de áreas de servicio"
      >
        <button
          v-for="area in AREAS_META"
          :key="area.key"
          type="button"
          class="svc-jump-btn"
          @click="scrollToPanel('panel-' + area.key)"
        >
          <i
            aria-hidden="true"
            :class="'fa-solid ' + area.icon"
          /> {{ area.jumpLabel }}
        </button>
      </div>
      <div class="svc-filter-bar">
        <i
          aria-hidden="true"
          class="fa-solid fa-magnifying-glass"
        />
        <label
          for="svc-filter-input"
          class="sr-only"
        >Filtrar servicios</label>
        <input
          id="svc-filter-input"
          v-model="filterQuery"
          type="search"
          placeholder="Buscar servicio por nombre, área o etiqueta (ej: usucapión, GNSS, PostGIS)..."
        >
        <span
          v-if="!catalogLoading && !catalogError"
          class="svc-filter-bar__count"
        >{{ totalFilteredServicios }} {{ totalFilteredServicios === 1 ? 'servicio' : 'servicios' }}</span>
        <button
          v-if="filterQuery"
          type="button"
          class="svc-filter-bar__clear"
          @click="filterQuery = ''"
        >
          Limpiar
        </button>
      </div>
    </div>
  </div>

  <div
    v-if="catalogError"
    class="c"
  >
    <div
      class="svc-catalog-error"
      role="alert"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-triangle-exclamation"
        style="font-size: 1.6rem; color: var(--err)"
      />
      <p>{{ catalogError }}</p>
      <button
        type="button"
        class="btn btn-gold"
        @click="loadCatalog"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-rotate-right"
        /> Reintentar carga
      </button>
    </div>
  </div>

  <div
    v-else
    id="svc-panels-container"
  >
    <div
      v-for="area in AREAS_META"
      v-show="!filterQuery.trim() || (filteredCategoriasByArea[area.key]?.length ?? 0) > 0"
      :id="'panel-' + area.key"
      :key="area.key"
      class="svc-area-panel"
    >
      <div class="area-header">
        <div class="c">
          <div class="area-header-inner">
            <div :class="['area-icon-lg', area.iconClass]">
              <i
                aria-hidden="true"
                :class="'fa-solid ' + area.icon"
              />
            </div>
            <div>
              <h2>{{ area.title }}</h2>
              <p>{{ area.desc }}</p>
              <div
                v-if="area.creds.length"
                class="area-creds"
              >
                <span
                  v-for="cred in area.creds"
                  :key="cred.label"
                  class="area-cred"
                >
                  <i
                    aria-hidden="true"
                    :class="credIconClass(cred.icon)"
                  /> {{ cred.label }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="specialties-wrap">
        <div class="c">
          <p
            v-if="catalogLoading"
            style="color: var(--text3); padding: 20px; text-align: center"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-spinner fa-spin"
              style="margin-right: 6px"
            />
            Cargando catálogo de servicios…
          </p>
          <p
            v-else-if="!(filteredCategoriasByArea[area.key]?.length)"
            style="color: var(--text3); padding: 20px; text-align: center"
          >
            Próximamente servicios en esta área.
          </p>
          <template v-else>
            <div
              v-for="group in filteredCategoriasByArea[area.key]"
              :key="group.cat"
              class="specialty-group"
            >
              <button
                type="button"
                class="specialty-header"
                :class="{ open: isSpecOpen(area.key, group.cat) }"
                :aria-expanded="isSpecOpen(area.key, group.cat)"
                @click="toggleSpecGroup(area.key, group.cat)"
              >
                <div class="spec-header-left">
                  <div
                    class="spec-icon"
                    :style="{ color: (CAT_CONFIG[group.cat]?.color ?? 'var(--copper)') }"
                  >
                    <i
                      aria-hidden="true"
                      :class="'fa-solid ' + (CAT_CONFIG[group.cat]?.icon ?? 'fa-tag')"
                    />
                  </div>
                  <div>
                    <div class="spec-title">
                      {{ group.cat }}
                    </div>
                    <div
                      v-if="CAT_CONFIG[group.cat]?.subtitle"
                      class="spec-subtitle"
                    >
                      {{ CAT_CONFIG[group.cat]?.subtitle }}
                    </div>
                  </div>
                </div>
                <div class="spec-header-right">
                  <span class="spec-count">
                    {{ group.items.length }} {{ group.items.length === 1 ? 'servicio' : 'servicios' }}
                  </span>
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-chevron-down spec-chevron"
                  />
                </div>
              </button>
              <div
                class="specialty-body"
                :class="{ open: isSpecOpen(area.key, group.cat) }"
              >
                <div class="specialty-body-inner">
                  <div class="services-grid">
                    <div
                      v-for="svc in group.items"
                      :key="svc.v"
                      class="svc-item"
                    >
                      <div
                        v-if="svc.img_url"
                        class="svc-item-thumb"
                        :style="{ backgroundImage: `url(${JSON.stringify(svc.img_url)})` }"
                      />
                      <div class="svc-item-body">
                        <div class="svc-item-header">
                          <div class="svc-item-dot" />
                          <div class="svc-item-name">
                            {{ svc.l }}
                          </div>
                        </div>
                        <p class="svc-item-desc">
                          {{ svc.descripcion }}
                        </p>
                        <div
                          v-if="svc.tags?.length"
                          class="svc-item-tags"
                        >
                          <span
                            v-for="t in svc.tags"
                            :key="t"
                            class="svc-item-tag"
                          >{{ t }}</span>
                        </div>
                        <button
                          type="button"
                          class="svc-item-cta"
                          @click="cot.openModal(svc.v)"
                        >
                          <i
                            aria-hidden="true"
                            class="fa-solid fa-calculator"
                          /> Simular cotización
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <div
      v-if="!catalogLoading && filterQuery.trim() && totalFilteredServicios === 0"
      class="c"
      style="text-align: center; padding: 48px 20px; color: var(--text3)"
    >
      No se encontraron servicios que coincidan con «{{ filterQuery }}».
    </div>
  </div>

  <section class="sec-dark">
    <div class="c">
      <div class="sh center">
        <span class="sl">Metodología</span>
        <h2 class="st">
          ¿Cómo Trabajamos?
        </h2>
        <p class="sd">
          Proceso transparente, orientado a resultados y adaptado al contexto boliviano.
        </p>
      </div>
      <div class="process-grid">
        <div class="process-step reveal">
          <div class="process-num">
            01
          </div>
          <h4>Consulta Inicial</h4>
          <p>Diagnóstico gratuito por WhatsApp o correo.</p>
        </div>
        <div class="process-step reveal">
          <div class="process-num">
            02
          </div>
          <h4>Propuesta Técnica</h4>
          <p>
            Entregamos una propuesta detallada con alcance, metodología, cronograma y cotización
            formal sin compromiso.
          </p>
        </div>
        <div class="process-step reveal">
          <div class="process-num">
            03
          </div>
          <h4>Ejecución</h4>
          <p>Desarrollo del servicio con actualizaciones periódicas.</p>
        </div>
        <div class="process-step reveal">
          <div class="process-num">
            04
          </div>
          <h4>Entrega y Soporte</h4>
          <p>Entrega de productos, documentación y soporte post-servicio.</p>
        </div>
      </div>
    </div>
  </section>

  <section
    id="blog"
    class="sec-dark"
  >
    <div class="c">
      <div class="sh center">
        <span class="sl">Desde el Blog</span>
        <h2 class="st">
          Artículos Técnicos
        </h2>
        <p class="sd">
          Contenido práctico sobre derecho territorial, catastro, geomática y desarrollo de software
          aplicado a Bolivia.
        </p>
      </div>
      <div
        v-if="blogLoading"
        style="
          color: var(--text3);
          text-align: center;
          padding: 40px;
          grid-column: 1/-1;
          font-size: 0.85rem;
        "
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-spinner fa-spin"
          style="margin-right: 8px"
        />
        Cargando artículos…
      </div>
      <div
        v-else-if="blogError"
        style="
          color: var(--text3);
          text-align: center;
          padding: 40px;
          grid-column: 1/-1;
          font-size: 0.85rem;
        "
      >
        No se pudieron cargar los artículos.
        <router-link
          to="/blog"
          style="color: var(--teal)"
        >
          Visita el blog
        </router-link>.
      </div>
      <div
        v-else-if="!blogEntries.length"
        style="
          color: var(--text3);
          text-align: center;
          padding: 40px;
          grid-column: 1/-1;
          font-size: 0.85rem;
        "
      >
        Próximamente artículos desde el blog técnico.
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
      <div style="text-align: center; margin-top: 40px">
        <router-link
          class="btn btn-ghost"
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

  <section class="sec">
    <div class="c">
      <div class="contact-strip reveal">
        <h3>¿Tienes un proyecto en mente?</h3>
        <p>
          Consulta inicial gratuita. Respondemos en menos de 24 horas hábiles. Sin compromiso de
          contratación.
        </p>
        <div class="contact-strip-btns">
          <a
            class="btn btn-whatsapp"
            :href="`https://wa.me/${cms.config.whatsapp_number}?text=${encodeURIComponent('Hola, quiero información sobre sus servicios')}`"
            target="_blank"
            rel="noopener"
          ><i
            aria-hidden="true"
            class="fa-brands fa-whatsapp"
          /> Escribir por WhatsApp</a>
          <router-link
            class="btn btn-teal"
            to="/pages/contacto.html"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-envelope"
            /> Formulario de Contacto
          </router-link>
          <button
            class="btn btn-ghost"
            @click="cot.openModal()"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-calculator"
            /> Simular Cotización
          </button>
        </div>
      </div>
    </div>
  </section>

  <CotizadorModal />
</template>
