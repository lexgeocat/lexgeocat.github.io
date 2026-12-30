<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import {
  deleteNormativaGrupo,
  deleteNormativaTipo,
  fetchNormativaGrupos,
  fetchNormativaTiposAdmin,
  upsertNormativaGrupo,
  upsertNormativaTipo,
} from '../../lib/queries'
import type { NormativaGrupo, NormativaTipo } from '../../types/supabase'
import { useAdminToast } from '../composables/useAdminToast'
import { useConfirmDialog } from '../composables/useConfirmDialog'
import { useFocusTrap } from '../../shared/composables/useFocusTrap'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; changed: [] }>()

const { showToast } = useAdminToast()
const { askConfirm } = useConfirmDialog()

const modalRef = ref<HTMLElement | null>(null)
const trap = useFocusTrap(modalRef)

const tab = ref<'grupos' | 'tipos'>('grupos')
const grupos = ref<NormativaGrupo[]>([])
const tipos = ref<NormativaTipo[]>([])
const loading = ref(false)
const saving = ref(false)
const errMsg = ref('')

const gForm = ref({ id: '', numeral: '', nombre: '', orden: 1 })
const gEditing = ref(false)

const tForm = ref({ id: '', grupo_id: '', numero: 1, nombre: '', orden: 1, activo: true })
const tEditing = ref(false)

watch(
  () => props.open,
  async (val) => {
    if (val) {
      trap.activate()
      await load()
    } else {
      trap.deactivate()
    }
  },
)

async function load() {
  loading.value = true
  errMsg.value = ''
  try {
    const [g, t] = await Promise.all([fetchNormativaGrupos(), fetchNormativaTiposAdmin()])
    grupos.value = g
    tipos.value = t
    if (!tForm.value.grupo_id && g.length) tForm.value.grupo_id = g[0]!.id
  } catch (e) {
    errMsg.value = e instanceof Error ? e.message : 'Error al cargar taxonomías'
  } finally {
    loading.value = false
  }
}

function editGrupo(g: NormativaGrupo) {
  gEditing.value = true
  gForm.value = { id: g.id, numeral: g.numeral, nombre: g.nombre, orden: g.orden }
}
function resetGrupo() {
  gEditing.value = false
  gForm.value = { id: '', numeral: '', nombre: '', orden: grupos.value.length + 1 }
}

async function saveGrupo() {
  if (!gForm.value.id.trim() || !gForm.value.numeral.trim() || !gForm.value.nombre.trim()) {
    errMsg.value = 'Completa ID, numeral y nombre del grupo.'
    return
  }
  saving.value = true
  errMsg.value = ''
  try {
    await upsertNormativaGrupo({
      id: gForm.value.id.trim(),
      numeral: gForm.value.numeral.trim(),
      nombre: gForm.value.nombre.trim(),
      orden: Number(gForm.value.orden) || 1,
    })
    showToast(gEditing.value ? 'Grupo actualizado' : 'Grupo creado')
    resetGrupo()
    await load()
    emit('changed')
  } catch (e) {
    errMsg.value = e instanceof Error ? e.message : 'Error guardando grupo'
  } finally {
    saving.value = false
  }
}

async function removeGrupo(g: NormativaGrupo) {
  const ok = await askConfirm({
    title: 'Eliminar grupo normativo',
    message: `¿Eliminar el grupo "${g.numeral}. ${g.nombre}"? Solo funcionará si no tiene tipos asociados.`,
    confirmText: 'Eliminar',
  })
  if (!ok) return
  try {
    await deleteNormativaGrupo(g.id)
    showToast('Grupo eliminado')
    await load()
    emit('changed')
  } catch (e) {
    showToast(e instanceof Error ? e.message : 'No se pudo eliminar (revisa dependencias)', 'error')
  }
}

function editTipo(t: NormativaTipo) {
  tEditing.value = true
  tForm.value = {
    id: t.id,
    grupo_id: t.grupo_id,
    numero: t.numero,
    nombre: t.nombre,
    orden: t.orden,
    activo: t.activo,
  }
}
function resetTipo() {
  tEditing.value = false
  tForm.value = {
    id: '',
    grupo_id: grupos.value[0]?.id || '',
    numero: tipos.value.length + 1,
    nombre: '',
    orden: tipos.value.length + 1,
    activo: true,
  }
}

