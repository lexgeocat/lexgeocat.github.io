<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchEspecialidadesAdmin, upsertEspecialidad } from '../../lib/queries'
import { TOPICS } from '../../content/topics'
import { useAdminToast } from '../composables/useAdminToast'
import RichTextEditor from '../components/RichTextEditor.vue'
import type { EspecialidadCms, EspecialidadFeature } from '../../types/supabase'

const { showToast } = useAdminToast()

const loading = ref(true)
const saving = ref(false)
const seeding = ref(false)
const list = ref<EspecialidadCms[]>([])

const modalOpen = ref(false)
const form = ref({
  slug: '',
  route_path: '',
  icon: 'fa-briefcase',
  label: 'Especialidad',
  titulo: '',
  descripcion: '',
  intro_html: '',
  blog_category: '',
  badge_cls: 'def',
  blog_cta: '',
  orden: 1,
  activo: true,
  features: [] as EspecialidadFeature[],
})

function buildDefaultRows(): EspecialidadCms[] {
  return TOPICS.map((t, idx) => ({
    slug: t.slug,
    route_path: t.routePath,
    icon: t.icon,
    label: t.label,
    titulo: t.title,
    descripcion: t.description,
    intro_html: '',
    features: t.features.map((f) => ({ ...f })),
    blog_category: t.blogLabel,
    badge_cls: t.blogBadgeCls,
    blog_cta: t.blogCta,
    orden: idx + 1,
    activo: true,
    updated_at: '',
  }))
}

async function loadData() {
  loading.value = true
  try {
    const dbRows = await fetchEspecialidadesAdmin()
    const map = new Map(buildDefaultRows().map((d) => [d.slug, d]))
    for (const r of dbRows) map.set(r.slug, r)
    list.value = [...map.values()].sort((a, b) => a.orden - b.orden)
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error cargando especialidades', 'error')
  } finally {
    loading.value = false
  }
}

async function seedAllDefaults() {
  seeding.value = true
  try {
    for (const row of list.value) {
      await upsertEspecialidad({
        slug: row.slug,
        route_path: row.route_path,
        icon: row.icon,
        label: row.label,
        titulo: row.titulo,
        descripcion: row.descripcion,
        intro_html: row.intro_html || '',
        features: row.features || [],
        blog_category: row.blog_category,
        badge_cls: row.badge_cls,
        blog_cta: row.blog_cta,
        orden: row.orden,
        activo: row.activo,
      })
    }
    showToast('Todas las especialidades fueron sincronizadas en Supabase.')
    await loadData()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error sincronizando', 'error')
  } finally {
    seeding.value = false
  }
}

function openEdit(item: EspecialidadCms) {
  form.value = {
    slug: item.slug,
    route_path: item.route_path,
    icon: item.icon || 'fa-briefcase',
    label: item.label || 'Especialidad',
    titulo: item.titulo,
    descripcion: item.descripcion || '',
    intro_html: item.intro_html || '',
    blog_category: item.blog_category || item.titulo,
    badge_cls: item.badge_cls || 'def',
    blog_cta: item.blog_cta || '',
    orden: item.orden ?? 1,
    activo: item.activo !== false,
    features: (item.features || []).map((f) => ({ ...f })),
  }
  modalOpen.value = true
}

function addFeature() {
  form.value.features.push({
    icon: form.value.icon || 'fa-check',
    title: '',
    desc: '',
  })
}

function removeFeature(idx: number) {
  form.value.features.splice(idx, 1)
}

