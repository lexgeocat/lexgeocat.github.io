<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>Normativa</h1>
        <p>Biblioteca jurídica visible en el sitio público.</p>
      </div>
      <div class="admin-page-head__actions">
        <button
          type="button"
          class="admin-btn admin-btn--outline admin-btn--sm"
          @click="taxonomiaModalOpen = true"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-sitemap"
          />
          Taxonomías
        </button>
        <a
          href="/pages/normativa.html"
          target="_blank"
          rel="noopener"
          class="admin-btn admin-btn--outline admin-btn--icon"
          aria-label="Ver página de Normativa"
          data-tooltip="Ver página de Normativa"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-arrow-up-right-from-square"
          />
        </a>
        <button
          type="button"
          class="admin-btn"
          @click="openCreate"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-plus"
          /> Nueva norma
        </button>
      </div>
    </div>

    <p
      v-if="error"
      class="admin-error"
      role="alert"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-triangle-exclamation"
      /> {{ error }}
    </p>

    <div class="admin-card norm-filter-bar">
      <input
        v-model="searchQuery"
        type="search"
        class="admin-filter-search"
        aria-label="Buscar normativa por título, número o palabras clave"
        placeholder="Buscar por título, número o palabras clave…"
      >
      <select
        v-model="filterGrupoId"
        class="admin-filter-select"
        aria-label="Filtrar por grupo"
        @change="onGrupoChange"
      >
        <option value="">
          Todos los grupos
        </option>
        <option
          v-for="g in taxonomia.grupos.value"
          :key="g.id"
          :value="g.id"
        >
          {{ g.numeral }}. {{ g.nombre }}
        </option>
      </select>
      <select
        v-model="filterTipoId"
        class="admin-filter-select"
        aria-label="Filtrar por tipo"
      >
        <option value="">
          Todos los tipos
        </option>
        <option
          v-for="t in filteredTipos"
          :key="t.id"
          :value="t.id"
        >
          {{ t.numero }}. {{ t.nombre }}
        </option>
      </select>
      <select
        v-model="filterEstado"
        class="admin-filter-select"
        aria-label="Filtrar por estado"
      >
        <option value="">
          Todos los estados
        </option>
        <option
          v-for="(lb, v) in ESTADO_LABELS"
          :key="v"
          :value="v"
        >
          {{ lb }}
        </option>
      </select>
      <span class="admin-count">{{ filteredRows.length }} de {{ normas.length }}</span>
    </div>

    <div
      v-if="loading"
      class="admin-loading"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-spinner fa-spin"
      />
    </div>

    <div
      v-else
      class="admin-card"
      style="padding: 0"
    >
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Título</th>
              <th>Tipo</th>
              <th>Estado</th>
              <th>Fecha</th>
              <th>PDF</th>
              <th>Activo</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in filteredRows"
              :key="row.n.id"
            >
              <td>
                <strong>{{ row.n.titulo }}</strong>
                <div
                  v-if="row.n.numero_norma"
                  class="norm-sub"
                >
                  {{ row.n.numero_norma }}
                </div>
              </td>
              <td>
                <span
                  v-if="row.numeral"
                  class="admin-hint"
                  style="margin-right: 6px; display: inline"
                >
                  {{ row.numeral }}
                </span>
                {{ row.tipoNombre }}
              </td>
              <td>
                <span :class="'admin-badge ' + estadoBadgeClass(row.n.estado)">
                  {{ ESTADO_LABELS[row.n.estado] || row.n.estado }}
                </span>
              </td>
              <td>{{ formatDate(row.n.fecha_publicacion) }}</td>
              <td>
                <a
                  v-if="row.n.archivo_url"
                  :href="row.n.archivo_url"
                  target="_blank"
                  rel="noopener"
                  class="admin-link"
                >
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-file-pdf"
                  /> Ver
                </a>
                <span
                  v-else
                  style="color: var(--text3); font-size: 0.78rem"
                >Sin PDF</span>
              </td>
              <td>
                <button
                  type="button"
                  :class="['admin-badge', 'badge-btn', row.n.activo ? 'admin-badge--on' : 'admin-badge--off']"
                  :aria-label="row.n.activo ? 'Ocultar norma' : 'Publicar norma'"
                  :title="row.n.activo ? 'Clic para ocultar' : 'Clic para publicar'"
                  @click="onToggleActivo(row.n)"
                >
                  {{ row.n.activo ? 'Sí' : 'No' }}
                </button>
              </td>
              <td>
                <div style="display: flex; gap: 6px; justify-content: flex-end">
                  <button
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--ghost"
                    aria-label="Editar norma"
                    title="Editar"
                    @click="openEdit(row.n)"
                  >
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-pen"
                    />
                  </button>
                  <button
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--danger"
                    aria-label="Eliminar norma"
                    title="Eliminar"
                    @click="confirmDelete(row.n)"
                  >
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-trash"
                    />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!filteredRows.length">
              <td
                colspan="7"
                class="admin-empty"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-inbox"
                /> Sin normas para este filtro
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div
      v-if="modalOpen"
      class="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      :aria-label="editing ? 'Editar norma' : 'Nueva norma'"
      @click.self="closeModal"
    >
      <div
        ref="modalRef"
        class="admin-modal"
      >
        <div class="admin-modal-head">
          <h3>{{ editing ? 'Editar norma' : 'Nueva norma' }}</h3>
          <button
            type="button"
            class="admin-btn admin-btn--sm admin-btn--ghost"
            aria-label="Cerrar modal"
            @click="closeModal"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-xmark"
            />
          </button>
        </div>
        <div class="admin-modal-body">
          <p
            v-if="formError"
            class="admin-error"
            role="alert"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-triangle-exclamation"
            /> {{ formError }}
          </p>
          <form
            class="admin-form"
            @submit.prevent="save"
          >
            <label>
              Título *
              <input
                v-model="form.titulo"
                required
                placeholder="Ej: Ley N° 247 de Regularización del Derecho Propietario"
              >
            </label>
            <div class="admin-form-row">
              <label>
                Tipo de norma *
                <select
                  v-model="form.tipo_id"
                  required
                >
                  <option value="">
                    — Selecciona un tipo —
                  </option>
                  <optgroup
                    v-for="g in taxonomia.grupos.value"
                    :key="g.id"
                    :label="`${g.numeral}. ${g.nombre}`"
                  >
                    <option
                      v-for="t in (taxonomia.tiposPorGrupo.value[g.id] || [])"
                      :key="t.id"
                      :value="t.id"
                    >
                      {{ t.numero }}. {{ t.nombre }}
                    </option>
                  </optgroup>
                </select>
              </label>
              <label>
                Estado *
                <select
                  v-model="form.estado"
                  required
                >
                  <option
                    v-for="(lb, v) in ESTADO_LABELS"
                    :key="v"
                    :value="v"
                  >
                    {{ lb }}
                  </option>
                </select>
              </label>
            </div>
            <div class="admin-form-row">
              <label>
                Número de norma
                <input
                  v-model="form.numero_norma"
                  placeholder="Ej: Ley N° 247"
                >
              </label>
              <label>
                Palabras clave (separadas por coma)
                <input
                  v-model="keywordsInput"
                  placeholder="propiedad, catastro, urbano"
                >
              </label>
            </div>
            <div class="admin-form-row">
              <label>
                Fecha de promulgación
                <input
                  v-model="form.fecha_promulgacion"
                  type="date"
                >
              </label>
              <label>
                Fecha de publicación
                <input
                  v-model="form.fecha_publicacion"
                  type="date"
                >
              </label>
            </div>
            <p
              v-if="dateError"
              class="admin-error"
              style="margin-bottom: 0"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-triangle-exclamation"
              /> {{ dateError }}
            </p>
            <label>
              Resumen
              <textarea
                v-model="form.resumen"
                placeholder="Breve síntesis del objeto de la norma…"
              />
            </label>

            <div>
              <span class="field-lbl">Documento PDF (Supabase Storage)</span>
              <div class="pdf-box">
                <template v-if="pendingFile">
                  <span class="admin-hint">
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-file-pdf"
                    />
                    Nuevo archivo listo para subir al guardar: <strong>{{ pendingFile.name }}</strong>
                  </span>
                  <button
                    type="button"
                    class="admin-link-btn"
                    @click="clearPendingFile"
                  >
                    Quitar selección
                  </button>
                </template>
                <template v-else-if="form.archivo_url && !pdfMarkedRemoved">
                  <a
                    :href="form.archivo_url"
                    target="_blank"
                    rel="noopener"
                    class="admin-link"
                  >
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-file-pdf"
                    />
                    {{ form.archivo_nombre || 'Ver PDF actual' }}
                  </a>
                  <button
                    type="button"
                    class="admin-link-btn"
                    @click="markPdfRemoved"
                  >
                    Quitar (al guardar)
                  </button>
                </template>
                <template v-else-if="pdfMarkedRemoved">
                  <span
                    class="admin-hint"
                    style="color: var(--adv)"
                  >
                    El PDF actual se eliminará al guardar.
                    <button
                      type="button"
                      class="admin-link-btn"
                      @click="pdfMarkedRemoved = false"
                    >
                      Deshacer
                    </button>
                  </span>
                </template>
                <input
                  ref="pdfInputRef"
                  type="file"
                  accept="application/pdf"
                  style="margin-top: 6px"
                  @change="onPdfSelect"
                >
              </div>
            </div>

            <div>
              <span class="field-lbl">Imagen de portada</span>
              <AdminImageUploader
                v-model="form.imagen_url"
                destino="normativa"
                :resolve-local="resolveNormativaImageUrl"
                label="PNG, JPEG o WebP · Máx. 8 MB."
              />
            </div>

            <label style="flex-direction: row; align-items: center; gap: 8px">
              <input
                v-model="form.activo"
                type="checkbox"
                style="width: auto"
              >
              Activo (visible públicamente)
            </label>

            <div class="admin-modal-actions">
              <button
                type="button"
                class="admin-btn admin-btn--ghost"
                @click="closeModal"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="admin-btn"
                :disabled="saving"
              >
                <i
                  v-if="saving"
                  aria-hidden="true"
                  class="fa-solid fa-spinner fa-spin"
                />
                {{ saving ? 'Guardando…' : 'Guardar' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <NormativaTaxonomiaModal
      :open="taxonomiaModalOpen"
      @close="taxonomiaModalOpen = false"
      @changed="taxonomia.load()"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  deleteNormativa,
  fetchNormativaAdmin,
  removeNormativaPdf,
  toggleNormativaActivo,
  uploadNormativaPdf,
  upsertNormativa,
} from '../../lib/queries'
import { ESTADO_LABELS, formatDate, normalize } from '../../features/normativa/useNormativa'
import { useNormativaTaxonomia } from '../../features/normativa/useNormativaTaxonomia'
import { resolveNormativaImageUrl } from '../../lib/normativaImage'
import type { Normativa } from '../../types/supabase'
import AdminImageUploader from '../components/AdminImageUploader.vue'
import NormativaTaxonomiaModal from '../components/NormativaTaxonomiaModal.vue'
import { useAdminToast } from '../composables/useAdminToast'
import { useConfirmDialog } from '../composables/useConfirmDialog'
import { useFocusTrap } from '../../shared/composables/useFocusTrap'

const { showToast } = useAdminToast()
const { askConfirm } = useConfirmDialog()
const taxonomia = useNormativaTaxonomia()

const normas = ref<Normativa[]>([])
const loading = ref(true)
const error = ref('')
const searchQuery = ref('')
const filterGrupoId = ref('')
const filterTipoId = ref('')
const filterEstado = ref('')
const taxonomiaModalOpen = ref(false)

const modalOpen = ref(false)
const modalRef = ref<HTMLElement | null>(null)
const trap = useFocusTrap(modalRef)
const editing = ref<Normativa | null>(null)
const saving = ref(false)
const formError = ref('')
const keywordsInput = ref('')

const pdfInputRef = ref<HTMLInputElement | null>(null)
const pendingFile = ref<File | null>(null)
const pdfMarkedRemoved = ref(false)

watch(modalOpen, (val) => {
  if (val) trap.activate()
  else trap.deactivate()
})

interface NormForm {
  id?: string
  titulo: string
  tipo_id: string
  estado: string
  numero_norma: string
  fecha_promulgacion: string
  fecha_publicacion: string
  resumen: string
  archivo_url: string | null
  archivo_path: string | null
  archivo_nombre: string | null
  imagen_url: string | null
  activo: boolean
}

const emptyForm = (): NormForm => ({
  titulo: '',
  tipo_id: '',
  estado: 'vigente',
  numero_norma: '',
  fecha_promulgacion: '',
  fecha_publicacion: '',
  resumen: '',
  archivo_url: null,
  archivo_path: null,
  archivo_nombre: null,
  imagen_url: null,
  activo: true,
})

const form = ref<NormForm>(emptyForm())

const dateError = computed(() => {
  if (form.value.fecha_promulgacion && form.value.fecha_publicacion) {
    if (form.value.fecha_publicacion < form.value.fecha_promulgacion) {
      return 'La fecha de publicación no puede ser anterior a la promulgación.'
    }
  }
  return ''
})

const filteredTipos = computed(() => {
  if (!filterGrupoId.value) return taxonomia.tipos.value
  return taxonomia.tiposPorGrupo.value[filterGrupoId.value] ?? []
})

function onGrupoChange() {
  filterTipoId.value = ''
}

function estadoBadgeClass(estado: string): string {
  if (estado === 'vigente') return 'admin-badge--on'
  return 'admin-badge--off'
}

const filteredRows = computed(() => {
  const q = normalize(searchQuery.value.trim())
  const grupoIds = filterGrupoId.value
    ? new Set((taxonomia.tiposPorGrupo.value[filterGrupoId.value] ?? []).map((t) => t.id))
    : null
  return normas.value
    .filter((n) => {
      if (grupoIds && !grupoIds.has(n.tipo_id)) return false
      if (filterTipoId.value && n.tipo_id !== filterTipoId.value) return false
      if (filterEstado.value && n.estado !== filterEstado.value) return false
      if (q) {
        const hay = normalize(
          `${n.titulo} ${n.numero_norma || ''} ${n.resumen || ''} ${(n.palabras_clave || []).join(' ')}`,
        )
        if (!hay.includes(q)) return false
      }
      return true
    })
    .map((n) => ({
      n,
      numeral: taxonomia.grupoDeTipo(n.tipo_id)?.numeral ?? null,
      tipoNombre: taxonomia.nombreTipo(n.tipo_id),
    }))
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [list] = await Promise.all([fetchNormativaAdmin(), taxonomia.load()])
    normas.value = list
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Error al cargar normativa'
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  form.value = emptyForm()
  keywordsInput.value = ''
  pendingFile.value = null
  pdfMarkedRemoved.value = false
  formError.value = ''
  modalOpen.value = true
}

function openEdit(n: Normativa) {
  editing.value = n
  form.value = {
    id: n.id,
    titulo: n.titulo,
    tipo_id: n.tipo_id,
    estado: n.estado,
    numero_norma: n.numero_norma || '',
    fecha_promulgacion: n.fecha_promulgacion || '',
    fecha_publicacion: n.fecha_publicacion || '',
    resumen: n.resumen || '',
    archivo_url: n.archivo_url,
    archivo_path: n.archivo_path,
    archivo_nombre: n.archivo_nombre,
    imagen_url: n.imagen_url,
    activo: n.activo,
  }
  keywordsInput.value = (n.palabras_clave || []).join(', ')
  pendingFile.value = null
  pdfMarkedRemoved.value = false
  formError.value = ''
  modalOpen.value = true
}

function closeModal() {
  modalOpen.value = false
  pendingFile.value = null
  pdfMarkedRemoved.value = false
}

function onPdfSelect(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  if (!f) return
  if (f.type !== 'application/pdf') {
    formError.value = 'Selecciona un archivo PDF válido.'
    input.value = ''
    return
  }
  formError.value = ''
  pendingFile.value = f
  pdfMarkedRemoved.value = false
}

function clearPendingFile() {
  pendingFile.value = null
  if (pdfInputRef.value) pdfInputRef.value.value = ''
}

function markPdfRemoved() {
  pdfMarkedRemoved.value = true
  pendingFile.value = null
  if (pdfInputRef.value) pdfInputRef.value.value = ''
}

async function save() {
  if (!form.value.titulo.trim() || !form.value.tipo_id || !form.value.estado) {
    formError.value = 'Completa título, tipo de norma y estado.'
    return
  }
  if (dateError.value) {
    formError.value = dateError.value
    return
  }

  saving.value = true
  formError.value = ''
  const previousPdfPath = editing.value?.archivo_path || null
  let uploadedPdf: Awaited<ReturnType<typeof uploadNormativaPdf>> | null = null

  try {
    const palabras_clave = keywordsInput.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    if (pendingFile.value) {
      const folderKey = editing.value?.id || 'norma-' + Date.now()
      uploadedPdf = await uploadNormativaPdf(pendingFile.value, folderKey)
    }

    const finalArchivoUrl = pdfMarkedRemoved.value
      ? null
      : (uploadedPdf?.url ?? form.value.archivo_url ?? null)
    const finalArchivoPath = pdfMarkedRemoved.value
      ? null
      : (uploadedPdf?.path ?? form.value.archivo_path ?? null)
    const finalArchivoNombre = pdfMarkedRemoved.value
      ? null
      : (uploadedPdf?.nombre ?? form.value.archivo_nombre ?? null)

    await upsertNormativa({
      id: editing.value?.id,
      titulo: form.value.titulo.trim(),
      tipo_id: form.value.tipo_id,
      estado: form.value.estado,
      numero_norma: form.value.numero_norma.trim() || null,
      fecha_promulgacion: form.value.fecha_promulgacion || null,
      fecha_publicacion: form.value.fecha_publicacion || null,
      resumen: form.value.resumen.trim() || null,
      palabras_clave,
      activo: form.value.activo,
      archivo_url: finalArchivoUrl,
      archivo_path: finalArchivoPath,
      archivo_nombre: finalArchivoNombre,
      imagen_url: form.value.imagen_url || null,
    })

    // Borrar el PDF anterior en Storage solo DESPUÉS de guardar exitosamente en BD
    if (previousPdfPath && (pdfMarkedRemoved.value || (uploadedPdf && uploadedPdf.path !== previousPdfPath))) {
      await removeNormativaPdf(previousPdfPath).catch(() => {})
    }

    showToast(editing.value ? 'Norma actualizada' : 'Norma creada')
    closeModal()
    await load()
  } catch (e) {
    // Si subimos un PDF nuevo y falló el upsert, limpiar el recién subido
    if (uploadedPdf?.path) {
      await removeNormativaPdf(uploadedPdf.path).catch(() => {})
    }
    formError.value = e instanceof Error ? e.message : 'Error al guardar la norma'
  } finally {
    saving.value = false
  }
}

async function onToggleActivo(n: Normativa) {
  try {
    await toggleNormativaActivo(n.id, !n.activo)
    n.activo = !n.activo
    showToast(n.activo ? 'Norma publicada' : 'Norma ocultada')
  } catch (e) {
    showToast(e instanceof Error ? e.message : 'Error al cambiar estado', 'error')
  }
}

async function confirmDelete(n: Normativa) {
  const ok = await askConfirm({
    title: 'Eliminar norma',
    message: `¿Eliminar "${n.titulo}"? También se borrará su PDF adjunto si existe.`,
    confirmText: 'Eliminar',
  })
  if (!ok) return
  try {
    await deleteNormativa(n.id, n.archivo_path)
    normas.value = normas.value.filter((x) => x.id !== n.id)
    showToast('Norma eliminada')
  } catch (e) {
    showToast(e instanceof Error ? e.message : 'Error al eliminar', 'error')
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && modalOpen.value) closeModal()
}

onMounted(() => {
  document.addEventListener('keydown', onKeyDown)
  load()
})

onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown)
  trap.deactivate()
})
</script>

<style scoped>
.norm-filter-bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.admin-filter-search {
  flex: 1 1 220px;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 0.85rem;
  background: var(--bg2);
  color: var(--text);
}
.norm-sub { font-family: var(--font-mono); font-size: 0.7rem; color: var(--text3); }
.badge-btn { border: 0; cursor: pointer; }
.field-lbl { display: block; font-family: var(--font-heading); font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text2); margin-bottom: 6px; }
.pdf-box { padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg2); display: flex; flex-direction: column; gap: 6px; }
</style>
