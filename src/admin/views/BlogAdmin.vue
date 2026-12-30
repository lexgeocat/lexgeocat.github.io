<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  deleteBlogComentario,
  deleteBlogPost,
  fetchBlogComentariosAdmin,
  fetchBlogPostsAdmin,
  fetchEspecialidadesAdmin,
  fetchProfesionalesAdmin,
  updateBlogComentario,
  upsertBlogPost,
} from '../../lib/queries'
import { removeSiteMedia } from '../../shared/utils/webpUpload'
import { useAdminToast } from '../composables/useAdminToast'
import { useConfirmDialog } from '../composables/useConfirmDialog'
import RichTextEditor from '../components/RichTextEditor.vue'
import StorageImageUploader from '../components/StorageImageUploader.vue'
import type { BlogComentario, BlogPost, EspecialidadCms, Profesional } from '../../types/supabase'

const emit = defineEmits<{
  'comentarios-changed': []
}>()

const { showToast } = useAdminToast()
const { askConfirm } = useConfirmDialog()

const activeTab = ref<'posts' | 'comentarios'>('posts')
const loading = ref(true)
const saving = ref(false)
const posts = ref<BlogPost[]>([])
const comentarios = ref<BlogComentario[]>([])
const profesionales = ref<Profesional[]>([])
const especialidades = ref<EspecialidadCms[]>([])

// Filtros artículos
const qPosts = ref('')
const filterEstado = ref<'todos' | 'publicado' | 'borrador'>('todos')
const filterCategoria = ref('todas')

// Filtros comentarios
const filterComEstado = ref<'todos' | 'pendiente' | 'aprobado' | 'oculto'>('pendiente')
const replyDraft = ref<Record<string, string>>({})

// Editor modal
const editorOpen = ref(false)
const editingId = ref<string | null>(null)
const slugManuallyEdited = ref(false)
const form = ref({
  titulo: '',
  slug: '',
  resumen: '',
  contenido_html: '',
  portada_url: null as string | null,
  portada_path: null as string | null,
  categoria: 'Derecho',
  etiquetasText: '',
  autor_id: '' as string,
  estado: 'borrador' as 'borrador' | 'publicado',
  destacado: false,
  permitir_comentarios: true,
  publicado_en: '' as string,
})

const DEFAULT_CATEGORIES = [
  'Derecho',
  'Catastro',
  'Ordenamiento Territorial',
  'Geografía',
  'Topografía y Geodesia',
  'Geomática',
  'Desarrollo de Software',
  'Recursos',
  'General',
]

const categoryOptions = computed(() => {
  const set = new Set<string>(DEFAULT_CATEGORIES)
  for (const e of especialidades.value) {
    if (e.blog_category) set.add(e.blog_category)
  }
  for (const p of posts.value) {
    if (p.categoria) set.add(p.categoria)
  }
  return [...set]
})

const filteredPosts = computed(() => {
  const q = qPosts.value.trim().toLowerCase()
  return posts.value.filter((p) => {
    if (filterEstado.value !== 'todos' && p.estado !== filterEstado.value) return false
    if (filterCategoria.value !== 'todas' && p.categoria !== filterCategoria.value) return false
    if (!q) return true
    return (
      p.titulo.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      (p.resumen || '').toLowerCase().includes(q) ||
      (p.etiquetas || []).some((t) => t.toLowerCase().includes(q))
    )
  })
})

const pendingCommentsCount = computed(
  () => comentarios.value.filter((c) => c.estado === 'pendiente').length,
)

const filteredComentarios = computed(() => {
  if (filterComEstado.value === 'todos') return comentarios.value
  return comentarios.value.filter((c) => c.estado === filterComEstado.value)
})

const postTitleById = computed(() => {
  const map = new Map<string, { titulo: string; slug: string }>()
  for (const p of posts.value) map.set(p.id, { titulo: p.titulo, slug: p.slug })
  return map
})

function slugify(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96)
}