async function onSave() {
  if (!form.value.titulo.trim()) {
    showToast('El título es obligatorio.', 'error')
    return
  }
  saving.value = true
  try {
    const cleanFeatures = form.value.features
      .map((f) => ({
        icon: f.icon.trim() || form.value.icon || 'fa-check',
        title: f.title.trim(),
        desc: f.desc.trim(),
      }))
      .filter((f) => f.title)

    await upsertEspecialidad({
      slug: form.value.slug,
      route_path: form.value.route_path,
      icon: form.value.icon.trim() || 'fa-briefcase',
      label: form.value.label.trim() || 'Especialidad',
      titulo: form.value.titulo.trim(),
      descripcion: form.value.descripcion.trim(),
      intro_html: form.value.intro_html,
      features: cleanFeatures,
      blog_category: form.value.blog_category.trim() || form.value.titulo.trim(),
      badge_cls: form.value.badge_cls || 'def',
      blog_cta: form.value.blog_cta.trim(),
      orden: Number(form.value.orden) || 1,
      activo: form.value.activo,
    })
    showToast('Especialidad guardada correctamente.')
    modalOpen.value = false
    await loadData()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error guardando especialidad', 'error')
  } finally {
    saving.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>Especialidades y Áreas</h1>
        <p>Edita títulos, descripciones, bloques de características y contenido enriquecido de cada especialidad del sitio.</p>
      </div>
      <button
        type="button"
        class="admin-btn admin-btn--outline admin-btn--sm"
        :disabled="seeding"
        @click="seedAllDefaults"
      >
        <i
          aria-hidden="true"
          :class="seeding ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-cloud-arrow-up'"
        />
        Sincronizar base en Supabase
      </button>
    </div>

    <div class="admin-card">
      <div
        v-if="loading"
        class="admin-empty"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-spinner fa-spin"
        /> Cargando especialidades…
      </div>

      <div
        v-else
        class="admin-table-wrap"
      >
        <table class="admin-table">
          <thead>
            <tr>
              <th>Especialidad</th>
              <th>Ruta</th>
              <th>Categoría Blog</th>
              <th>Tarjetas</th>
              <th>Estado</th>
              <th style="text-align: right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in list"
              :key="item.slug"
            >
              <td>
                <div class="esp-row">
                  <span class="esp-icon"><i
                    aria-hidden="true"
                    :class="`fa-solid ${item.icon}`"
                  /></span>
                  <div>
                    <strong>{{ item.titulo }}</strong>
                    <div class="esp-desc">
                      {{ item.descripcion }}
                    </div>
                  </div>
                </div>
              </td>
              <td><code>{{ item.route_path }}</code></td>
              <td>{{ item.blog_category }}</td>
              <td>{{ (item.features || []).length }}</td>
              <td>
                <span :class="['esp-pill', item.activo ? 'is-ok' : 'is-off']">
                  {{ item.activo ? 'Activa' : 'Oculta' }}
                </span>
              </td>
              <td style="text-align: right; white-space: nowrap">
                <a
                  :href="item.route_path"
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
                  @click="openEdit(item)"
                >
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-pen"
                  /> Editar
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
        aria-label="Editar especialidad"
        @click.self="modalOpen = false"
      >
        <div class="admin-modal admin-modal--xl">
          <div class="admin-modal-head">
            <h3>Editar: {{ form.titulo }}</h3>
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
            <div class="admin-form-row">
              <label>
                Título *
                <input
                  v-model="form.titulo"
                  type="text"
                  required
                >
              </label>
              <label>
                Etiqueta superior (badge)
                <input
                  v-model="form.label"
                  type="text"
                  placeholder="Especialidad"
                >
              </label>
            </div>

            <div class="admin-form-row">
              <label>
                Ícono FontAwesome (ej. fa-scale-balanced)
                <input
                  v-model="form.icon"
                  type="text"
                >
              </label>
              <label>
                Categoría del Blog asociada
                <input
                  v-model="form.blog_category"
                  type="text"
                >
              </label>
            </div>

            <label>
              Descripción principal (hero y tarjeta del Home)
              <textarea
                v-model="form.descripcion"
                rows="2"
              />
            </label>

            <div class="admin-form-row">
              <label>
                Texto CTA al pie del área
                <input
                  v-model="form.blog_cta"
                  type="text"
                  placeholder="¿Necesitas asesoría en esta área?"
                >
              </label>
              <label>
                Orden
                <input
                  v-model.number="form.orden"
                  type="number"
                  min="1"
                >
              </label>
            </div>

            <div>
              <div class="feat-head">
                <span class="field-lbl">Bloques / Subáreas destacadas ({{ form.features.length }})</span>
                <button
                  type="button"
                  class="admin-btn admin-btn--outline admin-btn--sm"
                  @click="addFeature"
                >
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-plus"
                  /> Añadir bloque
                </button>
              </div>
              <div class="feat-list">
                <div
                  v-for="(f, idx) in form.features"
                  :key="idx"
                  class="feat-item"
                >
                  <input
                    v-model="f.icon"
                    type="text"
                    placeholder="fa-check"
                    style="max-width: 150px"
                  >
                  <input
                    v-model="f.title"
                    type="text"
                    placeholder="Título del bloque"
                  >
                  <input
                    v-model="f.desc"
                    type="text"
                    placeholder="Descripción breve"
                  >
                  <button
                    type="button"
                    class="admin-btn admin-btn--danger admin-btn--sm"
                    title="Quitar"
                    @click="removeFeature(idx)"
                  >
                    <i
                      aria-hidden="true"
                      class="fa-solid fa-trash"
                    />
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div class="field-lbl">
                Contenido enriquecido opcional (se muestra en la página de especialidad)
              </div>
              <RichTextEditor
                v-model="form.intro_html"
                folder="paginas"
                placeholder="Agrega texto introductorio, marco normativo o guía detallada si deseas..."
                min-height="220px"
              />
            </div>

            <label class="esp-chk">
              <input
                v-model="form.activo"
                type="checkbox"
              >
              <span>Especialidad activa y visible en el sitio</span>
            </label>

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
                {{ saving ? 'Guardando…' : 'Guardar especialidad' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.esp-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.esp-icon {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: var(--copper-lt);
  color: var(--copper);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.esp-desc {
  font-size: 0.78rem;
  color: var(--text3);
  max-width: 380px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.esp-pill {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
}

.esp-pill.is-ok {
  background: var(--ok-bg);
  color: var(--ok);
}

.esp-pill.is-off {
  background: var(--bg2);
  color: var(--text3);
}

.feat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.field-lbl {
  font-family: var(--font-heading);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text2);
  margin-bottom: 6px;
  display: block;
}

.feat-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.feat-item {
  display: grid;
  grid-template-columns: 140px 1fr 1.4fr auto;
  gap: 8px;
  align-items: center;
}

@media (max-width: 720px) {
  .feat-item {
    grid-template-columns: 1fr;
  }
}

.esp-chk {
  flex-direction: row !important;
  align-items: center;
  gap: 8px !important;
  text-transform: none !important;
  letter-spacing: normal !important;
  font-weight: 500 !important;
  font-size: 0.86rem !important;
  cursor: pointer;
}

.esp-chk input {
  width: auto;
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
