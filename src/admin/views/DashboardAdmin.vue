<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { SITE } from '../../config/site'
import {
  fetchBlogComentariosPendientesCount,
  fetchBlogPostsAdmin,
  fetchCotizacionesAdmin,
  fetchNormativaAdmin,
  fetchProfesionalesAdmin,
  fetchServiciosAdmin,
} from '../../lib/queries'
import { getAdminAccessToken } from '../shared/authToken'
import type { Cotizacion } from '../../types/supabase'

const loading = ref(true)
const serviciosActivos = ref(0)
const serviciosTotal = ref(0)
const normasActivas = ref(0)
const normasTotal = ref(0)
const cotPendientes = ref(0)
const cotTotal = ref(0)
const blogPublicados = ref(0)
const blogTotal = ref(0)
const comentariosPendientes = ref(0)
const profesionalesActivos = ref(0)
const recientes = ref<Cotizacion[]>([])
const visitasHoy = ref<number | null>(null)
const enLinea = ref<number | null>(null)
const vistasSemana = ref<number | null>(null)

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-BO', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function loadDashboard() {
  loading.value = true
  try {
    const [sv, nm, cot, posts, comPend, profs] = await Promise.all([
      fetchServiciosAdmin().catch(() => []),
      fetchNormativaAdmin().catch(() => []),
      fetchCotizacionesAdmin(100).catch(() => []),
      fetchBlogPostsAdmin().catch(() => []),
      fetchBlogComentariosPendientesCount().catch(() => 0),
      fetchProfesionalesAdmin().catch(() => []),
    ])
    serviciosTotal.value = sv.length
    serviciosActivos.value = sv.filter((x) => x.activo).length
    normasTotal.value = nm.length
    normasActivas.value = nm.filter((x) => x.activo).length
    cotTotal.value = cot.length
    const pend = cot.filter((x) => !x.contactado)
    cotPendientes.value = pend.length
    recientes.value = pend.slice(0, 6)
    blogTotal.value = posts.length
    blogPublicados.value = posts.filter((p) => p.estado === 'publicado').length
    comentariosPendientes.value = comPend
    profesionalesActivos.value = profs.filter((p) => p.activo).length
  } finally {
    loading.value = false
  }

  try {
    const token = await getAdminAccessToken()
    const res = await fetch(`${SITE.worker}/admin/visitas?site=all&rango=7d`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      const data = (await res.json()) as {
        kpis?: { vistasHoy?: number; enLinea?: number; vistas?: number }
      }
      visitasHoy.value = Number(data?.kpis?.vistasHoy ?? 0)
      enLinea.value = Number(data?.kpis?.enLinea ?? 0)
      vistasSemana.value = Number(data?.kpis?.vistas ?? 0)
    }
  } catch {
    /* analítica opcional si el worker aún no se desplegó */
  }
}

onMounted(loadDashboard)
</script>

