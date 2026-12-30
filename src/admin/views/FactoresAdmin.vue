<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>Factores de Precio</h1>
        <p>Parámetros que alimentan el simulador de cotización.</p>
      </div>
      <div class="admin-page-head__actions">
        <a
          href="/pages/servicios.html"
          target="_blank"
          rel="noopener"
          class="admin-btn admin-btn--outline admin-btn--icon"
          aria-label="Ver simulador de cotización"
          data-tooltip="Ver simulador de cotización"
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
          /> Nuevo factor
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
              <th>ID</th>
              <th>Etiqueta</th>
              <th>Descripción</th>
              <th>Parámetros</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="f in factores"
              :key="f.id"
            >
              <td class="mono">
                {{ f.id }}
              </td>
              <td><strong>{{ f.etiqueta }}</strong></td>
              <td style="max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">
                {{ f.descripcion || '—' }}
              </td>
              <td>{{ (f.parametros || []).map((p) => p.label || p.key).join(', ') || '—' }}</td>
              <td>
                <span :class="['admin-badge', f.activo ? 'admin-badge--on' : 'admin-badge--off']">
                  {{ f.activo ? 'Activo' : 'Inactivo' }}
                </span>
              </td>
              <td>
                <div style="display: flex; gap: 6px; justify-content: flex-end">
                  <button
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--ghost"
                    aria-label="Editar factor"
                    title="Editar"
                    @click="openEdit(f)"
                  >
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-pen"
                    />
                  </button>
                  <button
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--outline"
                    :aria-label="f.activo ? 'Desactivar factor' : 'Activar factor'"
                    :title="f.activo ? 'Desactivar' : 'Activar'"
                    @click="onToggleActivo(f)"
                  >
                    <i
                      aria-hidden="true"
                      :class="'fa-solid ' + (f.activo ? 'fa-eye-slash' : 'fa-eye')"
                    />
                  </button>
                  <button
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--danger"
                    aria-label="Eliminar factor"
                    title="Eliminar"
                    @click="confirmDelete(f)"
                  >
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-trash"
                    />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!factores.length">
              <td
                colspan="6"
                class="admin-empty"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-inbox"
                /> Sin factores registrados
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
      :aria-label="editing ? 'Editar factor de precio' : 'Nuevo factor de precio'"
      @click.self="closeModal"
    >
      <div
        ref="modalRef"
        class="admin-modal"
        style="max-width: 780px"
      >
        <div class="admin-modal-head">
          <h3>{{ editing ? 'Editar factor' : 'Nuevo factor' }}</h3>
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
                ID
                <input
                  v-model="form.id"
                  :disabled="!!editing"
                  required
                  placeholder="ej: topo_area"
                >
              </label>
              <label>
                Etiqueta
                <input
                  v-model="form.etiqueta"
                  required
                  placeholder="ej: Topografía por Área"
                >
              </label>
            </div>
            <label>
              Descripción
              <textarea
                v-model="form.descripcion"
                style="min-height: 62px"
              />
            </label>

            <div class="fp-tabs">
              <button
                type="button"
                :class="['fp-tab', { active: editorTab === 'visual' }]"
                @click="switchTab('visual')"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-list-check"
                /> Editor visual ({{ paramsList.length }})
              </button>
              <button
                type="button"
                :class="['fp-tab', { active: editorTab === 'json' }]"
                @click="switchTab('json')"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-code"
                /> JSON avanzado
              </button>
            </div>

            <div
              v-if="editorTab === 'visual'"
              class="fp-visual"
            >
              <div
                v-for="(p, pi) in paramsList"
                :key="pi"
                class="fp-param-card"
              >
                <div class="fp-param-head">
                  <strong>Parámetro #{{ pi + 1 }}</strong>
                  <button
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--ghost"
                    aria-label="Quitar parámetro"
                    @click="paramsList.splice(pi, 1)"
                  >
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-trash"
                    />
                  </button>
                </div>
                <div class="admin-form-row">
                  <label>
                    Clave (key)
                    <input
                      v-model="p.key"
                      placeholder="ej: alcance"
                    >
                  </label>
                  <label>
                    Etiqueta visible
                    <input
                      v-model="p.label"
                      placeholder="ej: Alcance del estudio"
                    >
                  </label>
                </div>
                <div class="admin-form-row">
                  <label>
                    Tipo de control
                    <select v-model="p.tipo">
                      <option value="chips">
                        Selección única (chips)
                      </option>
                      <option value="chips_multi">
                        Selección múltiple (chips_multi)
                      </option>
                      <option value="number">
                        Numérico (number)
                      </option>
                    </select>
                  </label>
                  <label style="flex-direction: row; align-items: center; gap: 8px; align-self: end; padding-bottom: 10px">
                    <input
                      v-model="p.requerido"
                      type="checkbox"
                      style="width: auto"
                    >
                    Campo requerido
                  </label>
                </div>

                <div
                  v-if="p.tipo === 'number'"
                  class="admin-form-row"
                >
                  <label>
                    Mínimo
                    <input
                      v-model.number="p.min"
                      type="number"
                    >
                  </label>
                  <label>
                    Precio por unidad (Bs)
                    <input
                      v-model.number="p.precio_unit"
                      type="number"
                      step="any"
                    >
                  </label>
                </div>

                <div
                  v-else
                  class="fp-opts"
                >
                  <div class="fp-opts-head">
                    <span>Opciones</span>
                    <button
                      type="button"
                      class="admin-btn admin-btn--sm admin-btn--outline"
                      @click="addOption(p)"
                    >
                      + Opción
                    </button>
                  </div>
                  <div
                    v-for="(opt, oi) in (p.opciones || [])"
                    :key="oi"
                    class="fp-opt-row"
                  >
                    <input
                      v-model="opt.label"
                      placeholder="Etiqueta opción"
                    >
                    <input
                      v-model.number="opt.multiplicador"
                      type="number"
                      step="0.05"
                      placeholder="×1.0"
                      title="Multiplicador"
                    >
                    <input
                      v-model.number="opt.precio_extra"
                      type="number"
                      step="1"
                      placeholder="+Bs"
                      title="Precio extra en Bs"
                    >
                    <button
                      type="button"
                      class="admin-btn admin-btn--sm admin-btn--ghost"
                      aria-label="Quitar opción"
                      @click="p.opciones?.splice(oi, 1)"
                    >
                      <i
                        aria-hidden="true"
                        class="fa-solid fa-xmark"
                      />
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                class="admin-btn admin-btn--outline admin-btn--sm"
                @click="addParam"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-plus"
                /> Agregar parámetro
              </button>
            </div>

            <div v-else>
              <label>
                Parámetros (JSON)
                <textarea
                  v-model="parametrosJson"
                  class="mono-textarea"
                  rows="10"
                />
              </label>
              <p
                class="admin-hint"
                style="margin-top: 6px"
              >
                <i
                  aria-hidden="true"
                  class="fa-solid fa-circle-info"
                />
                Tipos válidos: <code>chips</code>, <code>chips_multi</code>, <code>number</code>.
              </p>
            </div>

            <label style="flex-direction: row; align-items: center; gap: 8px">
              <input
                v-model="form.activo"
                type="checkbox"
                style="width: auto"
              >
              Activo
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
import { onMounted, onUnmounted, ref, watch } from 'vue'
import {
  fetchFactoresPrecioAdmin,
  upsertFactor,
  deleteFactor,
  toggleFactorActivo,
} from '../../lib/queries'
import type { FactorPrecio, FactorParam } from '../../types/supabase'
import { useAdminToast } from '../composables/useAdminToast'
import { useConfirmDialog } from '../composables/useConfirmDialog'
import { useFocusTrap } from '../../shared/composables/useFocusTrap'

