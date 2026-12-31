<template>
  <div id="admin-app">
    <div
      v-if="loading"
      class="admin-boot"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-spinner fa-spin"
      />
    </div>
    <template v-else>
      <div
        v-if="user"
        class="admin-mob-bar"
      >
        <button
          type="button"
          class="admin-mob-bar__btn"
          aria-label="Abrir menú de navegación"
          :aria-expanded="drawerOpen"
          aria-controls="admin-sidebar"
          @click="drawerOpen = true"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-bars"
          />
        </button>
        <router-link
          to="/admin"
          class="admin-mob-bar__brand"
        >
          <img
            :src="isotipo"
            alt=""
            aria-hidden="true"
          >
          <span>LexGeoCat Admin</span>
        </router-link>
        <button
          type="button"
          class="admin-mob-bar__btn"
          :aria-label="esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          @click="alternarEsquema"
        >
          <i
            aria-hidden="true"
            :class="esOscuro ? 'fa-solid fa-sun' : 'fa-solid fa-moon'"
          />
        </button>
      </div>
      <div
        v-if="user && drawerOpen"
        class="admin-drawer-backdrop"
        aria-hidden="true"
        @click="drawerOpen = false"
      />
      <aside
        v-if="user"
        id="admin-sidebar"
        class="admin-sidebar"
        :class="{ 'is-open': drawerOpen }"
      >
        <div class="admin-sidebar__header">
          <router-link
            to="/admin"
            class="admin-brand"
            @click="drawerOpen = false"
          >
            <img
              :src="isotipo"
              alt=""
              aria-hidden="true"
              class="admin-brand__logo"
            >
            <div>
              <span class="admin-brand__mark">Lex<span class="geo">Geo</span><span class="cat">Cat</span></span>
              <span class="admin-brand__sub">Panel administrativo</span>
            </div>
          </router-link>
          <button
            type="button"
            class="admin-sidebar__close"
            aria-label="Cerrar menú"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-xmark"
            />
          </button>
        </div>
        <nav
          class="admin-sidebar__nav"
          aria-label="Navegación del panel administrativo"
        >
          <div class="admin-nav-group">
            General
          </div>
          <router-link
            to="/admin"
            exact-active-class="router-link-active"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-gauge-high"
            />
            <span>Resumen</span>
          </router-link>
          <router-link
            to="/admin/visitas"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-chart-line"
            />
            <span>Visitas</span>
          </router-link>

          <div class="admin-nav-group">
            Contenido y CMS
          </div>
          <router-link
            to="/admin/blog"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-newspaper"
            />
            <span>Blog y Comentarios</span>
            <span
              v-if="pendingComCount > 0"
              class="admin-nav-badge"
            >{{ pendingComCount }}</span>
          </router-link>
          <router-link
            to="/admin/paginas"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-file-lines"
            />
            <span>Páginas y Home</span>
          </router-link>
          <router-link
            to="/admin/especialidades"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-tags"
            />
            <span>Especialidades</span>
          </router-link>
          <router-link
            to="/admin/profesionales"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-users"
            />
            <span>Profesionales</span>
          </router-link>
          <router-link
            to="/admin/normativa"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-gavel"
            />
            <span>Normativa</span>
          </router-link>

          <div class="admin-nav-group">
            Negocio
          </div>
          <router-link
            to="/admin/servicios"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-briefcase"
            />
            <span>Servicios</span>
          </router-link>
          <router-link
            to="/admin/cotizaciones"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-file-invoice"
            />
            <span>Cotizaciones</span>
            <span
              v-if="pendingCotCount > 0"
              class="admin-nav-badge"
            >{{ pendingCotCount }}</span>
          </router-link>
          <router-link
            to="/admin/factores"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-sliders"
            />
            <span>Factores</span>
          </router-link>

          <div class="admin-nav-group">
            Sistema
          </div>
          <router-link
            to="/admin/configuracion"
            class="admin-nav-link"
            @click="drawerOpen = false"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-gear"
            />
            <span>Configuración y Menú</span>
          </router-link>
        </nav>
        <div class="admin-sidebar__footer">
          <button
            type="button"
            class="admin-btn admin-btn--outline admin-btn--sm"
            @click="alternarEsquema"
          >
            <i
              aria-hidden="true"
              :class="esOscuro ? 'fa-solid fa-sun' : 'fa-solid fa-moon'"
            />
            {{ esOscuro ? 'Modo claro' : 'Modo oscuro' }}
          </button>
          <a
            href="/"
            class="admin-btn admin-btn--outline admin-btn--sm"
            target="_blank"
            rel="noopener"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-arrow-up-right-from-square"
            />
            Ver sitio público
          </a>
          <div class="admin-sidebar__user">
            <i
              aria-hidden="true"
              class="fa-solid fa-circle-user"
            />
            <span class="admin-sidebar__email">{{ user.email }}</span>
          </div>
          <button
            type="button"
            class="admin-btn admin-btn--outline admin-btn--sm"
            @click="onSignOut"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-right-from-bracket"
            />
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main
        class="admin-main"
        :class="{ 'admin-main--full': !user }"
      >
        <div
          v-if="user && !isAdmin"
          class="admin-role-warn"
          role="alert"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-shield-halved"
          />
          <div>
            <strong>Rol administrador pendiente:</strong>
            Tu cuenta aún no tiene <code>app_metadata.role = "admin"</code>. Tras ejecutar
            <code>supabase/05_security_hardening.sql</code>, asigna el rol a
            <code>{{ user.email }}</code> y vuelve a iniciar sesión.
          </div>
        </div>
        <router-view
          @cotizaciones-changed="refreshPendingCount"
          @comentarios-changed="refreshPendingComments"
        />
      </main>
      <AdminConfirmModal />
      <div
        v-if="toast"
        :class="['admin-toast', toast.type, { 'is-leaving': toast.leaving }]"
        role="status"
        aria-live="polite"
      >
        <i
          aria-hidden="true"
          :class="toast.type === 'error' ? 'fa-solid fa-circle-exclamation' : 'fa-solid fa-circle-check'"
        />
        <span>{{ toast.message }}</span>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAdminAuth } from './composables/useAdminAuth'
