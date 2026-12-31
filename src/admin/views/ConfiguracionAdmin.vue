<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { fetchSiteConfig, upsertSiteConfig } from '../../lib/queries'
import {
  DEFAULT_HOME_SECTIONS,
  DEFAULT_NAV_ITEMS,
  DEFAULT_SITE_CONFIG,
  useCmsStore,
} from '../../stores/cms'
import { useAdminToast } from '../composables/useAdminToast'
import { useTheme } from '../../shared/composables/useTheme'
import RichTextEditor from '../components/RichTextEditor.vue'
import isotipo from '@/assets/img/isotipo.webp'
import {
  CATALOGO_FONDOS_CANVAS,
  DEFAULT_CONFIG_FONDOS_CANVAS,
  PAGINAS_FONDO_META,
  mountCanvasEngine,
  normalizarConfigFondosCanvas,
  type ConfigFondosCanvas,
  type MountedCanvasEngine,
  type TipoFondoCanvas,
} from '../../shared/backgrounds'
import type { CmsNavItem, SiteConfig } from '../../types/supabase'

const { showToast } = useAdminToast()
const { esOscuro } = useTheme()
const cmsStore = useCmsStore()

const activeTab = ref<'general' | 'fondos' | 'menu' | 'iuriscore' | 'legal'>('general')
const loading = ref(true)
const saving = ref(false)

const previewWrapRef = ref<HTMLElement | null>(null)
const previewCanvasRef = ref<HTMLCanvasElement | null>(null)
let previewEngine: MountedCanvasEngine | null = null

const canvasBgForm = ref<ConfigFondosCanvas>({
  fondoGlobal: DEFAULT_CONFIG_FONDOS_CANVAS.fondoGlobal,
  fondosPorPagina: { ...DEFAULT_CONFIG_FONDOS_CANVAS.fondosPorPagina },
})

const selectedBgMeta = computed(
  () =>
    CATALOGO_FONDOS_CANVAS.find((f) => f.id === canvasBgForm.value.fondoGlobal) ??
    CATALOGO_FONDOS_CANVAS[0]!,
)

function mountPreviewCanvas() {
  previewEngine?.destroy()
  previewEngine = null
  if (activeTab.value !== 'fondos') return
  const cv = previewCanvasRef.value
  const wrap = previewWrapRef.value
  if (!cv || !wrap) return
  if (canvasBgForm.value.fondoGlobal === 'ninguno') return
  previewEngine = mountCanvasEngine(cv, {
    mode: canvasBgForm.value.fondoGlobal,
    isotipoSrc: isotipo,
    container: wrap,
  })
}

watch(
  () => [activeTab.value, canvasBgForm.value.fondoGlobal, loading.value] as const,
  async () => {
    await nextTick()
    mountPreviewCanvas()
  },
)

onUnmounted(() => {
  previewEngine?.destroy()
  previewEngine = null
})

function selectGlobalBg(id: TipoFondoCanvas) {
  canvasBgForm.value.fondoGlobal = id
}

function resetFondosDefaults() {
  canvasBgForm.value = {
    fondoGlobal: DEFAULT_CONFIG_FONDOS_CANVAS.fondoGlobal,
    fondosPorPagina: { ...DEFAULT_CONFIG_FONDOS_CANVAS.fondosPorPagina },
  }
  showToast('Fondos restaurados al predeterminado (guarda para aplicar).')
}

const form = ref<SiteConfig>({
  ...DEFAULT_SITE_CONFIG,
  social: { ...DEFAULT_SITE_CONFIG.social },
  iuriscore: { ...DEFAULT_SITE_CONFIG.iuriscore },
  nav_items: DEFAULT_NAV_ITEMS.map((n) => ({ ...n })),
})

