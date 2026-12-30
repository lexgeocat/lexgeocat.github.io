<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>Cotizaciones</h1>
        <p>Solicitudes generadas por el simulador del sitio público.</p>
      </div>
      <div class="admin-page-head__actions">
        <button
          type="button"
          class="admin-btn admin-btn--outline admin-btn--sm"
          :disabled="!filtered.length"
          @click="exportCsv"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-download"
          />
          Exportar CSV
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

    <div class="admin-card cot-filters">
      <div class="cot-search">
        <i
          aria-hidden="true"
          class="fa-solid fa-magnifying-glass"
        />
        <input
          v-model="searchQuery"
          type="search"
          aria-label="Buscar cotizaciones"
          placeholder="Buscar por servicio, área o nota..."
        >
      </div>
      <select
        v-model="filterContactado"
        class="admin-filter-select"
        aria-label="Filtrar por estado de contacto"
      >
        <option value="">
          Todos los estados
        </option>
        <option value="no">
          Pendientes
        </option>
        <option value="si">
          Contactadas
        </option>
      </select>
      <select
        v-model="filterArea"
        class="admin-filter-select"
        aria-label="Filtrar por área"
      >
        <option value="">
          Todas las áreas
        </option>
        <option
          v-for="a in areasDisponibles"
          :key="a"
          :value="a"
        >
          {{ a }}
        </option>
      </select>
      <input
        v-model="filterDesde"
        type="date"
        class="admin-filter-select"
        aria-label="Fecha desde"
        title="Desde"
      >
      <input
        v-model="filterHasta"
        type="date"
        class="admin-filter-select"
        aria-label="Fecha hasta"
        title="Hasta"
      >
      <span class="admin-count">{{ filtered.length }} de {{ cotizaciones.length }}</span>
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
              <th>Fecha</th>
              <th>Servicio</th>
              <th>Área</th>
              <th>Rango</th>
              <th>Nota</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="c in filtered"
              :key="c.id"
            >
              <td style="white-space: nowrap">
                {{ formatDateTime(c.created_at) }}
              </td>
              <td>
                <strong>{{ serviceLabel(c.servicio_id) }}</strong>
                <div class="mono-sub">
                  {{ c.servicio_id }}
                </div>
              </td>
              <td><span class="badge-area">{{ c.area }}</span></td>
              <td class="mono">
                Bs {{ Number(c.rango_min || 0).toLocaleString('es-BO') }} –
                {{ Number(c.rango_max || 0).toLocaleString('es-BO') }}
              </td>
              <td
                style="max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap"
                :title="c.nota || ''"
              >
                {{ c.nota || '—' }}
              </td>
              <td>
                <button
                  type="button"
                  :class="['admin-badge', 'badge-btn', c.contactado ? 'admin-badge--on' : 'admin-badge--off']"
                  :title="c.contactado ? 'Marcar como pendiente' : 'Marcar como contactado'"
                  :aria-label="c.contactado ? 'Marcar como pendiente' : 'Marcar como contactado'"
                  @click="toggleContactado(c)"
                >
                  {{ c.contactado ? 'Contactado' : 'Pendiente' }}
                </button>
              </td>
              <td>
                <div style="display: flex; gap: 6px; justify-content: flex-end">
                  <button
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--ghost"
                    aria-label="Ver detalles de cotización"
                    title="Ver detalles"
                    @click="openDetail(c)"
                  >
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-eye"
                    />
                  </button>
                  <button
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--danger"
                    aria-label="Eliminar cotización"
                    title="Eliminar"
                    @click="confirmDelete(c)"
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
                /> Sin cotizaciones para este filtro
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div
      v-if="detail"
      class="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      :aria-label="`Detalle de cotización ${serviceLabel(detail.servicio_id)}`"
      @click.self="detail = null"
    >
      <div
        ref="detailModalRef"
        class="admin-modal"
      >
        <div class="admin-modal-head">
          <h3>Cotización · {{ serviceLabel(detail.servicio_id) }}</h3>
          <button
            type="button"
            class="admin-btn admin-btn--sm admin-btn--ghost"
            aria-label="Cerrar detalle"
            @click="detail = null"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-xmark"
            />
          </button>
        </div>
        <div class="admin-modal-body">
          <dl class="detail-list">
            <dt>Servicio (ID)</dt><dd><code>{{ detail.servicio_id }}</code></dd>
            <dt>Área</dt>
            <dd style="text-transform: capitalize">
              {{ detail.area }}
            </dd>
            <dt>Fecha</dt><dd>{{ formatDateTime(detail.created_at) }}</dd>
            <dt>Rango estimado</dt>
            <dd>
              Bs {{ Number(detail.rango_min || 0).toLocaleString('es-BO') }} –
              {{ Number(detail.rango_max || 0).toLocaleString('es-BO') }}
            </dd>
            <dt>Multiplicador</dt><dd>×{{ Number(detail.multiplicador_aplicado || 1).toFixed(2) }}</dd>
            <dt>Extra aplicado</dt><dd>Bs {{ Number(detail.extra_aplicado || 0).toLocaleString('es-BO') }}</dd>
            <dt>Nota del cliente</dt><dd>{{ detail.nota || '—' }}</dd>
          </dl>

          <div
            v-if="detailEntries.length"
            class="detail-kv-wrap"
          >
            <h4>Parámetros seleccionados</h4>
            <table class="detail-kv">
              <tbody>
                <tr
                  v-for="[k, v] in detailEntries"
                  :key="k"
                >
                  <th>{{ k }}</th>
                  <td>{{ v }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <label
            class="admin-form"
            style="margin-top: 14px"
          >
            Nota de seguimiento interna
            <textarea
              v-model="seguimientoDraft"
              placeholder="Anotaciones internas sobre el contacto…"
            />
          </label>

          <div
            class="admin-modal-actions"
            style="justify-content: space-between"
          >
            <label style="display: flex; align-items: center; gap: 8px; font-size: 0.85rem; color: var(--text2)">
              <input
                v-model="contactadoDraft"
                type="checkbox"
                style="width: auto"
              >
              Marcado como contactado
            </label>
            <button
              type="button"
              class="admin-btn"
              :disabled="savingDetail"
              @click="saveDetail"
            >
              <i
                v-if="savingDetail"
                aria-hidden="true"
                class="fa-solid fa-spinner fa-spin"
              />
              Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  fetchCotizacionesAdmin,
  fetchServiciosAdmin,
  setCotizacionContactado,
  deleteCotizacion,
} from '../../lib/queries'
import type { Cotizacion } from '../../types/supabase'
import { useAdminToast } from '../composables/useAdminToast'
import { useConfirmDialog } from '../composables/useConfirmDialog'
import { useFocusTrap } from '../../shared/composables/useFocusTrap'