import { useAdminToast } from './composables/useAdminToast'
import { useTheme } from '../shared/composables/useTheme'
import { fetchCotizacionesPendientesCount } from '../lib/queries/cotizaciones'
import { fetchBlogComentariosPendientesCount } from '../lib/queries/blog'
import AdminConfirmModal from './components/AdminConfirmModal.vue'
import isotipo from '@/assets/img/isotipo-sm.webp'
import '../assets/css/icons-admin.css'

const { user, isAdmin, loading, signOut, onSessionExpired } = useAdminAuth()
const { toast } = useAdminToast()
const { esOscuro, alternarEsquema } = useTheme()
const router = useRouter()
const route = useRoute()

const drawerOpen = ref(false)
const pendingCotCount = ref(0)
const pendingComCount = ref(0)
let unbindExpired: (() => void) | null = null

async function refreshPendingCount() {
  if (!user.value) return
  try {
    pendingCotCount.value = await fetchCotizacionesPendientesCount()
  } catch {
    pendingCotCount.value = 0
  }
}

async function refreshPendingComments() {
  if (!user.value) return
  try {
    pendingComCount.value = await fetchBlogComentariosPendientesCount()
  } catch {
    pendingComCount.value = 0
  }
}

watch(user, (u) => {
  if (u) {
    refreshPendingCount()
    refreshPendingComments()
  } else {
    pendingCotCount.value = 0
    pendingComCount.value = 0
  }
})

watch(
  () => route.path,
  () => {
    drawerOpen.value = false
  },
)

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && drawerOpen.value) drawerOpen.value = false
}

onMounted(() => {
  document.addEventListener('keydown', onKeyDown)
  unbindExpired = onSessionExpired(() => {
    if (route.path.startsWith('/admin') && route.name !== 'admin-login') {
      router.push({ name: 'admin-login' })
    }
  })
  if (user.value) {
    refreshPendingCount()
    refreshPendingComments()
  }
})

onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown)
  if (unbindExpired) unbindExpired()
})

async function onSignOut() {
  drawerOpen.value = false
  await signOut()
  router.push('/admin/login')
}
</script>

<style lang="scss">
#admin-app {
  display: flex;
  min-height: 100vh;
  font-family: var(--font-body);
  background: var(--bg2);
  color: var(--text);
}

.admin-boot {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  font-size: 1.6rem;
  color: var(--copper);
}