async function loadConfig() {
  loading.value = true
  try {
    const cfg = await fetchSiteConfig()
    if (cfg) {
      form.value = {
        ...DEFAULT_SITE_CONFIG,
        ...cfg,
        social: { ...DEFAULT_SITE_CONFIG.social, ...(cfg.social || {}) },
        iuriscore: { ...DEFAULT_SITE_CONFIG.iuriscore, ...(cfg.iuriscore || {}) },
        home_sections: { ...DEFAULT_HOME_SECTIONS, ...(cfg.home_sections || {}) },
        nav_items:
          Array.isArray(cfg.nav_items) && cfg.nav_items.length
            ? cfg.nav_items.map((n) => ({ ...n })).sort((a, b) => a.orden - b.orden)
            : DEFAULT_NAV_ITEMS.map((n) => ({ ...n })),
      }
      canvasBgForm.value = normalizarConfigFondosCanvas(cfg.home_sections?.canvas_bg)
    }
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error cargando configuración', 'error')
  } finally {
    loading.value = false
  }
}

function normalizeNavOrder() {
  form.value.nav_items.forEach((item, idx) => {
    item.orden = idx + 1
  })
}

function moveNav(idx: number, dir: -1 | 1) {
  const target = idx + dir
  if (target < 0 || target >= form.value.nav_items.length) return
  const arr = [...form.value.nav_items]
  const current = arr[idx]!
  arr[idx] = arr[target]!
  arr[target] = current
  form.value.nav_items = arr
  normalizeNavOrder()
}

function addNavItem() {
  const next: CmsNavItem = {
    id: `custom-${Date.now()}`,
    label: 'Nuevo enlace',
    icon: 'fa-link',
    path: '/',
    visible: true,
    group: null,
    external: false,
    orden: form.value.nav_items.length + 1,
  }
  form.value.nav_items.push(next)
}

function removeNavItem(idx: number) {
  form.value.nav_items.splice(idx, 1)
  normalizeNavOrder()
}

function resetNavDefaults() {
  form.value.nav_items = DEFAULT_NAV_ITEMS.map((n) => ({ ...n }))
  showToast('Menú restaurado a valores por defecto (guarda para aplicar).')
}

async function onSave() {
  saving.value = true
  try {
    normalizeNavOrder()
    const nextHomeSections = {
      ...DEFAULT_HOME_SECTIONS,
      ...(form.value.home_sections || {}),
      canvas_bg: {
        fondoGlobal: canvasBgForm.value.fondoGlobal,
        fondosPorPagina: { ...canvasBgForm.value.fondosPorPagina },
      },
    }
    await upsertSiteConfig({
      name: form.value.name.trim() || 'LexGeoCat',
      tagline: form.value.tagline.trim(),
      email: form.value.email.trim(),
      whatsapp: form.value.whatsapp.trim(),
      whatsapp_number: form.value.whatsapp_number.replace(/\D+/g, ''),
      location: form.value.location.trim(),
      founder: form.value.founder.trim(),
      rnt: form.value.rnt.trim(),
      rpa: form.value.rpa.trim(),
      footer_desc: form.value.footer_desc.trim(),
      footer_copyright: form.value.footer_copyright.trim(),
      social: { ...form.value.social },
      iuriscore: { ...form.value.iuriscore },
      nav_items: form.value.nav_items,
      home_sections: nextHomeSections,
      comentarios_habilitados: form.value.comentarios_habilitados,
      legal_privacidad_html: form.value.legal_privacidad_html || null,
      legal_terminos_html: form.value.legal_terminos_html || null,
    })
    form.value.home_sections = nextHomeSections
    cmsStore.config = {
      ...cmsStore.config,
      home_sections: nextHomeSections,
    }
    showToast('Configuración global guardada correctamente.')
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error guardando configuración', 'error')
  } finally {
    saving.value = false
  }
}

onMounted(loadConfig)
</script>

