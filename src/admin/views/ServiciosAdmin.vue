<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>Servicios</h1>
        <p>Catálogo de servicios mostrado en la página pública.</p>
      </div>
      <div class="admin-page-head__actions">
        <a
          href="/pages/servicios.html"
          target="_blank"
          rel="noopener"
          class="admin-btn admin-btn--outline admin-btn--icon"
          aria-label="Ver página de Servicios"
          data-tooltip="Ver página de Servicios"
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
          /> Nuevo servicio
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

    <div class="admin-card servicios-filter-bar">
      <select
        v-model="filterArea"
        class="admin-filter-select"
        aria-label="Filtrar por área"
      >
        <option value="">
          Todas las áreas
        </option>
        <option
          v-for="a in AREA_KEYS"
          :key="a"
          :value="a"
        >
          {{ a }}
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
        <option value="on">
          Activos
        </option>
        <option value="off">
          Inactivos
        </option>
      </select>
      <input
        v-model="search"
        type="search"
        aria-label="Buscar servicio por nombre, ID o categoría"
        placeholder="Buscar por nombre, ID o categoría…"
        class="admin-filter-search"
      >
      <span class="admin-count">{{ filtered.length }} de {{ servicios.length }}</span>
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
      class="admin-card servicios-table-card"
    >
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Servicio</th>
              <th>Área</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Orden</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="s in filtered"
              :key="s.id"
            >
              <td>
                <div class="svc-cell">
                  <img
                    v-if="thumbFor(s.img_url)"
                    :src="thumbFor(s.img_url)!"
                    alt=""
                    aria-hidden="true"
                    class="svc-cell__thumb"
                  >
                  <div
                    v-else
                    class="svc-cell__thumb svc-cell__thumb--empty"
                    aria-hidden="true"
                  >
                    <i class="fa-solid fa-image" />
                  </div>
                  <div>
                    <strong>{{ s.label }}</strong>
                    <div class="svc-cell__id">
                      {{ s.id }}
                    </div>
                  </div>
                </div>
              </td>
              <td><span class="badge-area">{{ s.area }}</span></td>
              <td>{{ s.categoria }}</td>
              <td class="mono">
                Bs {{ Number(s.precio_min).toLocaleString('es-BO') }} –
                {{ Number(s.precio_max).toLocaleString('es-BO') }}
              </td>
              <td>{{ s.orden }}</td>
              <td>
                <button
                  type="button"
                  :class="['admin-badge', 'badge-btn', s.activo ? 'admin-badge--on' : 'admin-badge--off']"
                  :aria-label="s.activo ? 'Desactivar servicio' : 'Activar servicio'"
                  :title="s.activo ? 'Clic para desactivar' : 'Clic para activar'"
                  @click="onToggleActivo(s)"
                >
                  {{ s.activo ? 'Activo' : 'Inactivo' }}
                </button>
              </td>
              <td>
                <div class="servicios-row-actions">
                  <button
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--ghost"
                    aria-label="Editar servicio"
                    title="Editar"
                    @click="openEdit(s)"
                  >
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-pen"
                    />
                  </button>
                  <button
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--danger"
                    aria-label="Eliminar servicio"
                    title="Eliminar"
                    @click="confirmDelete(s)"
                  >
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-trash"
                    />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!filtered.length">
              <td
                colspan="7"
                class="admin-empty"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-inbox"
                />
                Sin servicios para este filtro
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
      :aria-label="editing ? 'Editar servicio' : 'Nuevo servicio'"
      @click.self="closeModal"
    >
      <div
        ref="modalRef"
        class="admin-modal"
      >
        <div class="admin-modal-head">
          <h3>{{ editing ? 'Editar servicio' : 'Nuevo servicio' }}</h3>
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
            <div class="admin-form-row">
              <label>
                ID (slug) *
                <input
                  v-model="form.id"
                  :disabled="!!editing"
                  required
                  placeholder="ej: usucapion_decenal"
                >
              </label>
              <label>
                Área *
                <select
                  v-model="form.area"
                  required
                >
                  <option
                    v-for="a in AREA_KEYS"
                    :key="a"
                    :value="a"
                  >
                    {{ a }}
                  </option>
                </select>
              </label>
            </div>
            <label>
              Nombre visible (label) *
              <input
                v-model="form.label"
                required
                placeholder="Nombre del servicio"
              >
            </label>
            <div class="admin-form-row">
              <label>
                Categoría *
                <input
                  v-model="form.categoria"
                  required
                  placeholder="ej: Derecho Civil"
                >
              </label>
              <label>
                Unidad (unit_label)
                <input
                  v-model="form.unit_label"
                  placeholder="ej: por hectárea, por predio"
                >
              </label>
            </div>
            <label>
              Descripción
              <textarea
                v-model="form.descripcion"
                placeholder="Describe brevemente el alcance del servicio…"
              />
            </label>
            <label>
              Etiquetas (separadas por coma)
              <input
                v-model="tagsInput"
                placeholder="ej: GNSS, Catastro, Urbano"
              >
            </label>
            <div>
              <span class="field-lbl">Imagen de portada</span>
              <AdminImageUploader
                v-model="form.img_url"
                destino="servicios"
                :resolve-local="resolveServicioImageUrl"
                label="PNG, JPEG o WebP · Máx. 8 MB."
              />
            </div>
            <div class="admin-form-row">
              <label>
                Precio mínimo (Bs) *
                <input
                  v-model.number="form.precio_min"
                  type="number"
                  min="0"
                  required
                >
              </label>
              <label>
                Precio máximo (Bs) *
                <input
                  v-model.number="form.precio_max"
                  type="number"
                  min="0"
                  required
                >
              </label>
            </div>
            <div class="admin-form-row">
              <label>
                Tiempo mínimo
                <input
                  v-model="form.tiempo_min"
                  placeholder="ej: 2 semanas"
                >
              </label>
              <label>
                Tiempo máximo
                <input
                  v-model="form.tiempo_max"
                  placeholder="ej: 3 meses"
                >
              </label>
            </div>
            <div class="admin-form-row">
              <label>
                Complejidad
                <input
                  v-model="form.complejidad"
                  placeholder="ej: Alta"
                >
              </label>
              <label>
                Orden
                <input
                  v-model.number="form.orden"
                  type="number"
                >
              </label>
            </div>
            <label>
              Tipo de detalle (factores del cotizador)
              <select v-model="form.details_type">
                <option value="general">
                  general (por defecto)
                </option>
                <option
                  v-for="f in factoresOptions"
                  :key="f.id"
                  :value="f.id"
                >
                  {{ f.id }} — {{ f.etiqueta }}
                </option>
              </select>
            </label>
            <label class="servicios-check-label">
              <input
                v-model="form.activo"
                type="checkbox"
                class="servicios-check-input"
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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  fetchFactoresPrecioAdmin,
  fetchServiciosAdmin,
  upsertServicio,
  deleteServicio,
  toggleServicioActivo,
} from '../../lib/queries'
import { AREA_KEYS } from '../../features/servicios/useServiciosCatalog'
import { resolveServicioImageUrl } from '../../lib/servicioImage'
import { toDirectImageUrl } from '../../shared/utils/image'
import type { FactorPrecio, Servicio } from '../../types/supabase'
import AdminImageUploader from '../components/AdminImageUploader.vue'
import { useAdminToast } from '../composables/useAdminToast'
import { useConfirmDialog } from '../composables/useConfirmDialog'
import { useFocusTrap } from '../../shared/composables/useFocusTrap'