.admin-sidebar {
  width: 250px;
  flex-shrink: 0;
  background: var(--nav-bg);
  color: var(--nav-texto);
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 0;
  height: 100vh;
  border-right: 1px solid var(--nav-borde);

  &__header {
    padding: 24px 20px;
    border-bottom: 1px solid var(--nav-borde);
  }

  &__nav {
    flex: 1;
    padding: 12px 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    overflow-y: auto;
  }

  &__footer {
    padding: 16px 18px 20px;
    border-top: 1px solid var(--nav-borde);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  &__user {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--nav-texto-mutado);
    font-size: 0.8rem;

    i {
      color: var(--nav-texto-cab);
      font-size: 1rem;
    }
  }

  &__email {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.admin-brand {
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 10px;

  &__logo {
    width: 34px;
    height: 34px;
    object-fit: contain;
    flex-shrink: 0;
    display: block;
    transition: filter 0.25s var(--ease);

    [data-nav-claro='true'] & {
      filter: brightness(0.68) contrast(1.32) saturate(1.16)
        drop-shadow(0 1px 1.5px rgb(15 23 42 / 26%));
    }
  }

  &__mark {
    font-family: var(--font-display);
    font-size: 1.3rem;
    font-weight: 800;
    color: var(--nav-brand-lex);

    .geo,
    .cat {
      color: inherit;
    }
  }

  &__sub {
    display: block;
    margin-top: 2px;
    font-family: var(--font-heading);
    font-size: 0.62rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--nav-texto-mutado);
  }
}

.admin-nav-group {
  margin: 12px 10px 4px;
  font-family: var(--font-heading);
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--nav-texto-mutado);
  opacity: 0.75;

  &:first-child {
    margin-top: 2px;
  }
}

.admin-nav-link {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--nav-texto);
  text-decoration: none;
  padding: 10px 14px;
  border-radius: 8px;
  font-family: var(--font-heading);
  font-size: 0.85rem;
  font-weight: 600;
  transition: all 0.18s;

  i {
    width: 16px;
    text-align: center;
    font-size: 0.85rem;
  }

  &:hover {
    background: var(--nav-hover);
    color: var(--nav-hover-texto);
  }

  &.router-link-active {
    background: var(--nav-activo-bg);
    color: var(--nav-activo-texto);
    box-shadow: var(--nav-activo-sombra);
  }
}

.admin-main {
  flex: 1;
  padding: 32px 36px 60px;
  overflow-y: auto;
  max-width: 1280px;

  &--full {
    max-width: none;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

.admin-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--r);
  box-shadow: var(--sh);
  padding: 24px;
  margin-bottom: 20px;
}

.admin-page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;

  h1 {
    font-family: var(--font-display);
    font-size: 1.7rem;
    font-weight: 400;
    color: var(--text);
    margin-bottom: 4px;
  }

  p {
    font-size: 0.85rem;
    color: var(--text2);
  }
}

.admin-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 16px;
  border: 1px solid transparent;
  border-radius: 8px;
  font-family: var(--font-heading);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.18s;
  background: var(--primario);
  color: #fff;

  &:hover { background: var(--primario-h); transform: translateY(-1px); }
  &:active { transform: translateY(0); }

  &--sm { padding: 6px 12px; font-size: 0.75rem; }

  &--danger { background: #c0392b; }
  &--danger:hover { background: #d9483a; }

  &--outline {
    background: transparent;
    border-color: var(--border3);
    color: var(--text2);
  }
  &--outline:hover { border-color: var(--copper); color: var(--copper); background: var(--copper-lt); }

  &--ghost {
    background: transparent;
    color: var(--text2);
  }
  &--ghost:hover { color: var(--copper); }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none !important;
  }
}

.admin-sidebar .admin-btn--outline {
  border-color: var(--nav-borde);
  color: var(--nav-texto);
}
.admin-sidebar .admin-btn--outline:hover {
  border-color: var(--nav-accent, var(--copper));
  color: var(--nav-hover-texto);
  background: var(--nav-hover);
}

.admin-nav-badge {
  margin-left: auto;
  background: var(--primario);
  color: #fff;
  font-size: 0.68rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 99px;
  line-height: 1.2;
}

