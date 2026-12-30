<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  deleteProfesional,
  fetchEspecialidadesAdmin,
  fetchProfesionalesAdmin,
  toggleProfesionalActivo,
  upsertProfesional,
} from '../../lib/queries'
import { removeSiteMedia } from '../../shared/utils/webpUpload'
import { TOPICS } from '../../content/topics'
import { useAdminToast } from '../composables/useAdminToast'
import { useConfirmDialog } from '../composables/useConfirmDialog'
import StorageImageUploader from '../components/StorageImageUploader.vue'
import type { EspecialidadCms, Profesional } from '../../types/supabase'

const { showToast } = useAdminToast()
const { askConfirm } = useConfirmDialog()

const loading = ref(true)
const saving = ref(false)
const list = ref<Profesional[]>([])
const especialidades = ref<EspecialidadCms[]>([])

const q = ref('')
const filterEsp = ref('todas')
const modalOpen = ref(false)
const editingId = ref<string | null>(null)

const form = ref({
  nombre: '',
  cargo: '',
  especialidad_slug: 'derecho',
  es_fundador: false,
  foto_url: null as string | null,
  foto_path: null as string | null,
  titulosText: '',
  registrosText: '',
  bio: '',
  email: '',
  whatsapp: '',
  linkedin: '',
  facebook: '',
  web: '',
  orden: 10,
  activo: true,
})

const especialidadOptions = computed(() => {
  if (especialidades.value.length) {
    return especialidades.value
      .filter((e) => e.slug !== 'recursos')
      .map((e) => ({ slug: e.slug, titulo: e.titulo }))
  }
  return TOPICS.filter((t) => t.slug !== 'recursos').map((t) => ({
    slug: t.slug,
    titulo: t.title,
  }))
})

const filteredList = computed(() => {
  const query = q.value.trim().toLowerCase()
  return list.value.filter((p) => {
    if (filterEsp.value !== 'todas' && p.especialidad_slug !== filterEsp.value) return false
    if (!query) return true
    return (
      p.nombre.toLowerCase().includes(query) ||
      p.cargo.toLowerCase().includes(query) ||
      (p.bio || '').toLowerCase().includes(query)
    )
  })
})

function espTitle(slug: string): string {
  return especialidadOptions.value.find((e) => e.slug === slug)?.titulo ?? slug
}

async function loadData() {
  loading.value = true
  try {
    const [profs, esps] = await Promise.all([
      fetchProfesionalesAdmin(),
      fetchEspecialidadesAdmin().catch(() => [] as EspecialidadCms[]),
    ])
    list.value = profs
    especialidades.value = esps
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error cargando profesionales', 'error')
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.value = {
    nombre: '',
    cargo: '',
    especialidad_slug: especialidadOptions.value[0]?.slug ?? 'derecho',
    es_fundador: false,
    foto_url: null,
    foto_path: null,
    titulosText: '',
    registrosText: '',
    bio: '',
    email: '',
    whatsapp: '',
    linkedin: '',
    facebook: '',
    web: '',
    orden: (list.value.length + 1) * 10,
    activo: true,
  }
  modalOpen.value = true
}

function openEdit(p: Profesional) {
  editingId.value = p.id
  form.value = {
    nombre: p.nombre,
    cargo: p.cargo || '',
    especialidad_slug: p.especialidad_slug || 'derecho',
    es_fundador: Boolean(p.es_fundador),
    foto_url: p.foto_url,
    foto_path: p.foto_path,
    titulosText: (p.titulos || []).join('\n'),
    registrosText: (p.registros || []).join('\n'),
    bio: p.bio || '',
    email: p.email || '',
    whatsapp: p.whatsapp || '',
    linkedin: p.redes?.linkedin || '',
    facebook: p.redes?.facebook || '',
    web: p.redes?.web || '',
    orden: p.orden ?? 10,
    activo: p.activo !== false,
  }
  modalOpen.value = true
}

function parseLines(text: string): string[] {
  return text
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean)
}

async function onSave() {
  if (!form.value.nombre.trim()) {
    showToast('El nombre es obligatorio.', 'error')
    return
  }
  saving.value = true
  try {
    const redes: Record<string, string> = {}
    if (form.value.linkedin.trim()) redes.linkedin = form.value.linkedin.trim()
    if (form.value.facebook.trim()) redes.facebook = form.value.facebook.trim()
    if (form.value.web.trim()) redes.web = form.value.web.trim()

    const payload: Partial<Profesional> & Pick<Profesional, 'nombre' | 'especialidad_slug'> = {
      nombre: form.value.nombre.trim(),
      cargo: form.value.cargo.trim(),
      especialidad_slug: form.value.especialidad_slug,
      es_fundador: form.value.es_fundador,
      foto_url: form.value.foto_url,
      foto_path: form.value.foto_path,
      titulos: parseLines(form.value.titulosText),
      registros: parseLines(form.value.registrosText),
      bio: form.value.bio.trim(),
      email: form.value.email.trim() || null,
      whatsapp: form.value.whatsapp.trim() || null,
      redes,
      orden: Number(form.value.orden) || 10,
      activo: form.value.activo,
    }
    if (editingId.value) payload.id = editingId.value

    await upsertProfesional(payload)
    showToast(editingId.value ? 'Profesional actualizado.' : 'Profesional agregado.')
    modalOpen.value = false
    await loadData()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error guardando profesional', 'error')
  } finally {
    saving.value = false
  }
}