<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>Configuración y Menú del Sitio</h1>
        <p>Administra identidad, contacto, redes sociales, pestañas del menú de navegación y textos legales.</p>
      </div>
      <button
        type="button"
        class="admin-btn"
        :disabled="saving || loading"
        @click="onSave"
      >
        <i
          aria-hidden="true"
          :class="saving ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-floppy-disk'"
        />
        {{ saving ? 'Guardando…' : 'Guardar configuración' }}
      </button>
    </div>

    <div class="cfg-tabs">
      <button
        type="button"
        :class="['cfg-tab', { 'is-active': activeTab === 'general' }]"
        @click="activeTab = 'general'"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-sliders"
        /> General y Contacto
      </button>
      <button
        type="button"
        :class="['cfg-tab', { 'is-active': activeTab === 'fondos' }]"
        @click="activeTab = 'fondos'"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-wand-magic-sparkles"
        /> Apariencia / Fondos
      </button>
      <button
        type="button"
        :class="['cfg-tab', { 'is-active': activeTab === 'menu' }]"
        @click="activeTab = 'menu'"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-bars"
        /> Menú y Pestañas
      </button>
      <button
        type="button"
        :class="['cfg-tab', { 'is-active': activeTab === 'iuriscore' }]"
        @click="activeTab = 'iuriscore'"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-scale-balanced"
        /> IurisCore
      </button>
      <button
        type="button"
        :class="['cfg-tab', { 'is-active': activeTab === 'legal' }]"
        @click="activeTab = 'legal'"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-file-contract"
        /> Privacidad y Términos
      </button>
    </div>

    <div
      v-if="loading"
      class="admin-card admin-empty"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-spinner fa-spin"
      /> Cargando configuración…
    </div>

    <!-- TAB GENERAL -->
    <div
      v-else-if="activeTab === 'general'"
      class="admin-card admin-form"
    >
      <div class="admin-form-row">
        <label>
          Nombre del sitio
          <input
            v-model="form.name"
            type="text"
          >
        </label>
        <label>
          Eslogan / Tagline (Header)
          <input
            v-model="form.tagline"
            type="text"
          >
        </label>
      </div>

      <div class="admin-form-row">
        <label>
          Correo de contacto
          <input
            v-model="form.email"
            type="email"
          >
        </label>
        <label>
          Ubicación
          <input
            v-model="form.location"
            type="text"
          >
        </label>
      </div>

      <div class="admin-form-row">
        <label>
          WhatsApp visible (ej. +591 71234567)
          <input
            v-model="form.whatsapp"
            type="text"
          >
        </label>
        <label>
          WhatsApp numérico para enlaces wa.me (sin + ni espacios)
          <input
            v-model="form.whatsapp_number"
            type="text"
          >
        </label>
      </div>

      <div class="admin-form-row">
        <label>
          Director / Fundador
          <input
            v-model="form.founder"
            type="text"
          >
        </label>
        <div class="admin-form-row">
          <label>
            R.N.T. (SIB)
            <input
              v-model="form.rnt"
              type="text"
            >
          </label>
          <label>
            R.P.A. (Abogacía)
            <input
              v-model="form.rpa"
              type="text"
            >
          </label>
        </div>
      </div>

      <h3 class="cfg-subhead">
        Redes sociales
      </h3>
      <div class="admin-form-row">
        <label>
          Facebook
          <input
            v-model="form.social.facebook"
            type="url"
          >
        </label>
        <label>
          YouTube
          <input
            v-model="form.social.youtube"
            type="url"
          >
        </label>
      </div>
      <div class="admin-form-row">
        <label>
          LinkedIn (opcional)
          <input
            v-model="form.social.linkedin"
            type="url"
          >
        </label>
        <label>
          Enlace WhatsApp directo
          <input
            v-model="form.social.whatsapp"
            type="url"
          >
        </label>
      </div>

      <h3 class="cfg-subhead">
        Pie de página y Blog
      </h3>
      <label>
        Descripción del pie de página
        <textarea
          v-model="form.footer_desc"
          rows="2"
        />
      </label>
      <label>
        Texto de copyright
        <input
          v-model="form.footer_copyright"
          type="text"
        >
      </label>
      <label class="cfg-chk">
        <input
          v-model="form.comentarios_habilitados"
          type="checkbox"
        >
        <span>Habilitar comentarios públicos en el Blog (con moderación previa)</span>
      </label>
    </div>

    <!-- TAB FONDOS CANVAS 2D/3D -->
    <div
      v-else-if="activeTab === 'fondos'"
      class="admin-card admin-form"
    >
      <div class="menu-head">
        <div>
          <h3
            class="cfg-subhead"
            style="margin-top: 0; padding-top: 0; border-top: 0"
          >
            Fondo Canvas Global (2D / 3D)
          </h3>
          <p style="margin: 4px 0 0; font-size: 0.84rem; color: var(--text2)">
            Elige el motor Canvas predeterminado que se renderiza en todas las páginas públicas. Todos los fondos geo-jurídicos reaccionan automáticamente al tema Claro/Oscuro y al color primario activo.
          </p>
        </div>
        <button
          type="button"
          class="admin-btn admin-btn--outline admin-btn--sm"
          @click="resetFondosDefaults"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-rotate-left"
          /> Restaurar
        </button>
      </div>

      <!-- Vista previa en vivo -->
      <div
        ref="previewWrapRef"
        class="bg-preview-stage"
      >
        <canvas
          v-show="canvasBgForm.fondoGlobal !== 'ninguno'"
          ref="previewCanvasRef"
          class="bg-preview-canvas"
          aria-hidden="true"
        />
        <div class="bg-preview-overlay">
          <span class="bg-preview-cat">
            {{ selectedBgMeta.categoria }}
            <template v-if="selectedBgMeta.es3D"> · 3D</template>
          </span>
          <strong>{{ selectedBgMeta.nombre }}</strong>
          <p>{{ selectedBgMeta.descripcion }}</p>
        </div>
      </div>

      <!-- Catálogo visual de los 12 fondos -->
      <div class="bg-catalog-grid">
        <button
          v-for="item in CATALOGO_FONDOS_CANVAS"
          :key="item.id"
          type="button"
          class="bg-catalog-card"
          :class="{ 'is-selected': canvasBgForm.fondoGlobal === item.id }"
          @click="selectGlobalBg(item.id)"
        >
          <span
            class="bg-catalog-swatch"
            :style="{ background: esOscuro ? item.swatchDark : item.swatchLight }"
          >
            <span class="bg-catalog-pill">{{ item.categoria }}</span>
            <span
              v-if="item.es3D"
              class="bg-catalog-3d"
            >3D</span>
          </span>
          <span class="bg-catalog-body">
            <strong>{{ item.nombre }}</strong>
            <small>{{ item.descripcion }}</small>
          </span>
        </button>
      </div>

      <!-- Overrides por página -->
      <h3 class="cfg-subhead">
        Fondo específico por página (opcional)
      </h3>
      <p style="margin: 0; font-size: 0.83rem; color: var(--text2)">
        Deja en <strong>Heredar fondo global</strong> para usar el fondo principal en toda la web, o personaliza páginas puntuales (por ejemplo, <em>Orografía 3D</em> en Especialidades o <em>Áureo Editorial</em> en Normativa).
      </p>
      <div class="bg-pages-grid">
        <label
          v-for="pg in PAGINAS_FONDO_META"
          :key="pg.key"
          class="bg-page-row"
        >
          <span class="bg-page-lbl">
            <i
              aria-hidden="true"
              :class="['fa-solid', pg.icon]"
            />
            {{ pg.label }}
          </span>
          <select v-model="canvasBgForm.fondosPorPagina[pg.key]">
            <option value="heredar">Heredar fondo global ({{ selectedBgMeta.nombreCorto }})</option>
            <option
              v-for="item in CATALOGO_FONDOS_CANVAS"
              :key="item.id"
              :value="item.id"
            >
              {{ item.nombre }}
            </option>
          </select>
        </label>
      </div>
    </div>

    <!-- TAB MENÚ -->
    <div
      v-else-if="activeTab === 'menu'"
      class="admin-card"
    >
      <div class="menu-head">
        <p style="margin: 0; font-size: 0.85rem; color: var(--text2)">
          Reordena, renombra, agrupa u oculta pestañas del menú superior. Los elementos con el mismo <strong>Grupo</strong> (ej. <code>Especialidades</code> o <code>Recursos</code>) se agrupan en un desplegable.
        </p>
        <div style="display: flex; gap: 8px">
          <button
            type="button"
            class="admin-btn admin-btn--outline admin-btn--sm"
            @click="resetNavDefaults"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-rotate-left"
            /> Restaurar
          </button>
          <button
            type="button"
            class="admin-btn admin-btn--sm"
            @click="addNavItem"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-plus"
            /> Añadir pestaña
          </button>
        </div>
      </div>

      <div class="nav-editor-list">
        <div
          v-for="(item, idx) in form.nav_items"
          :key="item.id"
          class="nav-editor-row"
        >
          <div class="nav-editor-move">
            <button
              type="button"
              class="admin-btn admin-btn--ghost admin-btn--sm"
              :disabled="idx === 0"
              title="Subir"
              @click="moveNav(idx, -1)"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-arrow-up"
              />
            </button>
            <button
              type="button"
              class="admin-btn admin-btn--ghost admin-btn--sm"
              :disabled="idx === form.nav_items.length - 1"
              title="Bajar"
              @click="moveNav(idx, 1)"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-arrow-down"
              />
            </button>
          </div>

          <input
            v-model="item.label"
            type="text"
            placeholder="Etiqueta"
            title="Texto visible"
          >
          <input
            v-model="item.path"
            type="text"
            placeholder="/ruta o https://..."
            title="Ruta o URL"
          >
          <input
            v-model="item.icon"
            type="text"
            placeholder="fa-house"
            title="Ícono FontAwesome"
          >
          <input
            v-model="item.group"
            type="text"
            placeholder="Grupo (opcional)"
            title="Desplegable padre"
          >

          <label
            class="nav-vis-chk"
            title="Mostrar en el menú"
          >
            <input
              v-model="item.visible"
              type="checkbox"
            >
            <span>Visible</span>
          </label>

          <button
            type="button"
            class="admin-btn admin-btn--danger admin-btn--sm"
            title="Eliminar pestaña"
            @click="removeNavItem(idx)"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-trash"
            />
          </button>
        </div>
      </div>
    </div>

    <!-- TAB IURISCORE -->
    <div
      v-else-if="activeTab === 'iuriscore'"
      class="admin-card admin-form"
    >
      <div class="admin-form-row">
        <label>
          Portal principal IurisCore
          <input
            v-model="form.iuriscore.home"
            type="url"
          >
        </label>
        <label>
          App Web / PWA
          <input
            v-model="form.iuriscore.webApp"
            type="url"
          >
        </label>
      </div>
      <div class="admin-form-row">
        <label>
          Descargas
          <input
            v-model="form.iuriscore.descargas"
            type="url"
          >
        </label>
        <label>
          Planes y precios
          <input
            v-model="form.iuriscore.planes"
            type="url"
          >
        </label>
      </div>
      <label>
        Guía de uso
        <input
          v-model="form.iuriscore.guia"
          type="url"
        >
      </label>
    </div>

    <!-- TAB LEGAL -->
    <div
      v-else
      class="admin-card admin-form"
    >
      <div>
        <div class="field-lbl">
          Política de Privacidad (déjalo vacío para usar el texto legal estándar)
        </div>
        <RichTextEditor
          :model-value="form.legal_privacidad_html || ''"
          folder="paginas"
          min-height="220px"
          @update:model-value="form.legal_privacidad_html = $event"
        />
      </div>

      <div>
        <div class="field-lbl">
          Términos de Uso (déjalo vacío para usar el texto legal estándar)
        </div>
        <RichTextEditor
          :model-value="form.legal_terminos_html || ''"
          folder="paginas"
          min-height="220px"
          @update:model-value="form.legal_terminos_html = $event"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.cfg-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.cfg-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 15px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text2);
  font-family: var(--font-heading);
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
}

