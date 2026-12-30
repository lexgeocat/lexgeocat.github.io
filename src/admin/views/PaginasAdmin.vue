<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  deleteSitePage,
  fetchSiteConfig,
  fetchSitePagesAdmin,
  upsertSiteConfig,
  upsertSitePage,
} from '../../lib/queries'
import { DEFAULT_HOME_SECTIONS } from '../../stores/cms'
import { useAdminToast } from '../composables/useAdminToast'
import { useConfirmDialog } from '../composables/useConfirmDialog'
import RichTextEditor from '../components/RichTextEditor.vue'
import type { CmsHomeSections, SitePage } from '../../types/supabase'

const { showToast } = useAdminToast()
const { askConfirm } = useConfirmDialog()

const activeTab = ref<'home' | 'paginas'>('home')
const loading = ref(true)
const savingHome = ref(false)
const savingPage = ref(false)

const homeForm = ref<CmsHomeSections>({ ...DEFAULT_HOME_SECTIONS })
const pages = ref<SitePage[]>([])

const pageModalOpen = ref(false)
const editingPageId = ref<string | null>(null)
const slugManual = ref(false)
const pageForm = ref({
  titulo: '',
  slug: '',
  subtitulo: '',
  badge: 'Sección',
  icono: 'fa-file-lines',
  contenido_html: '',
  meta_description: '',
  mostrar_en_menu: true,
  orden: 10,
  activo: true,
})