.admin-mob-bar {
  display: none;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 54px;
  padding: 0 12px;
  background: var(--nav-bg-solido);
  border-bottom: 1px solid var(--nav-borde);
  color: var(--nav-texto);
  align-items: center;
  justify-content: space-between;
  z-index: 450;

  &__brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--nav-brand-lex);
    font-family: var(--font-heading);
    font-size: 0.9rem;
    font-weight: 700;

    img {
      width: 26px;
      height: 26px;
      object-fit: contain;
    }
  }

  &__btn {
    width: 38px;
    height: 38px;
    display: grid;
    place-items: center;
    border-radius: 8px;
    border: 1px solid var(--nav-borde);
    background: var(--nav-pill-bg);
    color: var(--nav-texto);
    cursor: pointer;
    font-size: 0.95rem;
  }
}

.admin-drawer-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  background: rgb(0 0 0 / 50%);
  z-index: 480;
}

.admin-sidebar__close {
  display: none;
  background: transparent;
  border: 1px solid var(--nav-borde);
  color: var(--nav-texto);
  width: 32px;
  height: 32px;
  border-radius: 8px;
  cursor: pointer;
  margin-left: auto;
  flex-shrink: 0;
}

.admin-role-warn {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 18px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--adv-borde);
  background: var(--adv-bg);
  color: var(--text);
  font-size: 0.84rem;
  line-height: 1.45;

  i {
    color: var(--adv);
    margin-top: 2px;
  }

  code {
    font-family: var(--font-mono);
    font-size: 0.78rem;
  }
}

.admin-table-wrap {
  overflow-x: auto;
  border-radius: var(--r);
  border: 1px solid var(--border);
}

.admin-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
  min-width: 640px;

  th, td {
    text-align: left;
    padding: 11px 14px;
    border-bottom: 1px solid var(--border);
    vertical-align: middle;
  }

  th {
    font-family: var(--font-heading);
    font-weight: 700;
    color: var(--text3);
    font-size: 0.66rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    background: var(--bg2);
  }

  tbody tr:hover td { background: var(--bg2); }
  tbody tr:last-child td { border-bottom: none; }
}

.admin-form {
  display: flex;
  flex-direction: column;
  gap: 16px;

  label {
    font-family: var(--font-heading);
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text2);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  input, textarea, select {
    padding: 9px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    font-size: 0.88rem;
    font-family: var(--font-body);
    color: var(--text);
    background: var(--bg2);
    text-transform: none;
    letter-spacing: normal;
    font-weight: 400;
    transition: all 0.18s;

    &:focus {
      outline: none;
      border-color: var(--copper);
      background: var(--card);
      box-shadow: var(--sh-copper);
    }
  }

  textarea { min-height: 90px; resize: vertical; }
}

.admin-form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;

  @media (width <= 720px) {
    grid-template-columns: 1fr;
  }
}

.admin-empty {
  text-align: center;
  color: var(--text3);
  padding: 48px 20px;
  font-size: 0.88rem;

  i { font-size: 1.6rem; display: block; margin-bottom: 10px; color: var(--border3); }
}

.admin-error {
  background: rgb(192 57 43 / 8%);
  border: 1px solid rgb(192 57 43 / 25%);
  color: #c0392b;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 0.82rem;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.admin-toast {
  position: fixed;
  bottom: 24px;
  right: 24px;
  background: var(--color-bg-primary);
  color: #fff;
  padding: 12px 18px;
  border-radius: 8px;
  box-shadow: var(--sh2);
  font-size: 0.85rem;
  font-family: var(--font-heading);
  font-weight: 600;
  z-index: 9999;
  display: flex;
  align-items: center;
  gap: 8px;
  /* D. Slide-up + fade-in, fade-out antes del setTimeout. */
  animation: admin-toast-in 0.32s var(--ease-out) both;
  will-change: transform, opacity;

  i { color: var(--color-success); }
  &.error i { color: #ff6b5b; }
}

@keyframes admin-toast-in {
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes admin-toast-out {
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(16px) scale(0.96);
  }
}

.admin-toast.is-leaving {
  animation: admin-toast-out 0.28s var(--ease-out) both;
  pointer-events: none;
}

.admin-loading {
  text-align: center;
  padding: 48px;
  color: var(--text3);
  font-size: 1.4rem;
}

.admin-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.66rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 3px 9px;
  border-radius: 5px;

  &--on { background: rgb(34 197 94 / 12%); color: #16a34a; }
  &--off { background: rgb(150 150 150 / 14%); color: var(--text3); }
}

.admin-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgb(10 12 16 / 55%);
  backdrop-filter: blur(4px);
  z-index: 9000;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 40px 20px;
  overflow-y: auto;
  /* C. Animación de entrada consistente con el modal público. */
  animation: admin-modal-overlay-in 0.22s var(--ease-out) both;
  will-change: opacity;
}