function onTitleInput() {
  if (!editingId.value && !slugManuallyEdited.value) {
    form.value.slug = slugify(form.value.titulo)
  }
}

function estimateReadMinutes(html: string): number {
  const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  const words = plain ? plain.split(' ').length : 0
  return Math.max(1, Math.round(words / 200))
}

function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('es-BO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

async function loadAll() {
  loading.value = true
  try {
    const [ps, cm, pr, es] = await Promise.all([
      fetchBlogPostsAdmin(),
      fetchBlogComentariosAdmin().catch(() => [] as BlogComentario[]),
      fetchProfesionalesAdmin().catch(() => [] as Profesional[]),
      fetchEspecialidadesAdmin().catch(() => [] as EspecialidadCms[]),
    ])
    posts.value = ps
    comentarios.value = cm
    profesionales.value = pr
    especialidades.value = es
    const drafts: Record<string, string> = {}
    for (const c of cm) drafts[c.id] = c.respuesta_admin || ''
    replyDraft.value = drafts
    emit('comentarios-changed')
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error cargando blog', 'error')
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  slugManuallyEdited.value = false
  const founder = profesionales.value.find((p) => p.es_fundador) ?? profesionales.value[0]
  form.value = {
    titulo: '',
    slug: '',
    resumen: '',
    contenido_html: '',
    portada_url: null,
    portada_path: null,
    categoria: 'Derecho',
    etiquetasText: '',
    autor_id: founder?.id || '',
    estado: 'borrador',
    destacado: false,
    permitir_comentarios: true,
    publicado_en: '',
  }
  editorOpen.value = true
}

function openEdit(post: BlogPost) {
  editingId.value = post.id
  slugManuallyEdited.value = true
  form.value = {
    titulo: post.titulo,
    slug: post.slug,
    resumen: post.resumen || '',
    contenido_html: post.contenido_html || '',
    portada_url: post.portada_url,
    portada_path: post.portada_path,
    categoria: post.categoria || 'General',
    etiquetasText: (post.etiquetas || []).join(', '),
    autor_id: post.autor_id || '',
    estado: post.estado,
    destacado: Boolean(post.destacado),
    permitir_comentarios: post.permitir_comentarios !== false,
    publicado_en: post.publicado_en ? post.publicado_en.slice(0, 16) : '',
  }
  editorOpen.value = true
}

async function onSavePost() {
  const titulo = form.value.titulo.trim()
  const slug = slugify(form.value.slug || titulo)
  if (!titulo || !slug) {
    showToast('El título y el slug son obligatorios.', 'error')
    return
  }

  saving.value = true
  try {
    const etiquetas = form.value.etiquetasText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const publicadoEn =
      form.value.estado === 'publicado'
        ? form.value.publicado_en
          ? new Date(form.value.publicado_en).toISOString()
          : new Date().toISOString()
        : form.value.publicado_en
          ? new Date(form.value.publicado_en).toISOString()
          : null

    const payload: Partial<BlogPost> & Pick<BlogPost, 'slug' | 'titulo'> = {
      titulo,
      slug,
      resumen: form.value.resumen.trim(),
      contenido_html: form.value.contenido_html,
      portada_url: form.value.portada_url,
      portada_path: form.value.portada_path,
      categoria: form.value.categoria.trim() || 'General',
      etiquetas,
      autor_id: form.value.autor_id || null,
      estado: form.value.estado,
      destacado: form.value.destacado,
      permitir_comentarios: form.value.permitir_comentarios,
      tiempo_lectura_min: estimateReadMinutes(form.value.contenido_html),
      publicado_en: publicadoEn,
    }
    if (editingId.value) payload.id = editingId.value

    await upsertBlogPost(payload)
    showToast(editingId.value ? 'Artículo actualizado.' : 'Artículo creado.')
    editorOpen.value = false
    await loadAll()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'No se pudo guardar el artículo.', 'error')
  } finally {
    saving.value = false
  }
}

async function onQuickToggleEstado(post: BlogPost) {
  const nextEstado = post.estado === 'publicado' ? 'borrador' : 'publicado'
  try {
    await upsertBlogPost({
      id: post.id,
      slug: post.slug,
      titulo: post.titulo,
      estado: nextEstado,
      publicado_en: nextEstado === 'publicado' ? post.publicado_en || new Date().toISOString() : post.publicado_en,
    })
    showToast(nextEstado === 'publicado' ? 'Artículo publicado.' : 'Artículo pasado a borrador.')
    await loadAll()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error al cambiar estado', 'error')
  }
}

async function onDeletePost(post: BlogPost) {
  const ok = await askConfirm({
    title: 'Eliminar artículo',
    message: `¿Seguro que deseas eliminar "${post.titulo}"? También se eliminarán sus comentarios asociados.`,
    confirmText: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    await deleteBlogPost(post.id)
    if (post.portada_path) {
      await removeSiteMedia(post.portada_path).catch(() => {})
    }
    showToast('Artículo eliminado.')
    await loadAll()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'No se pudo eliminar', 'error')
  }
}

async function onModerateComment(c: BlogComentario, estado: 'aprobado' | 'oculto' | 'pendiente') {
  try {
    await updateBlogComentario(c.id, {
      estado,
      respuesta_admin: (replyDraft.value[c.id] || '').trim() || null,
    })
    showToast(
      estado === 'aprobado'
        ? 'Comentario aprobado y visible.'
        : estado === 'oculto'
          ? 'Comentario ocultado.'
          : 'Comentario marcado como pendiente.',
    )
    await loadAll()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error al actualizar comentario', 'error')
  }
}

async function onSaveCommentReply(c: BlogComentario) {
  try {
    await updateBlogComentario(c.id, {
      respuesta_admin: (replyDraft.value[c.id] || '').trim() || null,
    })
    showToast('Respuesta guardada.')
    await loadAll()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error al guardar respuesta', 'error')
  }
}

async function onDeleteComment(c: BlogComentario) {
  const ok = await askConfirm({
    title: 'Eliminar comentario',
    message: `¿Eliminar permanentemente el comentario de ${c.autor_nombre}?`,
    confirmText: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    await deleteBlogComentario(c.id)
    showToast('Comentario eliminado.')
    await loadAll()
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Error al eliminar comentario', 'error')
  }
}

onMounted(loadAll)
</script>

<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>Blog Propio y Comentarios</h1>
        <p>Publica artículos técnicos con editor visual TipTap, portadas WebP y moderación de comentarios.</p>
      </div>
      <div class="blog-admin-head-actions">
        <a
          href="/blog"
          target="_blank"
          rel="noopener"
          class="admin-btn admin-btn--outline admin-btn--sm"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-arrow-up-right-from-square"
          /> Ver Blog
        </a>
        <button
          type="button"
          class="admin-btn"
          @click="openCreate"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-plus"
          /> Nuevo artículo
        </button>
      </div>
    </div>

    <div class="blog-admin-tabs">
      <button
        type="button"
        :class="['blog-admin-tab', { 'is-active': activeTab === 'posts' }]"
        @click="activeTab = 'posts'"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-newspaper"
        />
        Artículos ({{ posts.length }})
      </button>
      <button
        type="button"
        :class="['blog-admin-tab', { 'is-active': activeTab === 'comentarios' }]"
        @click="activeTab = 'comentarios'"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-comments"
        />
        Comentarios
        <span
          v-if="pendingCommentsCount > 0"
          class="admin-nav-badge"
        >{{ pendingCommentsCount }}</span>
      </button>
    </div>

    <!-- TAB ARTÍCULOS -->
    <div
      v-if="activeTab === 'posts'"
      class="admin-card"
    >
      <div class="blog-admin-filters">
        <input
          v-model="qPosts"
          type="search"
          placeholder="Buscar por título, slug o etiqueta..."
          class="blog-admin-search"
        >
        <select v-model="filterEstado">
          <option value="todos">
            Todos los estados
          </option>
          <option value="publicado">
            Publicados
          </option>
          <option value="borrador">
            Borradores
          </option>
        </select>
        <select v-model="filterCategoria">
          <option value="todas">
            Todas las categorías
          </option>
          <option
            v-for="cat in categoryOptions"
            :key="cat"
            :value="cat"
          >
            {{ cat }}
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
        /> Cargando artículos…
      </div>

      <div
        v-else-if="!filteredPosts.length"
        class="admin-empty"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-newspaper"
        />
        No hay artículos aún. Haz clic en <strong>Nuevo artículo</strong> para escribir el primero.
      </div>

      <div
        v-else
        class="admin-table-wrap"
      >
        <table class="admin-table">
          <thead>
            <tr>
              <th>Artículo</th>
              <th>Categoría</th>
              <th>Estado</th>
              <th>Vistas</th>
              <th>Fecha</th>
              <th style="text-align: right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="p in filteredPosts"
              :key="p.id"
            >
              <td>
                <div class="post-row-title">
                  <img
                    v-if="p.portada_url"
                    :src="p.portada_url"
                    :alt="p.titulo"
                    class="post-row-thumb"
                  >
                  <div>
                    <strong>{{ p.titulo }}</strong>
                    <span
                      v-if="p.destacado"
                      class="post-star"
                      title="Destacado"
                    ><i
                      aria-hidden="true"
                      class="fa-solid fa-star"
                    /></span>
                    <div class="post-row-slug">
                      /blog/{{ p.slug }} · {{ p.tiempo_lectura_min || 1 }} min
                    </div>
                  </div>
                </div>
              </td>
              <td>{{ p.categoria }}</td>
              <td>
                <button
                  type="button"
                  :class="['status-pill', p.estado === 'publicado' ? 'is-ok' : 'is-draft']"
                  :title="p.estado === 'publicado' ? 'Clic para pasar a borrador' : 'Clic para publicar'"
                  @click="onQuickToggleEstado(p)"
                >
                  {{ p.estado === 'publicado' ? 'Publicado' : 'Borrador' }}
                </button>
              </td>
              <td>{{ (p.vistas || 0).toLocaleString('es-BO') }}</td>
              <td>{{ fmtDate(p.publicado_en || p.updated_at) }}</td>
              <td style="text-align: right; white-space: nowrap">
                <a
                  v-if="p.estado === 'publicado'"
                  :href="`/blog/${p.slug}`"
                  target="_blank"
                  rel="noopener"
                  class="admin-btn admin-btn--ghost admin-btn--sm"
                  title="Ver publicado"
                >
                  <i
                    aria-hidden="true"
                    class="fa-solid fa-eye"
                  />
                </a>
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
                  @click="onDeletePost(p)"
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

    <!-- TAB COMENTARIOS -->
    <div
      v-else
      class="admin-card"
    >
      <div class="blog-admin-filters">
        <select v-model="filterComEstado">
          <option value="pendiente">
            Pendientes ({{ pendingCommentsCount }})
          </option>
          <option value="aprobado">
            Aprobados
          </option>
          <option value="oculto">
            Ocultos
          </option>
          <option value="todos">
            Todos ({{ comentarios.length }})
          </option>
        </select>
      </div>

      <div
        v-if="!filteredComentarios.length"
        class="admin-empty"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-comments"
        />
        No hay comentarios en este filtro.
      </div>

      <div
        v-else
        class="comments-mod-list"
      >
        <article
          v-for="c in filteredComentarios"
          :key="c.id"
          class="comment-mod-card"
        >
          <div class="comment-mod-head">
            <div>
              <strong>{{ c.autor_nombre }}</strong>
              <span
                v-if="c.autor_email"
                class="comment-mod-email"
              > · {{ c.autor_email }}</span>
              <div class="comment-mod-meta">
                En:
                <a
                  v-if="postTitleById.get(c.post_id)"
                  :href="`/blog/${postTitleById.get(c.post_id)?.slug}`"
                  target="_blank"
                  rel="noopener"
                >{{ postTitleById.get(c.post_id)?.titulo }}</a>
                <span v-else>{{ c.post_id }}</span>
                · {{ fmtDate(c.created_at) }}
              </div>
            </div>
            <span :class="['status-pill', c.estado === 'aprobado' ? 'is-ok' : c.estado === 'oculto' ? 'is-off' : 'is-draft']">
              {{ c.estado }}
            </span>
          </div>

          <p class="comment-mod-body">
            {{ c.contenido }}
          </p>

          <div class="comment-mod-reply">
            <textarea
              v-model="replyDraft[c.id]"
              rows="2"
              placeholder="Respuesta oficial de LexGeoCat (opcional)..."
            />
          </div>

          <div class="comment-mod-actions">
            <button
              v-if="c.estado !== 'aprobado'"
              type="button"
              class="admin-btn admin-btn--sm"
              @click="onModerateComment(c, 'aprobado')"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-check"
              /> Aprobar
            </button>
            <button
              type="button"
              class="admin-btn admin-btn--outline admin-btn--sm"
              @click="onSaveCommentReply(c)"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-reply"
              /> Guardar respuesta
            </button>
            <button
              v-if="c.estado !== 'oculto'"
              type="button"
              class="admin-btn admin-btn--outline admin-btn--sm"
              @click="onModerateComment(c, 'oculto')"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-eye-slash"
              /> Ocultar
            </button>
            <button
              type="button"
              class="admin-btn admin-btn--danger admin-btn--sm"
              @click="onDeleteComment(c)"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-trash"
              /> Eliminar
            </button>
          </div>
        </article>
      </div>
    </div>

    <!-- MODAL EDITOR DE ARTÍCULO -->
    <Teleport to="body">
      <div
        v-if="editorOpen"
        class="admin-modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Editor de artículo"
        @click.self="editorOpen = false"
      >
        <div class="admin-modal admin-modal--xl">
          <div class="admin-modal-head">
            <h3>{{ editingId ? 'Editar artículo' : 'Nuevo artículo' }}</h3>
            <button
              type="button"
              class="admin-btn admin-btn--ghost admin-btn--sm"
              aria-label="Cerrar"
              @click="editorOpen = false"
            >
              <i
                aria-hidden="true"
                class="fa-solid fa-xmark"
              />
            </button>
          </div>

          <form
            class="admin-modal-body admin-form"
            @submit.prevent="onSavePost"
          >
            <div class="admin-form-row">
              <label>
                Título *
                <input
                  v-model="form.titulo"
                  type="text"
                  required
                  placeholder="Ej. Guía práctica de usucapión en Bolivia"
                  @input="onTitleInput"
                >
              </label>
              <label>
                Slug (URL: /blog/...) *
                <input
                  v-model="form.slug"
                  type="text"
                  required
                  placeholder="guia-practica-usucapion-bolivia"
                  @input="slugManuallyEdited = true"
                >
              </label>
            </div>

            <div class="admin-form-row">
              <label>
                Categoría
                <select v-model="form.categoria">
                  <option
                    v-for="cat in categoryOptions"
                    :key="cat"
                    :value="cat"
                  >
                    {{ cat }}
                  </option>
                </select>
              </label>
              <label>
                Autor
                <select v-model="form.autor_id">
                  <option value="">
                    — Sin autor asignado —
                  </option>
                  <option
                    v-for="prof in profesionales"
                    :key="prof.id"
                    :value="prof.id"
                  >
                    {{ prof.nombre }} ({{ prof.cargo }})
                  </option>
                </select>
              </label>
            </div>

            <div class="admin-form-row">
              <label>
                Etiquetas (separadas por coma)
                <input
                  v-model="form.etiquetasText"
                  type="text"
                  placeholder="usucapión, derechos reales, catastro, Bolivia"
                >
              </label>
              <label>
                Estado de publicación
                <select v-model="form.estado">
                  <option value="borrador">Borrador (solo visible en Admin)</option>
                  <option value="publicado">Publicado (visible en /blog)</option>
                </select>
              </label>
            </div>

            <label>
              Resumen / Extracto (SEO y tarjetas)
              <textarea
                v-model="form.resumen"
                rows="2"
                placeholder="Breve descripción de 1 a 2 líneas..."
              />
            </label>

            <StorageImageUploader
              v-model="form.portada_url"
              v-model:storage-path="form.portada_path"
              folder="blog"
              label="Imagen de portada (WebP automático)"
            />

            <div>
              <div class="field-lbl">
                Contenido del artículo
              </div>
              <RichTextEditor
                v-model="form.contenido_html"
                folder="blog"
                placeholder="Redacta el artículo técnico, inserta títulos H2/H3, tablas, listas o sube imágenes..."
                min-height="360px"
              />
            </div>

            <div class="post-checks">
              <label class="post-chk">
                <input
                  v-model="form.destacado"
                  type="checkbox"
                >
                <span>Destacar en la parte superior del blog</span>
              </label>
              <label class="post-chk">
                <input
                  v-model="form.permitir_comentarios"
                  type="checkbox"
                >
                <span>Permitir comentarios en este artículo</span>
              </label>
            </div>

            <div class="admin-modal-actions">
              <button
                type="button"
                class="admin-btn admin-btn--outline"
                @click="editorOpen = false"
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
                {{ saving ? 'Guardando…' : form.estado === 'publicado' ? 'Guardar y publicar' : 'Guardar borrador' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.blog-admin-head-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.blog-admin-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.blog-admin-tab {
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

.blog-admin-tab.is-active {
  background: var(--copper-lt);
  border-color: var(--copper-border);
  color: var(--copper);
}

.blog-admin-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.blog-admin-filters input,
.blog-admin-filters select {
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg2);
  color: var(--text);
  font-size: 0.85rem;
}

.blog-admin-search {
  flex: 1;
  min-width: 220px;
}

.post-row-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.post-row-thumb {
  width: 52px;
  height: 36px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
  border: 1px solid var(--border);
}

.post-row-slug {
  font-size: 0.74rem;
  color: var(--text3);
  font-family: var(--font-mono);
}

.post-star {
  margin-left: 6px;
  color: var(--adv);
  font-size: 0.78rem;
}

.status-pill {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  border: 1px solid transparent;
  cursor: pointer;
  text-transform: capitalize;
}

.status-pill.is-ok {
  background: var(--ok-bg);
  color: var(--ok);
  border-color: var(--ok-borde);
}

.status-pill.is-draft {
  background: var(--adv-bg);
  color: var(--adv);
  border-color: var(--adv-borde);
}

.status-pill.is-off {
  background: var(--bg2);
  color: var(--text3);
  border-color: var(--border);
}

.comments-mod-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.comment-mod-card {
  padding: 16px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg2);
}

.comment-mod-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 8px;
}

.comment-mod-email {
  color: var(--text3);
  font-size: 0.82rem;
}

.comment-mod-meta {
  font-size: 0.78rem;
  color: var(--text3);
  margin-top: 2px;
}

.comment-mod-body {
  margin: 0 0 12px;
  color: var(--text);
  font-size: 0.9rem;
  line-height: 1.55;
  white-space: pre-wrap;
}

.comment-mod-reply textarea {
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text);
  font-size: 0.84rem;
  margin-bottom: 10px;
}

.comment-mod-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.admin-modal--xl {
  max-width: 960px;
  width: 96vw;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
}

.admin-modal--xl .admin-modal-body {
  overflow-y: auto;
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

.post-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
}

.post-chk {
  flex-direction: row !important;
  align-items: center;
  gap: 8px !important;
  text-transform: none !important;
  letter-spacing: normal !important;
  font-weight: 500 !important;
  font-size: 0.86rem !important;
  cursor: pointer;
}

.post-chk input {
  width: auto;
}
</style>