async function saveTipo() {
  if (!tForm.value.id.trim() || !tForm.value.grupo_id || !tForm.value.nombre.trim()) {
    errMsg.value = 'Completa ID, grupo y nombre del tipo.'
    return
  }
  saving.value = true
  errMsg.value = ''
  try {
    await upsertNormativaTipo({
      id: tForm.value.id.trim(),
      grupo_id: tForm.value.grupo_id,
      numero: Number(tForm.value.numero) || 1,
      nombre: tForm.value.nombre.trim(),
      orden: Number(tForm.value.orden) || 1,
      activo: tForm.value.activo,
    })
    showToast(tEditing.value ? 'Tipo actualizado' : 'Tipo creado')
    resetTipo()
    await load()
    emit('changed')
  } catch (e) {
    errMsg.value = e instanceof Error ? e.message : 'Error guardando tipo'
  } finally {
    saving.value = false
  }
}

async function removeTipo(t: NormativaTipo) {
  const ok = await askConfirm({
    title: 'Eliminar tipo de norma',
    message: `¿Eliminar el tipo "${t.numero}. ${t.nombre}"? Solo funcionará si no tiene normas asociadas.`,
    confirmText: 'Eliminar',
  })
  if (!ok) return
  try {
    await deleteNormativaTipo(t.id)
    showToast('Tipo eliminado')
    await load()
    emit('changed')
  } catch (e) {
    showToast(e instanceof Error ? e.message : 'No se pudo eliminar (revisa dependencias)', 'error')
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) emit('close')
}