.admin-modal {
  width: 100%;
  max-width: 640px;
  background: var(--card);
  border-radius: var(--rl);
  box-shadow: var(--sh3);
  overflow: hidden;
  animation: admin-modal-in 0.26s var(--ease-out) both;
  will-change: transform, opacity;
}

@keyframes admin-modal-overlay-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes admin-modal-in {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.admin-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
  background: var(--bg2);
  border-bottom: 1px solid var(--border);

  h3 {
    font-family: var(--font-heading);
    font-size: 1rem;
    font-weight: 700;
  }
}

.admin-modal-body {
  padding: 22px;
  max-height: 70vh;
  overflow-y: auto;
}

.admin-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 18px;
  margin-top: 4px;
  border-top: 1px solid var(--border);
}

@media (width <= 880px) {
  .admin-mob-bar {
    display: flex;
  }

  .admin-drawer-backdrop {
    display: block;
  }

  .admin-sidebar {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 500;
    transform: translateX(-100%);
    transition: transform 0.25s var(--ease);
    box-shadow: var(--sh3);

    &.is-open {
      transform: translateX(0);
    }

    &__header {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    &__close {
      display: inline-grid;
      place-items: center;
    }
  }

  .admin-main { padding: 72px 16px 50px; }
}
.admin-page-head__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.admin-btn--icon {
  padding: 9px 11px;
  position: relative;

  &[data-tooltip]:hover::after {
    content: attr(data-tooltip);
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    background: var(--color-bg-primary);
    color: #fff;
    font-family: var(--font-body);
    font-size: 0.72rem;
    font-weight: 500;
    text-transform: none;
    letter-spacing: normal;
    padding: 6px 10px;
    border-radius: 6px;
    white-space: nowrap;
    box-shadow: var(--sh2);
    z-index: 20;
    pointer-events: none;
  }

  &[data-tooltip]:hover::before {
    content: '';
    position: absolute;
    top: calc(100% + 3px);
    right: 12px;
    border: 5px solid transparent;
    border-bottom-color: var(--color-bg-primary);
    z-index: 20;
    pointer-events: none;
  }
}

/* ── Clases compartidas entre NormativaAdmin y ServiciosAdmin ──────────────── */

.admin-filter-select {
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 0.85rem;
  background: var(--bg2);
  color: var(--text);
}

.admin-count {
  font-size: 0.78rem;
  color: var(--text3);
  margin-left: auto;
  white-space: nowrap;
}

.admin-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.78rem;
  color: var(--copper);
  font-weight: 600;
}

.admin-link-btn {
  background: none;
  border: none;
  color: var(--copper);
  text-decoration: underline;
  cursor: pointer;
  font-size: 0.76rem;
  margin-left: 6px;
}

.admin-hint {
  font-size: 0.76rem;
  color: var(--text3);
  display: flex;
  align-items: center;
  gap: 6px;

  i { color: var(--copper); }
}

.admin-img-preview {
  width: 56px;
  height: 56px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--border);
  flex-shrink: 0;
  display: block;

  &--placeholder {
    width: 56px;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--copper-lt);
    border-radius: 8px;
    border: 1px solid var(--border);
    color: var(--copper);
    font-size: 1.2rem;
    flex-shrink: 0;
  }
}

.admin-img-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 10px 12px;
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 8px;

  &--error {
    border-color: #c0392b;
    background: rgb(192 57 43 / 5%);
  }
}

.admin-img-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  min-width: 0;
}

/* Modal pequeño (confirmación de borrado) */
.admin-modal--sm {
  max-width: 460px;
}

/* Barra de progreso indeterminada durante upload */
.admin-progress-bar {
  width: 100%;
  height: 4px;
  background: var(--border);
  border-radius: 4px;
  overflow: hidden;
}

.admin-progress-bar__fill {
  height: 100%;
  width: 40%;
  background: var(--copper);
  border-radius: 4px;
  animation: admin-progress-indeterminate 1.4s ease-in-out infinite;
  will-change: transform;
}

@keyframes admin-progress-indeterminate {
  0%   { transform: translateX(-100%); }
  50%  { transform: translateX(130%); }
  100% { transform: translateX(300%); }
}
</style>