const { showToast } = useAdminToast()
const { askConfirm } = useConfirmDialog()

const factores = ref<FactorPrecio[]>([])
const loading = ref(true)
const error = ref('')

const modalOpen = ref(false)
const modalRef = ref<HTMLElement | null>(null)
const trap = useFocusTrap(modalRef)
const editing = ref<FactorPrecio | null>(null)
const saving = ref(false)
const formError = ref('')
const editorTab = ref<'visual' | 'json'>('visual')
const paramsList = ref<FactorParam[]>([])
const parametrosJson = ref('[]')

watch(modalOpen, (val) => {
  if (val) trap.activate()
  else trap.deactivate()
})

const emptyForm = (): Partial<FactorPrecio> => ({
  id: '',
  etiqueta: '',
  descripcion: '',
  activo: true,
})

const form = ref<Partial<FactorPrecio>>(emptyForm())

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validateAndParseParams(rawList: FactorParam[]): string | null {
  const validTypes = new Set(['chips', 'chips_multi', 'number'])
  for (let i = 0; i < rawList.length; i++) {
    const p = rawList[i]!
    if (!p.key?.trim()) return `El parámetro #${i + 1} requiere una clave (key).`
    if (!p.label?.trim()) return `El parámetro #${i + 1} requiere una etiqueta (label).`
    if (!validTypes.has(p.tipo)) return `Tipo inválido en parámetro #${i + 1}: ${p.tipo}`
  }
  return null
}

function parseFactorParamsJson(json: string): FactorParam[] {
  const parsed: unknown = JSON.parse(json)
  if (!Array.isArray(parsed) || !parsed.every(isPlainObject)) {
    throw new Error('Debe ser un array de objetos')
  }
  return parsed as unknown as FactorParam[]
}