const { showToast } = useAdminToast()
const { askConfirm } = useConfirmDialog()

const servicios = ref<Servicio[]>([])
const factores = ref<FactorPrecio[]>([])
const loading = ref(true)
const error = ref('')
const filterArea = ref('')
const filterEstado = ref('')
const search = ref('')

const modalOpen = ref(false)
const modalRef = ref<HTMLElement | null>(null)
const trap = useFocusTrap(modalRef)
const editing = ref<Servicio | null>(null)
const saving = ref(false)
const formError = ref('')
const tagsInput = ref('')

watch(modalOpen, (val) => {
  if (val) trap.activate()
  else trap.deactivate()
})

const factoresOptions = computed(() =>
  factores.value.filter((f) => f.id !== 'general'),
)

interface ServicioForm {
  id: string
  area: string
  label: string
  categoria: string
  descripcion: string | null
  img_url: string | null
  precio_min: number
  precio_max: number
  tiempo_min: string | null
  tiempo_max: string | null
  complejidad: string | null
  details_type: string
  unit_label: string | null
  orden: number
  activo: boolean
}

const emptyForm = (): ServicioForm => ({
  id: '',
  area: 'derecho',
  label: '',
  categoria: '',
  descripcion: '',
  img_url: null,
  precio_min: 0,
  precio_max: 0,
  tiempo_min: '',
  tiempo_max: '',
  complejidad: '',
  details_type: 'general',
  unit_label: '',
  orden: 0,
  activo: true,
})

const form = ref<ServicioForm>(emptyForm())