<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>Panel de control</h1>
        <p>Resumen operativo en tiempo real de LexGeoCat (sitio principal, blog y leads).</p>
      </div>
      <div class="admin-page-head__actions">
        <button
          type="button"
          class="admin-btn admin-btn--outline admin-btn--sm"
          :disabled="loading"
          @click="loadDashboard"
        >
          <i
            aria-hidden="true"
            :class="loading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-rotate-right'"
          />
          Actualizar
        </button>
      </div>
    </div>

    <div class="dash-kpis">
      <router-link
        to="/admin/visitas"
        class="dash-kpi"
      >
        <div class="dash-kpi__icon dash-kpi__icon--blue">
          <i
            aria-hidden="true"
            class="fa-solid fa-chart-line"
          />
        </div>
        <div class="dash-kpi__body">
          <span class="dash-kpi__lbl">Visitas hoy / En línea</span>
          <strong class="dash-kpi__val">
            {{ visitasHoy !== null ? visitasHoy.toLocaleString('es-BO') : '—' }}
            <small v-if="enLinea !== null">· {{ enLinea }} activos</small>
          </strong>
          <span
            v-if="vistasSemana !== null"
            class="dash-kpi__sub"
          >{{ vistasSemana.toLocaleString('es-BO') }} en últimos 7 días</span>
        </div>
      </router-link>

      <router-link
        to="/admin/cotizaciones"
        class="dash-kpi"
      >
        <div class="dash-kpi__icon dash-kpi__icon--amber">
          <i
            aria-hidden="true"
            class="fa-solid fa-file-invoice"
          />
        </div>
        <div class="dash-kpi__body">
          <span class="dash-kpi__lbl">Cotizaciones pendientes</span>
          <strong class="dash-kpi__val">{{ cotPendientes }}</strong>
          <span class="dash-kpi__sub">{{ cotTotal }} registradas en total</span>
        </div>
      </router-link>

      <router-link
        to="/admin/servicios"
        class="dash-kpi"
      >
        <div class="dash-kpi__icon dash-kpi__icon--green">
          <i
            aria-hidden="true"
            class="fa-solid fa-briefcase"
          />
        </div>
        <div class="dash-kpi__body">
          <span class="dash-kpi__lbl">Servicios activos</span>
          <strong class="dash-kpi__val">{{ serviciosActivos }}</strong>
          <span class="dash-kpi__sub">{{ serviciosTotal }} en catálogo</span>
        </div>
      </router-link>

      <router-link
        to="/admin/normativa"
        class="dash-kpi"
      >
        <div class="dash-kpi__icon dash-kpi__icon--violet">
          <i
            aria-hidden="true"
            class="fa-solid fa-gavel"
          />
        </div>
        <div class="dash-kpi__body">
          <span class="dash-kpi__lbl">Normas publicadas</span>
          <strong class="dash-kpi__val">{{ normasActivas }}</strong>
          <span class="dash-kpi__sub">{{ normasTotal }} en biblioteca</span>
        </div>
      </router-link>
      <router-link
        to="/admin/blog"
        class="dash-kpi"
      >
        <div class="dash-kpi__icon dash-kpi__icon--blue">
          <i
            aria-hidden="true"
            class="fa-solid fa-newspaper"
          />
        </div>
        <div class="dash-kpi__body">
          <span class="dash-kpi__lbl">Blog propio</span>
          <strong class="dash-kpi__val">{{ blogPublicados }}</strong>
          <span class="dash-kpi__sub">
            {{ blogTotal }} artículos · {{ comentariosPendientes }} comentarios pendientes
          </span>
        </div>
      </router-link>

      <router-link
        to="/admin/profesionales"
        class="dash-kpi"
      >
        <div class="dash-kpi__icon dash-kpi__icon--green">
          <i
            aria-hidden="true"
            class="fa-solid fa-users"
          />
        </div>
        <div class="dash-kpi__body">
          <span class="dash-kpi__lbl">Profesionales</span>
          <strong class="dash-kpi__val">{{ profesionalesActivos }}</strong>
          <span class="dash-kpi__sub">Perfiles publicados por especialidad</span>
        </div>
      </router-link>
    </div>

    <div class="admin-card">
      <div
        class="admin-page-head"
        style="margin-bottom: 14px"
      >
        <div>
          <h2 style="font-size: 1.15rem; font-family: var(--font-heading); font-weight: 700">
            Accesos rápidos
          </h2>
        </div>
      </div>
      <div class="dash-quick">
        <router-link
          to="/admin/blog"
          class="admin-btn"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-pen-nib"
          /> Escribir artículo
        </router-link>
        <router-link
          to="/admin/profesionales"
          class="admin-btn admin-btn--outline"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-user-plus"
          /> Profesionales
        </router-link>
        <router-link
          to="/admin/paginas"
          class="admin-btn admin-btn--outline"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-file-lines"
          /> Editar Home y páginas
        </router-link>
        <router-link
          to="/admin/especialidades"
          class="admin-btn admin-btn--outline"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-tags"
          /> Especialidades
        </router-link>
        <router-link
          to="/admin/configuracion"
          class="admin-btn admin-btn--outline"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-gear"
          /> Menú y configuración
        </router-link>
        <router-link
          to="/admin/servicios"
          class="admin-btn admin-btn--outline"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-briefcase"
          /> Servicios
        </router-link>
      </div>
    </div>

    <div class="admin-card">
      <div
        class="admin-page-head"
        style="margin-bottom: 14px"
      >
        <div>
          <h2 style="font-size: 1.15rem; font-family: var(--font-heading); font-weight: 700">
            Últimas cotizaciones pendientes
          </h2>
        </div>
        <router-link
          to="/admin/cotizaciones"
          class="admin-btn admin-btn--sm admin-btn--ghost"
        >
          Ver todas
          <i
            aria-hidden="true"
            class="fa-solid fa-arrow-right"
          />
        </router-link>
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
        v-else-if="!recientes.length"
        class="admin-empty"
      >
        <i
          aria-hidden="true"
          class="fa-solid fa-circle-check"
        />
        No hay cotizaciones pendientes por contactar.
      </div>
      <div
        v-else
        class="admin-table-wrap"
      >
        <table class="admin-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Área</th>
              <th>Servicio</th>
              <th>Rango estimado</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="c in recientes"
              :key="c.id"
            >
              <td>{{ fmtDate(c.created_at) }}</td>
              <td>{{ c.area }}</td>
              <td><code>{{ c.servicio_id }}</code></td>
              <td>
                Bs {{ Number(c.rango_min ?? 0).toLocaleString('es-BO') }} –
                {{ Number(c.rango_max ?? 0).toLocaleString('es-BO') }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.dash-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.dash-kpi {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: var(--r);
  box-shadow: var(--sh);
  color: var(--text);
  transition: transform 0.16s var(--ease), border-color 0.16s var(--ease);

  &:hover {
    transform: translateY(-2px);
    border-color: var(--copper);
    color: var(--text);
  }

  &__icon {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    font-size: 1.15rem;
    flex-shrink: 0;

    &--blue { background: var(--info-bg); color: var(--info); }
    &--amber { background: var(--adv-bg); color: var(--adv); }
    &--green { background: var(--ok-bg); color: var(--ok); }
    &--violet { background: var(--violeta-bg); color: var(--violeta); }
  }

  &__body {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  &__lbl {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text3);
  }

  &__val {
    font-family: var(--font-heading);
    font-size: 1.55rem;
    line-height: 1.2;
    color: var(--text);

    small {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--ok);
    }
  }

  &__sub {
    font-size: 0.76rem;
    color: var(--text2);
  }
}

.dash-quick {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
</style>