async function onToggleActivo(p: Profesional) {
  try {
    await toggleProfesionalActivo(p.id, !p.activo)
    showToast(!p.activo ? 'Perfil activado.' : 'Perfil ocultado.')
    await loadData()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error al cambiar visibilidad', 'error')
  }
}

async function onDelete(p: Profesional) {
  const ok = await askConfirm({
    title: 'Eliminar profesional',
    message: `¿Seguro que deseas eliminar a "${p.nombre}" del directorio?`,
    confirmText: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    await deleteProfesional(p.id)
    if (p.foto_path) {
      await removeSiteMedia(p.foto_path).catch(() => {})
    }
    showToast('Profesional eliminado.')
    await loadData()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'No se pudo eliminar', 'error')
  }
}

onMounted(loadData)
</script>

<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>Profesionales por Especialidad</h1>
        <p>Gestiona el directorio del equipo y colaboradores. Aparecen en Sobre Nosotros, cada Especialidad y como autores del Blog.</p>
      </div>
      <button
        type="button"
        class="admin-btn"
        @click="openCreate"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-user-plus"
        /> Nuevo profesional
      </button>
    </div>

    <div class="admin-card">
      <div class="prof-filters">
        <input
          v-model="q"
          type="search"
          placeholder="Buscar por nombre o cargo..."
        >
        <select v-model="filterEsp">
          <option value="todas">
            Todas las especialidades
          </option>
          <option
            v-for="e in especialidadOptions"
            :key="e.slug"
            :value="e.slug"
          >
            {{ e.titulo }}
          </option>
        </select>
      </div>

      <div
        v-if="loading"
        class="admin-empty"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-spinner fa-spin"
        /> Cargando profesionales…
      </div>

      <div
        v-else-if="!filteredList.length"
        class="admin-empty"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-users"
        />
        No se encontraron profesionales.
      </div>

      <div
        v-else
        class="admin-table-wrap"
      >
        <table class="admin-table">
          <thead>
            <tr>
              <th>Profesional</th>
              <th>Especialidad</th>
              <th>Registros / Títulos</th>
              <th>Orden</th>
              <th>Estado</th>
              <th style="text-align: right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="p in filteredList"
              :key="p.id"
            >
              <td>
                <div class="prof-cell">
                  <img
                    v-if="p.foto_url"
                    :src="p.foto_url"
                    :alt="p.nombre"
                    class="prof-avatar"
                  >
                  <span
                    v-else
                    class="prof-avatar prof-avatar--ph"
                  ><i
                    aria-hidden="true"
                    class="fa-solid fa-user"
                  /></span>
                  <div>
                    <strong>{{ p.nombre }}</strong>
                    <span
                      v-if="p.es_fundador"
                      class="prof-badge"
                    >Fundador</span>
                    <div class="prof-sub">
                      {{ p.cargo }}
                    </div>
                  </div>
                </div>
              </td>
              <td>{{ espTitle(p.especialidad_slug) }}</td>
              <td>
                <div class="prof-sub">
                  {{ [...(p.registros || []), ...(p.titulos || [])].slice(0, 2).join(' · ') || '—' }}
                </div>
              </td>
              <td>{{ p.orden }}</td>
              <td>
                <button
                  type="button"
                  :class="['prof-pill', p.activo ? 'is-ok' : 'is-off']"
                  @click="onToggleActivo(p)"
                >
                  {{ p.activo ? 'Activo' : 'Oculto' }}
                </button>
              </td>
              <td style="text-align: right; white-space: nowrap">
                <button
                  type="button"
                  class="admin-btn admin-btn--outline admin-btn--sm"
                  @click="openEdit(p)"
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
                  title="Eliminar"
                  @click="onDelete(p)"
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
        v-if="modalOpen"
        class="admin-modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Editar profesional"
        @click.self="modalOpen = false"
      >
        <div class="admin-modal admin-modal--lg">
          <div class="admin-modal-head">
            <h3>{{ editingId ? 'Editar profesional' : 'Nuevo profesional' }}</h3>
            <button
              type="button"
              class="admin-btn admin-btn--ghost admin-btn--sm"
              aria-label="Cerrar"
              @click="modalOpen = false"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-xmark"
              />
            </button>
          </div>
          <form
            class="admin-modal-body admin-form"
            @submit.prevent="onSave"
          >
            <StorageImageUploader
              v-model="form.foto_url"
              v-model:storage-path="form.foto_path"
              folder="profesionales"
              :max-width="800"
              aspect="square"
              label="Foto de perfil (WebP automático)"
            />

            <div class="admin-form-row">
              <label>
                Nombre completo *
                <input
                  v-model="form.nombre"
                  type="text"
                  required
                  placeholder="Ej. Ing. María López"
                >
              </label>
              <label>
                Cargo / Rol
                <input
                  v-model="form.cargo"
                  type="text"
                  placeholder="Ej. Especialista en Topografía y GNSS"
                >
              </label>
            </div>

            <div class="admin-form-row">
              <label>
                Especialidad principal *
                <select v-model="form.especialidad_slug">
                  <option
                    v-for="e in especialidadOptions"
                    :key="e.slug"
                    :value="e.slug"
                  >
                    {{ e.titulo }}
                  </option>
                </select>
              </label>
              <label>
                Orden de aparición
                <input
                  v-model.number="form.orden"
                  type="number"
                  min="1"
                >
              </label>
            </div>

            <div class="admin-form-row">
              <label>
                Títulos y grados (uno por línea o separados por coma)
                <textarea
                  v-model="form.titulosText"
                  rows="3"
                  placeholder="Abogado&#10;Ing. Geógrafo"
                />
              </label>
              <label>
                Registros profesionales (uno por línea)
                <textarea
                  v-model="form.registrosText"
                  rows="3"
                  placeholder="R.P.A. 123456&#10;R.N.I. 98765"
                />
              </label>
            </div>

            <label>
              Biografía / Perfil breve
              <textarea
                v-model="form.bio"
                rows="3"
                placeholder="Experiencia, enfoque y especialidad..."
              />
            </label>

            <div class="admin-form-row">
              <label>
                Correo electrónico
                <input
                  v-model="form.email"
                  type="email"
                  placeholder="nombre@ejemplo.com"
                >
              </label>
              <label>
                WhatsApp (con código de país, ej. 59171234567)
                <input
                  v-model="form.whatsapp"
                  type="text"
                  placeholder="591..."
                >
              </label>
            </div>

            <div class="admin-form-row">
              <label>
                LinkedIn (URL)
                <input
                  v-model="form.linkedin"
                  type="url"
                  placeholder="https://linkedin.com/in/..."
                >
              </label>
              <label>
                Sitio web / Portafolio (URL)
                <input
                  v-model="form.web"
                  type="url"
                  placeholder="https://..."
                >
              </label>
            </div>

            <div class="prof-checks">
              <label class="prof-chk">
                <input
                  v-model="form.activo"
                  type="checkbox"
                >
                <span>Visible en el sitio público</span>
              </label>
              <label class="prof-chk">
                <input
                  v-model="form.es_fundador"
                  type="checkbox"
                >
                <span>Marcar como Fundador / Director (sección principal de Sobre Nosotros)</span>
              </label>
            </div>

            <div class="admin-modal-actions">
              <button
                type="button"
                class="admin-btn admin-btn--outline"
                @click="modalOpen = false"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="admin-btn"
                :disabled="saving"
              >
                <i
                  aria-hidden="true"
                  :class="saving ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-floppy-disk'"
                />
                {{ saving ? 'Guardando…' : 'Guardar profesional' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.prof-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.prof-filters input,
.prof-filters select {
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg2);
  color: var(--text);
  font-size: 0.85rem;
}

.prof-filters input {
  flex: 1;
  min-width: 220px;
}

.prof-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.prof-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--border);
}

.prof-avatar--ph {
  display: grid;
  place-items: center;
  background: var(--bg2);
  color: var(--text3);
}

.prof-badge {
  margin-left: 6px;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--copper-lt);
  color: var(--copper);
  font-size: 0.68rem;
  font-weight: 700;
}

.prof-sub {
  font-size: 0.78rem;
  color: var(--text3);
}

.prof-pill {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  border: 1px solid transparent;
  cursor: pointer;
}

.prof-pill.is-ok {
  background: var(--ok-bg);
  color: var(--ok);
  border-color: var(--ok-borde);
}

.prof-pill.is-off {
  background: var(--bg2);
  color: var(--text3);
  border-color: var(--border);
}

.admin-modal--lg {
  max-width: 760px;
  width: 94vw;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
}

.admin-modal--lg .admin-modal-body {
  overflow-y: auto;
}

.prof-checks {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.prof-chk {
  flex-direction: row !important;
  align-items: center;
  gap: 8px !important;
  text-transform: none !important;
  letter-spacing: normal !important;
  font-weight: 500 !important;
  font-size: 0.86rem !important;
  cursor: pointer;
}

.prof-chk input {
  width: auto;
}
</style>