function thumbFor(raw: string | null | undefined): string | null {
  if (!raw) return null
  const local = resolveServicioImageUrl(raw)
  if (local) return local
  if (/^https?:\/\//i.test(raw) || raw.startsWith('/')) return toDirectImageUrl(raw) || raw
  return null
}

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return servicios.value.filter((s) => {
    if (filterArea.value && s.area !== filterArea.value) return false
    if (filterEstado.value === 'on' && !s.activo) return false
    if (filterEstado.value === 'off' && s.activo) return false
    if (q) {
      const hay = `${s.id} ${s.label} ${s.categoria} ${(s.tags || []).join(' ')}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [sv, fp] = await Promise.all([
      fetchServiciosAdmin(),
      fetchFactoresPrecioAdmin().catch(() => [] as FactorPrecio[]),
    ])
    servicios.value = sv
    factores.value = fp
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Error al cargar servicios'
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  const nextOrden =
    Math.max(0, ...servicios.value.filter((s) => s.area === 'derecho').map((s) => s.orden)) + 1
  form.value = { ...emptyForm(), orden: nextOrden }
  tagsInput.value = ''
  formError.value = ''
  modalOpen.value = true
}

function openEdit(s: Servicio) {
  editing.value = s
  form.value = {
    id: s.id,
    area: s.area,
    label: s.label,
    categoria: s.categoria,
    descripcion: s.descripcion || '',
    img_url: s.img_url || null,
    precio_min: Number(s.precio_min) || 0,
    precio_max: Number(s.precio_max) || 0,
    tiempo_min: s.tiempo_min || '',
    tiempo_max: s.tiempo_max || '',
    complejidad: s.complejidad || '',
    details_type: s.details_type || 'general',
    unit_label: s.unit_label || '',
    orden: s.orden,
    activo: s.activo,
  }
  tagsInput.value = (s.tags || []).join(', ')
  formError.value = ''
  modalOpen.value = true
}

function closeModal() {
  modalOpen.value = false
}

async function save() {
  const id = form.value.id.trim()
  const label = form.value.label.trim()
  const categoria = form.value.categoria.trim()
  const precioMin = Number(form.value.precio_min) || 0
  const precioMax = Number(form.value.precio_max) || 0
  const orden = Number(form.value.orden) || 0

  if (!id || !form.value.area || !label || !categoria) {
    formError.value = 'Completa los campos obligatorios (ID, área, nombre y categoría).'
    return
  }
  if (precioMin < 0 || precioMax < 0 || precioMax < precioMin) {
    formError.value = 'El precio máximo debe ser mayor o igual al precio mínimo.'
    return
  }
  const conflict = servicios.value.find(
    (s) => s.area === form.value.area && s.orden === orden && s.id !== editing.value?.id,
  )
  if (conflict) {
    formError.value = `Ya existe el servicio "${conflict.label}" con el orden ${orden} en el área "${form.value.area}". Usa otro número de orden.`
    return
  }

  saving.value = true
  formError.value = ''
  try {
    const tags = tagsInput.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    await upsertServicio({
      id,
      area: form.value.area,
      label,
      categoria,
      descripcion: form.value.descripcion?.trim() || null,
      tags,
      img_url: form.value.img_url || null,
      precio_min: precioMin,
      precio_max: precioMax,
      tiempo_min: form.value.tiempo_min?.trim() || null,
      tiempo_max: form.value.tiempo_max?.trim() || null,
      complejidad: form.value.complejidad?.trim() || null,
      details_type: (form.value.details_type || 'general').trim(),
      unit_label: form.value.unit_label?.trim() || null,
      orden,
      activo: form.value.activo,
    })
    showToast(editing.value ? 'Servicio actualizado' : 'Servicio creado')
    modalOpen.value = false
    await load()
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Error al guardar el servicio'
  } finally {
    saving.value = false
  }
}

async function onToggleActivo(s: Servicio) {
  try {
    await toggleServicioActivo(s.id, !s.activo)
    s.activo = !s.activo
    showToast(s.activo ? 'Servicio activado' : 'Servicio desactivado')
  } catch (e) {
    showToast(e instanceof Error ? e.message : 'Error al cambiar estado', 'error')
  }
}

async function confirmDelete(s: Servicio) {
  const ok = await askConfirm({
    title: 'Eliminar servicio',
    message: `¿Eliminar "${s.label}" del catálogo? Esta acción no se puede deshacer.`,
    confirmText: 'Eliminar',
  })
  if (!ok) return
  try {
    await deleteServicio(s.id)
    servicios.value = servicios.value.filter((x) => x.id !== s.id)
    showToast('Servicio eliminado')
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
.servicios-filter-bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.admin-filter-search {
  flex: 1 1 220px;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 0.85rem;
  background: var(--bg2);
  color: var(--text);
}
.servicios-table-card { padding: 0; }
.servicios-row-actions { display: flex; gap: 6px; justify-content: flex-end; }
.servicios-check-label { flex-direction: row !important; align-items: center; gap: 8px; }
.servicios-check-input { width: auto !important; }
.badge-area { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 0.72rem; background: var(--copper-lt); color: var(--copper); text-transform: capitalize; }
.badge-btn { border: 0; cursor: pointer; }
.mono { font-family: var(--font-mono); font-size: 0.8rem; }
.field-lbl { display: block; font-family: var(--font-heading); font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text2); margin-bottom: 6px; }
.svc-cell { display: flex; align-items: center; gap: 10px; }
.svc-cell__thumb { width: 38px; height: 38px; border-radius: 6px; object-fit: cover; border: 1px solid var(--border); flex-shrink: 0; }
.svc-cell__thumb--empty { display: grid; place-items: center; background: var(--bg2); color: var(--text3); font-size: 0.85rem; }
.svc-cell__id { font-family: var(--font-mono); font-size: 0.7rem; color: var(--text3); }
</style>