.cfg-tab.is-active {
  background: var(--copper-lt);
  border-color: var(--copper-border);
  color: var(--copper);
}

.cfg-subhead {
  margin: 8px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--border);
  font-family: var(--font-heading);
  font-size: 0.94rem;
}

.cfg-chk {
  flex-direction: row !important;
  align-items: center;
  gap: 8px !important;
  text-transform: none !important;
  letter-spacing: normal !important;
  font-weight: 500 !important;
  font-size: 0.86rem !important;
  cursor: pointer;
}

.cfg-chk input {
  width: auto;
}

.menu-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 14px;
}

.nav-editor-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-editor-row {
  display: grid;
  grid-template-columns: auto 1.1fr 1.3fr 0.85fr 0.95fr auto auto;
  gap: 8px;
  align-items: center;
  padding: 8px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--bg2);
}

.nav-editor-row input[type='text'] {
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--card);
  color: var(--text);
  font-size: 0.83rem;
}

.nav-editor-move {
  display: inline-flex;
  gap: 2px;
}

.nav-vis-chk {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.78rem;
  color: var(--text2);
  cursor: pointer;
}

@media (max-width: 960px) {
  .nav-editor-row {
    grid-template-columns: 1fr 1fr;
  }
}

.field-lbl {
  font-family: var(--font-heading);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text2);
  margin-bottom: 6px;
}