onMounted(() => document.addEventListener('keydown', onKeyDown))
onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown)
  trap.deactivate()
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Gestionar taxonomías de normativa"
      @click.self="emit('close')"
    >
      <div
        ref="modalRef"
        class="admin-modal"
        style="max-width: 780px"
      >
        <div class="admin-modal-head">
          <h3>Taxonomías de Normativa (Grupos y Tipos)</h3>
          <button
            type="button"
            class="admin-btn admin-btn--sm admin-btn--ghost"
            aria-label="Cerrar taxonomías"
            @click="emit('close')"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-xmark"
            />
          </button>
        </div>
        <div class="admin-modal-body">
          <p
            v-if="errMsg"
            class="admin-error"
            role="alert"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-triangle-exclamation"
            /> {{ errMsg }}
          </p>
          <div class="tax-tabs">
            <button
              type="button"
              :class="['tax-tab', { active: tab === 'grupos' }]"
              @click="tab = 'grupos'"
            >
              Grupos ({{ grupos.length }})
            </button>
            <button
              type="button"
              :class="['tax-tab', { active: tab === 'tipos' }]"
              @click="tab = 'tipos'"
            >
              Tipos de norma ({{ tipos.length }})
            </button>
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

          <template v-else-if="tab === 'grupos'">
            <form
              class="admin-form tax-form"
              @submit.prevent="saveGrupo"
            >
              <div class="tax-grid-4">
                <input
                  v-model="gForm.id"
                  :disabled="gEditing"
                  placeholder="ID (slug)"
                >
                <input
                  v-model="gForm.numeral"
                  placeholder="Numeral (I, II...)"
                >
                <input
                  v-model="gForm.nombre"
                  placeholder="Nombre del grupo"
                >
                <input
                  v-model.number="gForm.orden"
                  type="number"
                  placeholder="Orden"
                >
              </div>
              <div style="display: flex; gap: 8px; justify-content: flex-end">
                <button
                  v-if="gEditing"
                  type="button"
                  class="admin-btn admin-btn--sm admin-btn--ghost"
                  @click="resetGrupo"
                >
                  Cancelar edición
                </button>
                <button
                  type="submit"
                  class="admin-btn admin-btn--sm"
                  :disabled="saving"
                >
                  {{ gEditing ? 'Actualizar grupo' : 'Agregar grupo' }}
                </button>
              </div>
            </form>
            <div class="admin-table-wrap">
              <table class="admin-table">
                <thead>
                  <tr>
                    <th>Numeral</th>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Orden</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="g in grupos"
                    :key="g.id"
                  >
                    <td><strong>{{ g.numeral }}</strong></td>
                    <td><code>{{ g.id }}</code></td>
                    <td>{{ g.nombre }}</td>
                    <td>{{ g.orden }}</td>
                    <td style="text-align: right; white-space: nowrap">
                      <button
                        type="button"
                        class="admin-btn admin-btn--sm admin-btn--ghost"
                        aria-label="Editar grupo"
                        @click="editGrupo(g)"
                      >
                        <i
                          aria-hidden="true"
                          class="fa-solid fa-pen"
                        />
                      </button>
                      <button
                        type="button"
                        class="admin-btn admin-btn--sm admin-btn--danger"
                        aria-label="Eliminar grupo"
                        @click="removeGrupo(g)"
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
          </template>

          <template v-else>
            <form
              class="admin-form tax-form"
              @submit.prevent="saveTipo"
            >
              <div class="tax-grid-4">
                <input
                  v-model="tForm.id"
                  :disabled="tEditing"
                  placeholder="ID (slug)"
                >
                <select v-model="tForm.grupo_id">
                  <option
                    v-for="g in grupos"
                    :key="g.id"
                    :value="g.id"
                  >
                    {{ g.numeral }}. {{ g.nombre }}
                  </option>
                </select>
                <input
                  v-model="tForm.nombre"
                  placeholder="Nombre del tipo"
                >
                <div style="display: flex; gap: 6px">
                  <input
                    v-model.number="tForm.numero"
                    type="number"
                    min="1"
                    max="20"
                    placeholder="N°"
                    title="Número (1-20)"
                  >
                  <input
                    v-model.number="tForm.orden"
                    type="number"
                    placeholder="Ord"
                    title="Orden"
                  >
                </div>
              </div>
              <div style="display: flex; gap: 8px; align-items: center; justify-content: space-between">
                <label style="flex-direction: row; align-items: center; gap: 6px">
                  <input
                    v-model="tForm.activo"
                    type="checkbox"
                    style="width: auto"
                  >
                  Activo
                </label>
                <div style="display: flex; gap: 8px">
                  <button
                    v-if="tEditing"
                    type="button"
                    class="admin-btn admin-btn--sm admin-btn--ghost"
                    @click="resetTipo"
                  >
                    Cancelar edición
                  </button>
                  <button
                    type="submit"
                    class="admin-btn admin-btn--sm"
                    :disabled="saving"
                  >
                    {{ tEditing ? 'Actualizar tipo' : 'Agregar tipo' }}
                  </button>
                </div>
              </div>
            </form>
            <div class="admin-table-wrap">
              <table class="admin-table">
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Grupo</th>
                    <th>Estado</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="t in tipos"
                    :key="t.id"
                  >
                    <td>{{ t.numero }}</td>
                    <td><code>{{ t.id }}</code></td>
                    <td>{{ t.nombre }}</td>
                    <td><code>{{ t.grupo_id }}</code></td>
                    <td>
                      <span :class="['admin-badge', t.activo ? 'admin-badge--on' : 'admin-badge--off']">
                        {{ t.activo ? 'Activo' : 'Inactivo' }}
                      </span>
                    </td>
                    <td style="text-align: right; white-space: nowrap">
                      <button
                        type="button"
                        class="admin-btn admin-btn--sm admin-btn--ghost"
                        aria-label="Editar tipo"
                        @click="editTipo(t)"
                      >
                        <i
                          aria-hidden="true"
                          class="fa-solid fa-pen"
                        />
                      </button>
                      <button
                        type="button"
                        class="admin-btn admin-btn--sm admin-btn--danger"
                        aria-label="Eliminar tipo"
                        @click="removeTipo(t)"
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
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.tax-tabs { display: flex; gap: 6px; margin-bottom: 14px; border-bottom: 1px solid var(--border); padding-bottom: 8px; }
.tax-tab {
  border: 1px solid var(--border);
  background: var(--bg2);
  color: var(--text2);
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}
.tax-tab.active { background: var(--primario); color: #fff; border-color: var(--primario); }
.tax-form { margin-bottom: 16px; padding: 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg2); }
.tax-grid-4 { display: grid; grid-template-columns: 1fr 1fr 1.6fr 120px; gap: 8px; }
@media (width <= 720px) {
  .tax-grid-4 { grid-template-columns: 1fr; }
}
</style>