const emit = defineEmits<{
  'cotizaciones-changed': []
}>()

const { showToast } = useAdminToast()
const { askConfirm } = useConfirmDialog()

const cotizaciones = ref<Cotizacion[]>([])
const servicioLabels = ref<Record<string, string>>({})
const loading = ref(true)
const error = ref('')
const searchQuery = ref('')
const filterContactado = ref('')
const filterArea = ref('')
const filterDesde = ref('')
const filterHasta = ref('')

const detail = ref<Cotizacion | null>(null)
const detailModalRef = ref<HTMLElement | null>(null)
const trap = useFocusTrap(detailModalRef)
const contactadoDraft = ref(false)
const seguimientoDraft = ref('')
const savingDetail = ref(false)

watch(detail, (val) => {
  if (val) trap.activate()
  else trap.deactivate()
})

const areasDisponibles = computed(() =>
  [...new Set(cotizaciones.value.map((c) => c.area).filter(Boolean))].sort(),
)

function serviceLabel(id: string): string {
  return servicioLabels.value[id] || id
}

function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

const filtered = computed(() => {
  const q = normalize(searchQuery.value.trim())
  return cotizaciones.value.filter((c) => {
    if (filterContactado.value === 'si' && !c.contactado) return false
    if (filterContactado.value === 'no' && c.contactado) return false
    if (filterArea.value && c.area !== filterArea.value) return false
    if (filterDesde.value && c.created_at.slice(0, 10) < filterDesde.value) return false
    if (filterHasta.value && c.created_at.slice(0, 10) > filterHasta.value) return false
    if (q) {
      const hay = normalize(
        `${c.servicio_id} ${serviceLabel(c.servicio_id)} ${c.area} ${c.nota || ''} ${c.nota_seguimiento || ''}`,
      )
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const detailEntries = computed<[string, string][]>(() => {
  const raw = detail.value?.detalles
  if (!raw || typeof raw !== 'object') return []
  return Object.entries(raw).map(([k, v]) => [
    k,
    Array.isArray(v) ? v.join(', ') : String(v ?? '—'),
  ])
})

function formatDateTime(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('es-BO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function escapeCsvCell(val: unknown): string {
  let s = String(val ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function exportCsv() {
  const cols = [
    'fecha',
    'servicio_id',
    'servicio_nombre',
    'area',
    'rango_min',
    'rango_max',
    'multiplicador',
    'extra',
    'contactado',
    'nota',
    'nota_seguimiento',
    'detalles',
  ]
  const lines = [cols.join(',')]
  for (const c of filtered.value) {
    lines.push(
      [
        c.created_at,
        c.servicio_id,
        serviceLabel(c.servicio_id),
        c.area,
        c.rango_min ?? '',
        c.rango_max ?? '',
        c.multiplicador_aplicado,
        c.extra_aplicado,
        c.contactado ? 'SI' : 'NO',
        c.nota || '',
        c.nota_seguimiento || '',
        JSON.stringify(c.detalles ?? {}),
      ]
        .map(escapeCsvCell)
        .join(','),
    )
  }
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `lexgeocat-cotizaciones-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
  showToast('CSV exportado')
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [cotRows, svcRows] = await Promise.all([
      fetchCotizacionesAdmin(500),
      fetchServiciosAdmin().catch(() => []),
    ])
    cotizaciones.value = cotRows
    const map: Record<string, string> = {}
    svcRows.forEach((s) => {
      map[s.id] = s.label
    })
    servicioLabels.value = map
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Error al cargar cotizaciones'
  } finally {
    loading.value = false
  }
}

function openDetail(c: Cotizacion) {
  detail.value = c
  contactadoDraft.value = c.contactado
  seguimientoDraft.value = c.nota_seguimiento || ''
}

async function toggleContactado(c: Cotizacion) {
  const next = !c.contactado
  try {
    await setCotizacionContactado(c.id, next)
    c.contactado = next
    emit('cotizaciones-changed')
    showToast(next ? 'Marcada como contactada' : 'Marcada como pendiente')
  } catch (e) {
    showToast(e instanceof Error ? e.message : 'Error al actualizar estado', 'error')
  }
}

async function saveDetail() {
  if (!detail.value) return
  savingDetail.value = true
  try {
    await setCotizacionContactado(detail.value.id, contactadoDraft.value, seguimientoDraft.value)
    const idx = cotizaciones.value.findIndex((c) => c.id === detail.value!.id)
    if (idx >= 0) {
      cotizaciones.value[idx]!.contactado = contactadoDraft.value
      cotizaciones.value[idx]!.nota_seguimiento = seguimientoDraft.value
    }
    emit('cotizaciones-changed')
    showToast('Cotización actualizada')
    detail.value = null
  } catch (e) {
    showToast(e instanceof Error ? e.message : 'Error al guardar', 'error')
  } finally {
    savingDetail.value = false
  }
}

async function confirmDelete(c: Cotizacion) {
  const ok = await askConfirm({
    title: 'Eliminar cotización',
    message: `¿Eliminar la cotización de "${serviceLabel(c.servicio_id)}"? Esta acción no se puede deshacer.`,
    confirmText: 'Eliminar',
  })
  if (!ok) return
  try {
    await deleteCotizacion(c.id)
    cotizaciones.value = cotizaciones.value.filter((x) => x.id !== c.id)
    emit('cotizaciones-changed')
    showToast('Cotización eliminada')
  } catch (e) {
    showToast(e instanceof Error ? e.message : 'Error al eliminar', 'error')
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && detail.value) detail.value = null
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
.cot-filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.cot-search {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 220px;
  padding: 7px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg2);
}

.cot-search i { color: var(--text3); font-size: 0.85rem; }
.cot-search input {
  border: 0;
  background: transparent;
  color: var(--text);
  font-size: 0.85rem;
  width: 100%;
  outline: none;
}

.mono { font-family: var(--font-mono); font-size: 0.8rem; }
.mono-sub { font-family: var(--font-mono); font-size: 0.7rem; color: var(--text3); }
.badge-area { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 0.72rem; background: var(--copper-lt); color: var(--copper); text-transform: capitalize; }
.badge-btn { border: 0; cursor: pointer; }
.detail-list { display: grid; grid-template-columns: 140px 1fr; gap: 8px 14px; font-size: 0.85rem; }
.detail-list dt { color: var(--text3); font-weight: 600; }
.detail-list dd { color: var(--text); }
.detail-kv-wrap { margin-top: 16px; }
.detail-kv-wrap h4 { font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text3); margin-bottom: 8px; }
.detail-kv { width: 100%; border-collapse: collapse; font-size: 0.83rem; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
.detail-kv th, .detail-kv td { padding: 8px 12px; border-bottom: 1px solid var(--border); text-align: left; }
.detail-kv th { width: 38%; background: var(--bg2); color: var(--text2); font-weight: 600; }
.detail-kv tr:last-child th, .detail-kv tr:last-child td { border-bottom: 0; }
</style>