function switchTab(tab: 'visual' | 'json') {
  formError.value = ''
  if (tab === 'json' && editorTab.value === 'visual') {
    parametrosJson.value = JSON.stringify(paramsList.value, null, 2)
  } else if (tab === 'visual' && editorTab.value === 'json') {
    try {
      paramsList.value = parseFactorParamsJson(parametrosJson.value)
    } catch (e) {
      formError.value = 'JSON inválido: ' + (e instanceof Error ? e.message : '')
      return
    }
  }
  editorTab.value = tab
}

function addParam() {
  paramsList.value.push({
    key: '',
    label: '',
    tipo: 'chips',
    requerido: false,
    opciones: [{ label: '', multiplicador: 1 }],
  })
}

function addOption(p: FactorParam) {
  if (!p.opciones) p.opciones = []
  p.opciones.push({ label: '', multiplicador: 1 })
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    factores.value = await fetchFactoresPrecioAdmin()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Error al cargar factores'
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  form.value = emptyForm()
  paramsList.value = []
  parametrosJson.value = '[]'
  editorTab.value = 'visual'
  formError.value = ''
  modalOpen.value = true
}

function openEdit(f: FactorPrecio) {
  editing.value = f
  form.value = { ...f }
  paramsList.value = JSON.parse(JSON.stringify(f.parametros ?? [])) as FactorParam[]
  parametrosJson.value = JSON.stringify(f.parametros ?? [], null, 2)
  editorTab.value = 'visual'
  formError.value = ''
  modalOpen.value = true
}

function closeModal() {
  modalOpen.value = false
}

async function save() {
  const id = (form.value.id || '').trim()
  const etiqueta = (form.value.etiqueta || '').trim()
  if (!id || !etiqueta) {
    formError.value = 'Completa ID y etiqueta.'
    return
  }

  let parametros: FactorParam[] = []
  if (editorTab.value === 'json') {
    try {
      parametros = parseFactorParamsJson(parametrosJson.value)
    } catch (e) {
      formError.value = 'JSON de parámetros inválido: ' + (e instanceof Error ? e.message : '')
      return
    }
  } else {
    parametros = paramsList.value
  }

  const valErr = validateAndParseParams(parametros)
  if (valErr) {
    formError.value = valErr
    return
  }

  saving.value = true
  formError.value = ''
  try {
    await upsertFactor({
      id,
      etiqueta,
      descripcion: form.value.descripcion || '',
      parametros,
      activo: form.value.activo ?? true,
    })
    showToast(editing.value ? 'Factor actualizado' : 'Factor creado')
    modalOpen.value = false
    await load()
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Error al guardar'
  } finally {
    saving.value = false
  }
}

async function onToggleActivo(f: FactorPrecio) {
  try {
    await toggleFactorActivo(f.id, !f.activo)
    f.activo = !f.activo
    showToast(f.activo ? 'Factor activado' : 'Factor desactivado')
  } catch (e) {
    showToast(e instanceof Error ? e.message : 'Error', 'error')
  }
}

async function confirmDelete(f: FactorPrecio) {
  const ok = await askConfirm({
    title: 'Eliminar factor',
    message: `¿Eliminar el factor "${f.etiqueta}"?`,
    confirmText: 'Eliminar',
  })
  if (!ok) return
  try {
    await deleteFactor(f.id)
    factores.value = factores.value.filter((x) => x.id !== f.id)
    showToast('Factor eliminado')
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
.mono { font-family: var(--font-mono); font-size: 0.8rem; }
.mono-textarea { font-family: var(--font-mono); font-size: 0.8rem; min-height: 220px; }
.fp-tabs { display: flex; gap: 6px; border-bottom: 1px solid var(--border); padding-bottom: 8px; }
.fp-tab {
  border: 1px solid var(--border);
  background: var(--bg2);
  color: var(--text2);
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}
.fp-tab.active { background: var(--primario); color: #fff; border-color: var(--primario); }
.fp-visual { display: flex; flex-direction: column; gap: 12px; }
.fp-param-card {
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px;
  background: var(--bg2);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.fp-param-head { display: flex; align-items: center; justify-content: space-between; font-size: 0.82rem; }
.fp-opts { display: flex; flex-direction: column; gap: 6px; }
.fp-opts-head { display: flex; align-items: center; justify-content: space-between; font-size: 0.74rem; font-weight: 700; color: var(--text3); text-transform: uppercase; }
.fp-opt-row { display: grid; grid-template-columns: 1fr 86px 86px auto; gap: 6px; align-items: center; }
@media (width <= 600px) {
  .fp-opt-row { grid-template-columns: 1fr 1fr; }
}
</style>