.bg-preview-stage {
  position: relative;
  width: 100%;
  height: 196px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--border);
  background: var(--bg);
}

.bg-preview-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.bg-preview-overlay {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 4px;
  background: linear-gradient(180deg, transparent 15%, color-mix(in srgb, var(--bg) 82%, transparent) 100%);
  pointer-events: none;
}

.bg-preview-cat {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--copper);
}

.bg-preview-overlay strong {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 500;
  color: var(--text);
}

.bg-preview-overlay p {
  margin: 0;
  font-size: 0.82rem;
  color: var(--text2);
  max-width: 62ch;
}

.bg-catalog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 10px;
}

.bg-catalog-card {
  display: flex;
  flex-direction: column;
  text-align: left;
  padding: 0;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg2);
  color: var(--text);
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}

.bg-catalog-card:hover {
  transform: translateY(-2px);
  border-color: var(--copper-border);
}

.bg-catalog-card.is-selected {
  border-color: var(--copper);
  box-shadow: 0 0 0 2px var(--copper-lt);
}

.bg-catalog-swatch {
  position: relative;
  display: block;
  width: 100%;
  height: 58px;
  border-bottom: 1px solid var(--border);
}

.bg-catalog-pill {
  position: absolute;
  top: 7px;
  left: 8px;
  padding: 2px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, #000 60%, transparent);
  color: #fff;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.bg-catalog-3d {
  position: absolute;
  top: 7px;
  right: 8px;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--copper);
  color: #fff;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  font-weight: 700;
}

.bg-catalog-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 11px 11px;
}

.bg-catalog-body strong {
  font-family: var(--font-heading);
  font-size: 0.83rem;
  color: var(--text);
}

.bg-catalog-body small {
  font-size: 0.74rem;
  line-height: 1.38;
  color: var(--text2);
}

.bg-pages-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 10px;
}

.bg-page-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--bg2);
}

.bg-page-lbl {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: var(--font-heading);
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text);
}

.bg-page-lbl i {
  color: var(--copper);
}
</style>