function slugify(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function onPageTitleInput() {
  if (!editingPageId.value && !slugManual.value) {
    pageForm.value.slug = slugify(pageForm.value.titulo)
  }
}

async function loadAll() {
  loading.value = true
  try {
    const [cfg, pgs] = await Promise.all([
      fetchSiteConfig().catch(() => null),
      fetchSitePagesAdmin().catch(() => [] as SitePage[]),
    ])
    homeForm.value = {
      ...DEFAULT_HOME_SECTIONS,
      ...(cfg?.home_sections || {}),
    }
    pages.value = pgs
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error cargando páginas', 'error')
  } finally {
    loading.value = false
  }
}

async function onSaveHome() {
  savingHome.value = true
  try {
    await upsertSiteConfig({
      home_sections: { ...homeForm.value },
    })
    showToast('Secciones del Home guardadas.')
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error al guardar Home', 'error')
  } finally {
    savingHome.value = false
  }
}

function openCreatePage() {
  editingPageId.value = null
  slugManual.value = false
  pageForm.value = {
    titulo: '',
    slug: '',
    subtitulo: '',
    badge: 'Sección',
    icono: 'fa-file-lines',
    contenido_html: '',
    meta_description: '',
    mostrar_en_menu: true,
    orden: (pages.value.length + 1) * 10,
    activo: true,
  }
  pageModalOpen.value = true
}

function openEditPage(p: SitePage) {
  editingPageId.value = p.id
  slugManual.value = true
  pageForm.value = {
    titulo: p.titulo,
    slug: p.slug,
    subtitulo: p.subtitulo || '',
    badge: p.badge || 'Sección',
    icono: p.icono || 'fa-file-lines',
    contenido_html: p.contenido_html || '',
    meta_description: p.meta_description || '',
    mostrar_en_menu: p.mostrar_en_menu !== false,
    orden: p.orden ?? 10,
    activo: p.activo !== false,
  }
  pageModalOpen.value = true
}

async function onSavePage() {
  const titulo = pageForm.value.titulo.trim()
  const slug = slugify(pageForm.value.slug || titulo)
  if (!titulo || !slug) {
    showToast('El título y el slug son obligatorios.', 'error')
    return
  }
  savingPage.value = true
  try {
    const payload: Partial<SitePage> & Pick<SitePage, 'slug' | 'titulo'> = {
      titulo,
      slug,
      subtitulo: pageForm.value.subtitulo.trim(),
      badge: pageForm.value.badge.trim() || 'Sección',
      icono: pageForm.value.icono.trim() || 'fa-file-lines',
      contenido_html: pageForm.value.contenido_html,
      meta_description: pageForm.value.meta_description.trim() || null,
      mostrar_en_menu: pageForm.value.mostrar_en_menu,
      orden: Number(pageForm.value.orden) || 10,
      activo: pageForm.value.activo,
    }
    if (editingPageId.value) payload.id = editingPageId.value
    await upsertSitePage(payload)
    showToast(editingPageId.value ? 'Página actualizada.' : 'Página creada.')
    pageModalOpen.value = false
    await loadAll()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error guardando página', 'error')
  } finally {
    savingPage.value = false
  }
}

async function onDeletePage(p: SitePage) {
  const ok = await askConfirm({
    title: 'Eliminar página personalizada',
    message: `¿Seguro que deseas eliminar la página "${p.titulo}" (/p/${p.slug})?`,
    confirmText: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    await deleteSitePage(p.id)
    showToast('Página eliminada.')
    await loadAll()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error eliminando página', 'error')
  }
}

onMounted(loadAll)
</script>

<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>Páginas y Portada (Home)</h1>
        <p>Personaliza los textos y bloques visibles de la portada o crea nuevas páginas /p/:slug sin programar.</p>
      </div>
      <button
        v-if="activeTab === 'paginas'"
        type="button"
        class="admin-btn"
        @click="openCreatePage"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-plus"
        /> Nueva página
      </button>
    </div>

    <div class="pg-tabs">
      <button
        type="button"
        :class="['pg-tab', { 'is-active': activeTab === 'home' }]"
        @click="activeTab = 'home'"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-house"
        /> Secciones del Home
      </button>
      <button
        type="button"
        :class="['pg-tab', { 'is-active': activeTab === 'paginas' }]"
        @click="activeTab = 'paginas'"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-file-lines"
        /> Páginas personalizadas ({{ pages.length }})
      </button>
    </div>

    <div
      v-if="loading"
      class="admin-card admin-empty"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-spinner fa-spin"
      /> Cargando…
    </div>

    <!-- TAB HOME -->
    <form
      v-else-if="activeTab === 'home'"
      class="admin-card admin-form"
      @submit.prevent="onSaveHome"
    >
      <h2 class="pg-section-title">
        Hero principal
      </h2>
      <label>
        Etiqueta superior (Eyebrow)
        <input
          v-model="homeForm.hero_eyebrow"
          type="text"
          placeholder="INGENIERÍA TERRITORIAL & DERECHO"
        >
      </label>

      <div class="admin-form-row">
        <label>
          Título principal
          <input
            v-model="homeForm.hero_title"
            type="text"
            placeholder="Derecho, Catastro y Geomática"
          >
        </label>
        <label>
          Subtítulo resaltado (acento)
          <input
            v-model="homeForm.hero_subtitle"
            type="text"
            placeholder="con respaldo técnico y legal"
          >
        </label>
      </div>

      <label>
        Descripción del Hero
        <textarea
          v-model="homeForm.hero_desc"
          rows="3"
        />
      </label>

      <div class="admin-form-row">
        <label>
          Indicador Especialidades (ej. 7)
          <input
            v-model="homeForm.stat_especialidades"
            type="text"
          >
        </label>
        <label>
          Indicador Servicios (ej. 40+)
          <input
            v-model="homeForm.stat_servicios"
            type="text"
          >
        </label>
      </div>

      <h2 class="pg-section-title">
        Secciones visibles en el Home
      </h2>
      <div class="pg-checks">
        <label class="pg-chk">
          <input
            v-model="homeForm.show_blog"
            type="checkbox"
          >
          <span>Mostrar sección de Últimos Artículos del Blog</span>
        </label>
        <label class="pg-chk">
          <input
            v-model="homeForm.show_iuriscore"
            type="checkbox"
          >
          <span>Mostrar bloque destacado de IurisCore Legal Hub</span>
        </label>
        <label class="pg-chk">
          <input
            v-model="homeForm.show_recursos"
            type="checkbox"
          >
          <span>Mostrar sección de Recursos y Materiales</span>
        </label>
      </div>

      <h2 class="pg-section-title">
        Bloque de llamado a la acción (Contacto)
      </h2>
      <div class="admin-form-row">
        <label>
          Título del CTA
          <input
            v-model="homeForm.cta_title"
            type="text"
          >
        </label>
        <label>
          Descripción del CTA
          <input
            v-model="homeForm.cta_desc"
            type="text"
          >
        </label>
      </div>

      <div style="display: flex; justify-content: flex-end">
        <button
          type="submit"
          class="admin-btn"
          :disabled="savingHome"
        >
          <i
            aria-hidden="true"
            :class="savingHome ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-floppy-disk'"
          />
          {{ savingHome ? 'Guardando…' : 'Guardar cambios del Home' }}
        </button>
      </div>
    </form>

    <!-- TAB PÁGINAS PERSONALIZADAS -->
    <div
      v-else
      class="admin-card"
    >
      <div
        v-if="!pages.length"
        class="admin-empty"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-file-circle-plus"
        />
        Aún no creaste páginas personalizadas. Puedes crear secciones nuevas (ej. Convenios, Capacitaciones, Preguntas Frecuentes) y publicarlas en el menú automáticamente.
      </div>

      <div
        v-else
        class="admin-table-wrap"
      >
        <table class="admin-table">
          <thead>
            <tr>
              <th>Título</th>
              <th>URL</th>
              <th>En menú</th>
              <th>Estado</th>
              <th style="text-align: right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="p in pages"
              :key="p.id"
            >
              <td>
                <strong><i
                  aria-hidden="true"
                  :class="`fa-solid ${p.icono || 'fa-file-lines'}`"
                  style="margin-right: 6px; color: var(--copper)"
                />{{ p.titulo }}</strong>
                <div
                  v-if="p.subtitulo"
                  style="font-size: 0.78rem; color: var(--text3)"
                >
                  {{ p.subtitulo }}
                </div>
              </td>
              <td><code>/p/{{ p.slug }}</code></td>
              <td>{{ p.mostrar_en_menu ? 'Sí' : 'No' }}</td>
              <td>
                <span :class="['pg-pill', p.activo ? 'is-ok' : 'is-off']">
                  {{ p.activo ? 'Activa' : 'Oculta' }}
                </span>
              </td>
              <td style="text-align: right; white-space: nowrap">
                <a
                  v-if="p.activo"
                  :href="`/p/${p.slug}`"
                  target="_blank"
                  rel="noopener"
                  class="admin-btn admin-btn--ghost admin-btn--sm"
                  title="Ver página"
                >
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-eye"
                  />
                </a>
                <button
                  type="button"
                  class="admin-btn admin-btn--outline admin-btn--sm"
                  @click="openEditPage(p)"
                >
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-pen"
                  /> Editar
                </button>
                <button
                  type="button"
                  class="admin-btn admin-btn--danger admin-btn--sm"
                  style="margin-left: 6px"
                  @click="onDeletePage(p)"
                >
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-trash"
                  />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <Teleport to="body">
      <div
        v-if="pageModalOpen"
        class="admin-modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Editor de página personalizada"
        @click.self="pageModalOpen = false"
      >
        <div class="admin-modal admin-modal--xl">
          <div class="admin-modal-head">
            <h3>{{ editingPageId ? 'Editar página' : 'Nueva página personalizada' }}</h3>
            <button
              type="button"
              class="admin-btn admin-btn--ghost admin-btn--sm"
              aria-label="Cerrar"
              @click="pageModalOpen = false"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-xmark"
              />
            </button>
          </div>
          <form
            class="admin-modal-body admin-form"
            @submit.prevent="onSavePage"
          >
            <div class="admin-form-row">
              <label>
                Título *
                <input
                  v-model="pageForm.titulo"
                  type="text"
                  required
                  placeholder="Ej. Capacitaciones y Cursos"
                  @input="onPageTitleInput"
                >
              </label>
              <label>
                Slug (/p/...) *
                <input
                  v-model="pageForm.slug"
                  type="text"
                  required
                  placeholder="capacitaciones"
                  @input="slugManual = true"
                >
              </label>
            </div>

            <div class="admin-form-row">
              <label>
                Subtítulo (hero)
                <input
                  v-model="pageForm.subtitulo"
                  type="text"
                >
              </label>
              <label>
                Ícono FontAwesome
                <input
                  v-model="pageForm.icono"
                  type="text"
                  placeholder="fa-file-lines"
                >
              </label>
            </div>

            <div class="admin-form-row">
              <label>
                Etiqueta superior (badge)
                <input
                  v-model="pageForm.badge"
                  type="text"
                  placeholder="Sección"
                >
              </label>
              <label>
                Orden
                <input
                  v-model.number="pageForm.orden"
                  type="number"
                  min="1"
                >
              </label>
            </div>

            <label>
              Meta descripción (SEO)
              <input
                v-model="pageForm.meta_description"
                type="text"
                placeholder="Descripción breve para buscadores..."
              >
            </label>

            <div>
              <div class="field-lbl">
                Contenido de la página
              </div>
              <RichTextEditor
                v-model="pageForm.contenido_html"
                folder="paginas"
                min-height="300px"
              />
            </div>

            <div class="pg-checks">
              <label class="pg-chk">
                <input
                  v-model="pageForm.mostrar_en_menu"
                  type="checkbox"
                >
                <span>Añadir automáticamente al menú de navegación y pie de página</span>
              </label>
              <label class="pg-chk">
                <input
                  v-model="pageForm.activo"
                  type="checkbox"
                >
                <span>Página publicada y accesible</span>
              </label>
            </div>

            <div class="admin-modal-actions">
              <button
                type="button"
                class="admin-btn admin-btn--outline"
                @click="pageModalOpen = false"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="admin-btn"
                :disabled="savingPage"
              >
                <i
                  aria-hidden="true"
                  :class="savingPage ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-floppy-disk'"
                />
                {{ savingPage ? 'Guardando…' : 'Guardar página' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.pg-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.pg-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 16px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text2);
  font-family: var(--font-heading);
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
}

.pg-tab.is-active {
  background: var(--copper-lt);
  border-color: var(--copper-border);
  color: var(--copper);
}

.pg-section-title {
  margin: 8px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--border);
  font-family: var(--font-heading);
  font-size: 0.96rem;
  color: var(--text);
}

.pg-section-title:first-child {
  margin-top: 0;
  padding-top: 0;
  border-top: none;
}

.pg-checks {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pg-chk {
  flex-direction: row !important;
  align-items: center;
  gap: 8px !important;
  text-transform: none !important;
  letter-spacing: normal !important;
  font-weight: 500 !important;
  font-size: 0.86rem !important;
  cursor: pointer;
}

.pg-chk input {
  width: auto;
}

.pg-pill {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
}

.pg-pill.is-ok {
  background: var(--ok-bg);
  color: var(--ok);
}

.pg-pill.is-off {
  background: var(--bg2);
  color: var(--text3);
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

.admin-modal--xl {
  max-width: 920px;
  width: 96vw;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
}

.admin-modal--xl .admin-modal-body {
  overflow-y: auto;
}
</style>
