<template>
  <div class="visitas-admin">
    <div class="admin-page-head">
      <div>
        <h1>
          Visitas y Analítica
          <span class="vis-live-pill">
            <span
              class="vis-live-dot"
              aria-hidden="true"
            />
            {{ kpis.enLinea }} en línea
          </span>
        </h1>
        <p>Analítica propia en Cloudflare D1 para LexGeoCat y su Blog integrado (sin cookies ni terceros).</p>
      </div>
      <div class="admin-page-head__actions vis-actions">
        <button
          type="button"
          class="admin-btn admin-btn--outline admin-btn--sm"
          @click="cargarDatos()"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-rotate"
          /> Actualizar
        </button>
        <button
          type="button"
          class="admin-btn admin-btn--outline admin-btn--sm"
          :class="{ 'vis-btn-active': autoRefresh }"
          @click="toggleAuto"
        >
          <i
            aria-hidden="true"
            class="fa-regular fa-clock"
          /> Auto 30s
        </button>
        <button
          type="button"
          class="admin-btn admin-btn--outline admin-btn--sm"
          :disabled="busyCsv"
          @click="exportarCsv"
        >
          <i
            aria-hidden="true"
            :class="busyCsv ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-download'"
          /> {{ busyCsv ? 'Exportando…' : 'CSV' }}
        </button>
        <button
          type="button"
          class="admin-btn admin-btn--outline admin-btn--sm"
          :disabled="busyConsolidar"
          @click="consolidarAhora"
        >
          <i
            aria-hidden="true"
            :class="busyConsolidar ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-bolt'"
          /> {{ busyConsolidar ? 'Consolidando…' : 'Consolidar' }}
        </button>
      </div>
    </div>

    <div class="admin-card vis-toolbar">
      <div
        class="vis-seg"
        role="group"
        aria-label="Sitio"
      >
        <button
          v-for="s in SITIOS"
          :key="s.id"
          type="button"
          class="vis-seg__btn"
          :class="{ act: sitio === s.id }"
          @click="cambiarSitio(s.id)"
        >
          {{ s.label }}
        </button>
      </div>
      <div
        class="vis-seg"
        role="group"
        aria-label="Rango temporal"
      >
        <button
          v-for="r in RANGOS"
          :key="r"
          type="button"
          class="vis-seg__btn"
          :class="{ act: rango === r }"
          @click="cambiarRango(r)"
        >
          {{ r === 'todo' ? 'Todo' : r }}
        </button>
      </div>
    </div>

    <div
      v-if="filtrosKeys.length"
      class="vis-filters-bar"
    >
      <button
        v-for="k in filtrosKeys"
        :key="k"
        type="button"
        class="vis-filter-chip"
        @click="quitarFiltro(k)"
      >
        {{ LABEL_FILTROS[k] || k }}: {{ filtros[k] }} ×
      </button>
      <button
        type="button"
        class="admin-btn admin-btn--outline admin-btn--sm"
        @click="limpiarFiltros"
      >
        Limpiar todo
      </button>
    </div>

    <p
      v-if="error"
      class="admin-error"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-triangle-exclamation"
      /> {{ error }}
    </p>
    <p
      v-if="incluyeHistoricoDiario"
      class="vis-notice"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-database"
      />
      Incluye histórico consolidado de <code>visitas_diario</code> para fechas mayores a 180 días.
    </p>

    <div
      v-if="loading && !cargado"
      class="admin-loading"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-spinner fa-spin"
      />
    </div>

    <template v-else>
      <!-- KPIs -->
      <div class="vis-kpi-grid">
        <div class="admin-card vis-kpi vis-kpi--live">
          <span class="vis-kpi__lbl">En línea (5 min)</span>
          <div class="vis-kpi__row">
            <strong class="vis-kpi__val">{{ kpis.enLinea }}</strong>
          </div>
          <span class="vis-kpi__sub">
            Hoy: {{ kpis.vistasHoy.toLocaleString('es-BO') }} vistas · {{ kpis.unicosHoy.toLocaleString('es-BO') }} únicos
          </span>
        </div>

        <div class="admin-card vis-kpi">
          <span class="vis-kpi__lbl">Visitas</span>
          <div class="vis-kpi__row">
            <strong class="vis-kpi__val">{{ kpis.vistas.toLocaleString('es-BO') }}</strong>
            <span
              class="vis-delta"
              :class="deltaClass(kpis.deltaVistas)"
            >{{ formatDelta(kpis.deltaVistas) }}</span>
          </div>
          <span class="vis-kpi__sub">Histórico real: {{ kpis.totalHistorico.toLocaleString('es-BO') }}</span>
        </div>

        <div class="admin-card vis-kpi">
          <span class="vis-kpi__lbl">Visitantes únicos</span>
          <div class="vis-kpi__row">
            <strong class="vis-kpi__val">{{ kpis.unicos.toLocaleString('es-BO') }}</strong>
            <span
              class="vis-delta"
              :class="deltaClass(kpis.deltaUnicos)"
            >{{ formatDelta(kpis.deltaUnicos) }}</span>
          </div>
          <span class="vis-kpi__sub">{{ kpis.paginasPorVisitante }} págs / visitante</span>
        </div>

        <div class="admin-card vis-kpi">
          <span class="vis-kpi__lbl">Eventos clave</span>
          <div class="vis-kpi__row">
            <strong class="vis-kpi__val">{{ kpis.conversiones.toLocaleString('es-BO') }}</strong>
            <span
              class="vis-delta"
              :class="deltaClass(kpis.deltaConversiones)"
            >{{ formatDelta(kpis.deltaConversiones) }}</span>
          </div>
          <span class="vis-kpi__sub">WhatsApp, Cotizar, IurisCore, Blog</span>
        </div>

        <div class="admin-card vis-kpi">
          <span class="vis-kpi__lbl">Tasa de rebote</span>
          <div class="vis-kpi__row">
            <strong class="vis-kpi__val">{{ kpis.tasaRebotePct }}%</strong>
          </div>
          <span class="vis-kpi__sub">{{ kpis.sesiones.toLocaleString('es-BO') }} sesiones</span>
        </div>

        <div class="admin-card vis-kpi">
          <span class="vis-kpi__lbl">Tiempo promedio</span>
          <div class="vis-kpi__row">
            <strong class="vis-kpi__val">{{ fmtDur(kpis.duracionMediaSeg) }}</strong>
          </div>
          <span class="vis-kpi__sub">Lectura activa visible</span>
        </div>
      </div>

      <!-- Gráfico SVG -->
      <div class="admin-card vis-panel">
        <div class="vis-panel__head">
          <strong>Evolución de tráfico</strong>
          <div class="vis-legend">
            <span><i class="vis-leg-dot vis-leg-dot--v" /> Visitas</span>
            <span><i class="vis-leg-dot vis-leg-dot--u" /> Únicos</span>
          </div>
        </div>
        <div
          class="vis-chart-wrap"
          @mouseleave="chartTip = null"
        >
          <div
            v-if="chartTip"
            class="vis-chart-tip"
            :style="{ left: chartTip.x + 'px' }"
          >
            <strong>{{ chartTip.etiqueta }}</strong>
            <div>Visitas: {{ chartTip.vistas }} · Únicos: {{ chartTip.unicos }}</div>
          </div>
          <svg
            ref="chartSvgRef"
            class="vis-chart-svg"
            viewBox="0 0 720 210"
            preserveAspectRatio="none"
            @mousemove="onChartHover"
          >
            <g
              v-for="g in chartGeom.grid"
              :key="g.y"
            >
              <line
                x1="36"
                :y1="g.y"
                x2="706"
                :y2="g.y"
                stroke="currentColor"
                stroke-opacity="0.14"
                stroke-dasharray="3,4"
              />
              <text
                x="30"
                :y="g.y + 3"
                text-anchor="end"
                fill="currentColor"
                fill-opacity="0.55"
                font-size="10"
                font-family="monospace"
              >{{ g.val }}</text>
            </g>
            <rect
              v-for="(b, idx) in chartGeom.bars"
              :key="'b-' + idx"
              :x="b.x"
              :y="b.y"
              :width="b.w"
              :height="b.h"
              rx="3"
              class="vis-bar"
            />
            <polyline
              v-if="chartGeom.linePoints"
              fill="none"
              class="vis-line"
              stroke-width="2.2"
              stroke-linejoin="round"
              stroke-linecap="round"
              :points="chartGeom.linePoints"
            />
            <circle
              v-for="(p, idx) in chartGeom.dots"
              :key="'d-' + idx"
              :cx="p.x"
              :cy="p.y"
              r="2.8"
              class="vis-dot"
            />
            <text
              v-for="(lb, idx) in chartGeom.labels"
              :key="'l-' + idx"
              :x="lb.x"
              y="202"
              text-anchor="middle"
              fill="currentColor"
              fill-opacity="0.6"
              font-size="10"
              font-family="monospace"
            >{{ lb.txt }}</text>
          </svg>
        </div>
      </div>

      <!-- Horas pico Bolivia -->
      <div class="admin-card vis-panel">
        <div class="vis-panel__head">
          <strong>Horas pico (hora Bolivia UTC-4)</strong>
          <span class="vis-hint">Borde verde = hora actual</span>
        </div>
        <div class="vis-heat-grid">
          <div
            v-for="h in horasPico"
            :key="h.hora"
            class="vis-heat-cell"
            :class="{ ahora: h.hora === horaActualBo }"
            :style="{ opacity: h.vistas > 0 ? Math.min(1, 0.32 + (h.vistas / maxHora) * 0.68) : 0.4 }"
            :title="`${String(h.hora).padStart(2, '0')}:00 Bolivia: ${h.vistas} visitas`"
          >
            <strong>{{ h.vistas }}</strong>
            <span>{{ String(h.hora).padStart(2, '0') }}h</span>
          </div>
        </div>
      </div>

      <!-- Páginas y Eventos -->
      <div class="vis-split-2">
        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Páginas y artículos principales</strong>
            <span class="vis-hint">Clic para filtrar</span>
          </div>
          <div
            v-if="!desgloses.paginas.length"
            class="vis-empty"
          >
            Sin datos en este rango.
          </div>
          <div
            v-else
            class="vis-list"
          >
            <button
              v-for="it in desgloses.paginas"
              :key="it.clave"
              type="button"
              class="vis-row"
              :class="{ sel: filtros.ruta === it.clave }"
              @click="toggleFiltro('ruta', it.clave)"
            >
              <span
                class="vis-row__bar"
                :style="{ width: pctBar(it.vistas, desgloses.paginas) + '%' }"
              />
              <span
                class="vis-row__lbl"
                :title="it.titulo || it.clave"
              >{{ it.titulo || it.clave }}</span>
              <span class="vis-row__num">
                <b>{{ it.vistas.toLocaleString('es-BO') }}</b>
                <span>{{ it.unicos }} ú</span>
              </span>
            </button>
          </div>
        </div>

        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Eventos y clics clave</strong>
            <span class="vis-hint">Clic para filtrar</span>
          </div>
          <div
            v-if="!desgloses.eventos.length"
            class="vis-empty"
          >
            Sin eventos en este rango.
          </div>
          <div
            v-else
            class="vis-list"
          >
            <button
              v-for="it in desgloses.eventos"
              :key="it.clave"
              type="button"
              class="vis-row"
              :class="{ sel: filtros.evento === it.clave }"
              @click="toggleFiltro('evento', it.clave)"
            >
              <span
                class="vis-row__bar vis-row__bar--ev"
                :style="{ width: pctBar(it.vistas, desgloses.eventos) + '%' }"
              />
              <span class="vis-row__lbl">{{ LABEL_EVENTOS[it.clave] || it.clave }}</span>
              <span class="vis-row__num">
                <b>{{ it.vistas.toLocaleString('es-BO') }}</b>
                <span>{{ it.unicos }} ú</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      <!-- Fuentes y UTM -->
      <div class="vis-split-2">
        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Fuentes de tráfico (Referrers)</strong>
            <span class="vis-hint">Clic para filtrar</span>
          </div>
          <div
            v-if="!desgloses.referrers.length"
            class="vis-empty"
          >
            Sin datos en este rango.
          </div>
          <div
            v-else
            class="vis-list"
          >
            <button
              v-for="it in desgloses.referrers"
              :key="it.clave"
              type="button"
              class="vis-row"
              :class="{ sel: filtros.referrer === it.clave }"
              @click="toggleFiltro('referrer', it.clave)"
            >
              <span
                class="vis-row__bar"
                :style="{ width: pctBar(it.vistas, desgloses.referrers) + '%' }"
              />
              <span class="vis-row__lbl">{{ it.clave }}</span>
              <span class="vis-row__num">
                <b>{{ it.vistas.toLocaleString('es-BO') }}</b>
                <span>{{ it.unicos }} ú</span>
              </span>
            </button>
          </div>
        </div>

        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Campañas UTM</strong>
            <span class="vis-hint">source / medium / campaign</span>
          </div>
          <div
            v-if="!desgloses.utm.length"
            class="vis-empty"
          >
            Sin campañas UTM en este rango.
          </div>
          <div
            v-else
            class="vis-list"
          >
            <button
              v-for="it in desgloses.utm"
              :key="it.clave"
              type="button"
              class="vis-row"
              :class="{ sel: filtros.utm === it.clave }"
              @click="toggleFiltro('utm', it.clave)"
            >
              <span
                class="vis-row__bar"
                :style="{ width: pctBar(it.vistas, desgloses.utm) + '%' }"
              />
              <span class="vis-row__lbl">{{ it.clave }}</span>
              <span class="vis-row__num">
                <b>{{ it.vistas.toLocaleString('es-BO') }}</b>
                <span>{{ it.unicos }} ú</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      <!-- Países y Ciudades -->
      <div class="vis-split-2">
        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Países</strong>
            <span class="vis-hint">Clic para filtrar</span>
          </div>
          <div
            v-if="!desgloses.paises.length"
            class="vis-empty"
          >
            Sin datos en este rango.
          </div>
          <div
            v-else
            class="vis-list"
          >
            <button
              v-for="it in desgloses.paises"
              :key="it.clave"
              type="button"
              class="vis-row"
              :class="{ sel: filtros.pais === it.clave }"
              @click="toggleFiltro('pais', it.clave)"
            >
              <span
                class="vis-row__bar"
                :style="{ width: pctBar(it.vistas, desgloses.paises) + '%' }"
              />
              <span class="vis-row__lbl vis-flag-lbl">
                <img
                  v-if="esIsoValido(it.clave)"
                  class="vis-flag-img"
                  :src="`${FLAG_CDN}${it.clave.toLowerCase()}.png`"
                  :srcset="`${FLAG_CDN_2X}${it.clave.toLowerCase()}.png 2x`"
                  :alt="it.clave"
                  width="16"
                  height="12"
                  loading="lazy"
                >
                <span>{{ COUNTRY_ES[it.clave] || it.clave }}</span>
              </span>
              <span class="vis-row__num">
                <b>{{ it.vistas.toLocaleString('es-BO') }}</b>
                <span>{{ it.unicos }} ú</span>
              </span>
            </button>
          </div>
        </div>

        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Ciudades y departamentos</strong>
            <span class="vis-hint">Geolocalización Cloudflare</span>
          </div>
          <div
            v-if="!desgloses.ciudades.length"
            class="vis-empty"
          >
            Sin datos en este rango.
          </div>
          <div
            v-else
            class="vis-list"
          >
            <button
              v-for="it in desgloses.ciudades"
              :key="it.clave"
              type="button"
              class="vis-row"
              :class="{ sel: filtros.ciudad === extraerCiudad(it.clave) }"
              @click="toggleFiltro('ciudad', extraerCiudad(it.clave))"
            >
              <span
                class="vis-row__bar"
                :style="{ width: pctBar(it.vistas, desgloses.ciudades) + '%' }"
              />
              <span class="vis-row__lbl">{{ it.clave }}</span>
              <span class="vis-row__num">
                <b>{{ it.vistas.toLocaleString('es-BO') }}</b>
                <span>{{ it.unicos }} ú</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      <!-- Dispositivos / SO / Navegadores -->
      <div class="vis-split-3">
        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Dispositivos</strong>
          </div>
          <div class="vis-list">
            <button
              v-for="it in desgloses.dispositivos"
              :key="it.clave"
              type="button"
              class="vis-row"
              :class="{ sel: filtros.dispositivo === it.clave }"
              @click="toggleFiltro('dispositivo', it.clave)"
            >
              <span
                class="vis-row__bar"
                :style="{ width: pctBar(it.vistas, desgloses.dispositivos) + '%' }"
              />
              <span class="vis-row__lbl">{{ it.clave === 'mobile' ? 'Móvil' : it.clave === 'tablet' ? 'Tablet' : 'Desktop' }}</span>
              <span class="vis-row__num"><b>{{ it.vistas }}</b></span>
            </button>
          </div>
        </div>

        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Sistemas operativos</strong>
          </div>
          <div class="vis-list">
            <button
              v-for="it in desgloses.sistemas"
              :key="it.clave"
              type="button"
              class="vis-row"
              :class="{ sel: filtros.os === it.clave }"
              @click="toggleFiltro('os', it.clave)"
            >
              <span
                class="vis-row__bar"
                :style="{ width: pctBar(it.vistas, desgloses.sistemas) + '%' }"
              />
              <span class="vis-row__lbl">{{ it.clave }}</span>
              <span class="vis-row__num"><b>{{ it.vistas }}</b></span>
            </button>
          </div>
        </div>

        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Navegadores</strong>
          </div>
          <div class="vis-list">
            <button
              v-for="it in desgloses.navegadores"
              :key="it.clave"
              type="button"
              class="vis-row"
              :class="{ sel: filtros.navegador === it.clave }"
              @click="toggleFiltro('navegador', it.clave)"
            >
              <span
                class="vis-row__bar"
                :style="{ width: pctBar(it.vistas, desgloses.navegadores) + '%' }"
              />
              <span class="vis-row__lbl">{{ it.clave }}</span>
              <span class="vis-row__num"><b>{{ it.vistas }}</b></span>
            </button>
          </div>
        </div>
      </div>

      <!-- Feed en vivo + Configuración -->
      <div class="vis-split-2">
        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Actividad en vivo</strong>
            <span class="vis-hint">Últimas 20 interacciones</span>
          </div>
          <div
            v-if="!actividad.length"
            class="vis-empty"
          >
            Aún no hay actividad registrada.
          </div>
          <div
            v-else
            class="vis-feed"
          >
            <div
              v-for="(row, idx) in actividad"
              :key="idx"
              class="vis-feed__row"
            >
              <div class="vis-feed__main">
                <img
                  v-if="esIsoValido(row.pais)"
                  class="vis-flag-img"
                  :src="`${FLAG_CDN}${row.pais.toLowerCase()}.png`"
                  :srcset="`${FLAG_CDN_2X}${row.pais.toLowerCase()}.png 2x`"
                  :alt="row.pais"
                  width="16"
                  height="12"
                >
                <span class="vis-site-tag">{{ row.sitio === 'blog' ? 'Blog' : 'Web' }}</span>
                <span class="vis-feed__txt">
                  <strong>{{ row.tipo === 'evento' ? (LABEL_EVENTOS[row.evento_clave] || row.evento_clave) : (row.titulo || row.ruta) }}</strong>
                  · {{ [row.ciudad, row.pais].filter(Boolean).join(', ') }} · {{ row.navegador }} · {{ row.referrer_grupo }}
                </span>
              </div>
              <span class="vis-feed__time">{{ fmtRel(row.creado_en) }}</span>
            </div>
          </div>
        </div>

        <div class="admin-card vis-panel">
          <div class="vis-panel__head">
            <strong>Configuración de contadores públicos</strong>
            <span class="vis-hint">{{ config.ultimaConsolidacion ? 'Últ. consolidación: ' + fmtRel(config.ultimaConsolidacion) : '' }}</span>
          </div>

          <div class="vis-cfg-box">
            <div class="vis-cfg-head">
              <strong>LexGeoCat Principal (Web)</strong>
              <label class="vis-chk">
                <input
                  v-model="cfgMain.mostrar"
                  type="checkbox"
                  @change="guardarConfig('main')"
                >
                Mostrar contador
              </label>
            </div>
            <div class="vis-offset-row">
              <span>Visitas base (offset):</span>
              <input
                v-model.number="cfgMain.offset"
                type="number"
                min="0"
                max="100000000"
                class="vis-offset-inp"
              >
              <button
                type="button"
                class="admin-btn admin-btn--outline admin-btn--sm"
                :disabled="busyConfigMain"
                @click="guardarConfig('main')"
              >
                <i
                  v-if="busyConfigMain"
                  aria-hidden="true"
                  class="fa-solid fa-spinner fa-spin"
                />
                {{ busyConfigMain ? 'Guardando…' : 'Guardar' }}
              </button>
            </div>
            <small class="vis-hint">Total público mostrado: {{ cfgMain.totalPublico.toLocaleString('es-BO') }} visitas</small>
          </div>

          <div class="vis-cfg-box">
            <div class="vis-cfg-head">
              <strong>Histórico Blog anterior (solo lectura / archivo)</strong>
              <label class="vis-chk">
                <input
                  v-model="cfgBlog.mostrar"
                  type="checkbox"
                  @change="guardarConfig('blog')"
                >
                Mostrar contador
              </label>
            </div>
            <div class="vis-offset-row">
              <span>Visitas base (offset):</span>
              <input
                v-model.number="cfgBlog.offset"
                type="number"
                min="0"
                max="100000000"
                class="vis-offset-inp"
              >
              <button
                type="button"
                class="admin-btn admin-btn--outline admin-btn--sm"
                :disabled="busyConfigBlog"
                @click="guardarConfig('blog')"
              >
                <i
                  v-if="busyConfigBlog"
                  aria-hidden="true"
                  class="fa-solid fa-spinner fa-spin"
                />
                {{ busyConfigBlog ? 'Guardando…' : 'Guardar' }}
              </button>
            </div>
            <small class="vis-hint">Total público mostrado: {{ cfgBlog.totalPublico.toLocaleString('es-BO') }} visitas</small>
          </div>

          <div class="vis-cfg-box">
            <label class="vis-chk">
              <input
                v-model="noTrackLocal"
                type="checkbox"
                @change="guardarNoTrack"
              >
              <span><strong>No contar este navegador</strong> (excluye tus pruebas en la Web)</span>
            </label>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { SITE } from '../../config/site'
import { getAdminAccessToken } from '../shared/authToken'
import { useAdminToast } from '../composables/useAdminToast'
import { COUNTRY_ES, FLAG_CDN, FLAG_CDN_2X, NO_TRACK_KEY } from '../../shared/composables/useSiteStats'

const { showToast } = useAdminToast()

interface DesgloseItem {
  clave: string
  titulo?: string
  vistas: number
  unicos: number
}

interface ActividadItem {
  sitio: string
  creado_en: number
  tipo: string
  ruta: string
  titulo: string
  evento_clave: string
  pais: string
  ciudad: string
  dispositivo: string
  navegador: string
  referrer_grupo: string
}

interface SiteConfigItem {
  mostrar: boolean
  offset: number
  totalPublico: number
}

interface PanelVisitasResponse {
  ok?: boolean
  error?: string
  incluyeHistoricoDiario?: boolean
  horaActualBo?: number
  kpis?: Partial<typeof kpis>
  serie?: Array<{ etiqueta: string; vistas: number; unicos: number }>
  horasPico?: Array<{ hora: number; vistas: number }>
  actividadReciente?: ActividadItem[]
  desgloses?: {
    paginas?: DesgloseItem[]
    eventos?: DesgloseItem[]
    referrers?: DesgloseItem[]
    utm?: DesgloseItem[]
    paises?: DesgloseItem[]
    ciudades?: DesgloseItem[]
    dispositivos?: DesgloseItem[]
    sistemas?: DesgloseItem[]
    navegadores?: DesgloseItem[]
  }
  config?: {
    main?: SiteConfigItem
    blog?: SiteConfigItem
    ultimaConsolidacion?: number
  }
}

interface BasicWorkerResp {
  ok?: boolean
  error?: string
}

interface ConsolidarResp extends BasicWorkerResp {
  diasConsolidados?: number
  filasPurgadas?: number
}

const WORKER_BASE = SITE.worker.replace(/\/+$/, '')

const SITIOS = [
  { id: 'all', label: 'Todos' },
  { id: 'main', label: 'Principal' },
  { id: 'blog', label: 'Blog' },
] as const

const RANGOS = ['24h', '7d', '30d', '90d', '180d', 'todo'] as const

const LABEL_FILTROS: Record<string, string> = {
  ruta: 'Página',
  pais: 'País',
  ciudad: 'Ciudad',
  referrer: 'Fuente',
  utm: 'UTM',
  dispositivo: 'Dispositivo',
  os: 'SO',
  navegador: 'Navegador',
  evento: 'Evento',
}

const LABEL_EVENTOS: Record<string, string> = {
  clic_whatsapp: 'Clic en WhatsApp',
  clic_cotizar: 'Ver Servicios / Cotizar',
  clic_contacto: 'Ir a Contacto',
  clic_iuriscore: 'Ir a IurisCore',
  clic_blog: 'Ir al Blog',
  clic_recurso: 'Normativa / Recursos',
  clic_web_principal: 'Blog → Web Principal',
  clic_compartir: 'Compartir artículo',
}

const sitio = ref<'all' | 'main' | 'blog'>('all')
const rango = ref<(typeof RANGOS)[number]>('7d')
const filtros = reactive<Record<string, string>>({})
const loading = ref(true)
const cargado = ref(false)
const error = ref('')
const incluyeHistoricoDiario = ref(false)
const busyCsv = ref(false)
const busyConsolidar = ref(false)
const busyConfigMain = ref(false)
const busyConfigBlog = ref(false)
const autoRefresh = ref(false)
const noTrackLocal = ref(false)
let autoTimer: ReturnType<typeof setInterval> | null = null

const horaActualBo = ref(0)
const kpis = reactive({
  vistas: 0,
  unicos: 0,
  sesiones: 0,
  conversiones: 0,
  tasaRebotePct: 0,
  paginasPorVisitante: 0,
  duracionMediaSeg: 0,
  enLinea: 0,
  vistasHoy: 0,
  unicosHoy: 0,
  totalHistorico: 0,
  deltaVistas: null as number | null,
  deltaUnicos: null as number | null,
  deltaConversiones: null as number | null,
})

const serie = ref<Array<{ etiqueta: string; vistas: number; unicos: number }>>([])
const horasPico = ref<Array<{ hora: number; vistas: number }>>([])
const actividad = ref<ActividadItem[]>([])
const desgloses = reactive({
  paginas: [] as DesgloseItem[],
  eventos: [] as DesgloseItem[],
  referrers: [] as DesgloseItem[],
  utm: [] as DesgloseItem[],
  paises: [] as DesgloseItem[],
  ciudades: [] as DesgloseItem[],
  dispositivos: [] as DesgloseItem[],
  sistemas: [] as DesgloseItem[],
  navegadores: [] as DesgloseItem[],
})

const cfgMain = reactive({ mostrar: true, offset: 0, totalPublico: 0 })
const cfgBlog = reactive({ mostrar: true, offset: 0, totalPublico: 0 })
const config = reactive({ ultimaConsolidacion: 0 })

const chartSvgRef = ref<SVGSVGElement | null>(null)
const chartTip = ref<{ x: number; etiqueta: string; vistas: number; unicos: number } | null>(null)

const filtrosKeys = computed(() => Object.keys(filtros).filter((k) => Boolean(filtros[k])))
const maxHora = computed(() => Math.max(1, ...horasPico.value.map((h) => h.vistas)))

const chartGeom = computed(() => {
  const data = serie.value
  const W = 720
  const padL = 36
  const padR = 14
  const padT = 14
  const plotW = W - padL - padR
  const plotH = 166
  const maxVal = Math.max(4, ...data.map((d) => Math.max(d.vistas, d.unicos)))
  const grid = Array.from({ length: 5 }, (_, i) => ({
    y: Number((padT + (plotH * i) / 4).toFixed(1)),
    val: Math.round(maxVal * (1 - i / 4)),
  }))
  if (!data.length) return { grid, bars: [], linePoints: '', dots: [], labels: [] }

  const step = plotW / data.length
  const barW = Math.max(3, Math.min(26, step * 0.6))
  const cada = Math.max(1, Math.ceil(data.length / 10))
  const bars: Array<{ x: number; y: number; w: number; h: number }> = []
  const dots: Array<{ x: number; y: number }> = []
  const labels: Array<{ x: number; txt: string }> = []
  const pts: string[] = []

  data.forEach((d, i) => {
    const cx = padL + step * i + step / 2
    const bh = (d.vistas / maxVal) * plotH
    bars.push({ x: cx - barW / 2, y: padT + plotH - bh, w: barW, h: Math.max(0, bh) })
    const uy = padT + plotH - (d.unicos / maxVal) * plotH
    pts.push(`${cx.toFixed(1)},${uy.toFixed(1)}`)
    if (data.length <= 40) dots.push({ x: cx, y: uy })
    if (i % cada === 0 || i === data.length - 1) labels.push({ x: cx, txt: d.etiqueta })
  })

  return { grid, bars, linePoints: pts.join(' '), dots, labels }
})

function onChartHover(ev: MouseEvent) {
  if (!chartSvgRef.value || !serie.value.length) return
  const rect = chartSvgRef.value.getBoundingClientRect()
  const xNorm = ((ev.clientX - rect.left) / rect.width) * 720
  const step = (720 - 50) / serie.value.length
  const idx = Math.max(0, Math.min(serie.value.length - 1, Math.floor((xNorm - 36) / step)))
  const d = serie.value[idx]
  const px = ((36 + step * idx + step / 2) / 720) * rect.width
  chartTip.value = {
    x: Math.min(Math.max(70, px), rect.width - 70),
    etiqueta: d.etiqueta,
    vistas: d.vistas,
    unicos: d.unicos,
  }
}

async function getAuthToken(): Promise<string> {
  return getAdminAccessToken()
}

function buildQuery(): string {
  const qs = new URLSearchParams({ site: sitio.value, rango: rango.value })
  for (const k of filtrosKeys.value) qs.set(k, filtros[k])
  return qs.toString()
}

function showNotice(msg: string) {
  showToast(msg)
}

async function cargarDatos(silencioso = false) {
  if (!silencioso) loading.value = true
  error.value = ''
  try {
    const token = await getAuthToken()
    const res = await fetch(`${WORKER_BASE}/admin/visitas?${buildQuery()}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const d = (await res.json()) as PanelVisitasResponse
    if (!res.ok || !d.ok) {
      throw new Error(d.error || `HTTP ${res.status}`)
    }
    horaActualBo.value = Number(d.horaActualBo || 0)
    incluyeHistoricoDiario.value = Boolean(d.incluyeHistoricoDiario)
    Object.assign(kpis, d.kpis || {})
    serie.value = Array.isArray(d.serie) ? d.serie : []
    horasPico.value = Array.isArray(d.horasPico) ? d.horasPico : []
    actividad.value = Array.isArray(d.actividadReciente) ? d.actividadReciente : []
    const ds = d.desgloses || {}
    desgloses.paginas = ds.paginas || []
    desgloses.eventos = ds.eventos || []
    desgloses.referrers = ds.referrers || []
    desgloses.utm = ds.utm || []
    desgloses.paises = ds.paises || []
    desgloses.ciudades = ds.ciudades || []
    desgloses.dispositivos = ds.dispositivos || []
    desgloses.sistemas = ds.sistemas || []
    desgloses.navegadores = ds.navegadores || []

    if (d.config?.main) Object.assign(cfgMain, d.config.main)
    if (d.config?.blog) Object.assign(cfgBlog, d.config.blog)
    config.ultimaConsolidacion = Number(d.config?.ultimaConsolidacion || 0)
    cargado.value = true
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'No se pudo cargar la analítica.'
  } finally {
    loading.value = false
  }
}

async function guardarConfig(targetSitio: 'main' | 'blog') {
  const busyRef = targetSitio === 'main' ? busyConfigMain : busyConfigBlog
  if (busyRef.value) return
  busyRef.value = true
  try {
    const token = await getAuthToken()
    const refCfg = targetSitio === 'main' ? cfgMain : cfgBlog
    const res = await fetch(`${WORKER_BASE}/admin/visitas/config`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sitio: targetSitio,
        mostrar: Boolean(refCfg.mostrar),
        offset: Math.max(0, Math.floor(Number(refCfg.offset) || 0)),
      }),
    })
    const d = (await res.json()) as BasicWorkerResp
    if (!res.ok || !d.ok) throw new Error(d.error || 'Error guardando')
    showNotice(`Configuración de ${targetSitio === 'main' ? 'Principal' : 'Blog'} guardada.`)
    await cargarDatos(true)
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Error guardando configuración.'
  } finally {
    busyRef.value = false
  }
}

async function exportarCsv() {
  if (busyCsv.value) return
  busyCsv.value = true
  try {
    const token = await getAuthToken()
    const res = await fetch(`${WORKER_BASE}/admin/visitas/exportar?${buildQuery()}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('No se pudo exportar el CSV.')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lexgeocat-visitas-${sitio.value}-${rango.value}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    showNotice('CSV descargado.')
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Error exportando CSV.'
  } finally {
    busyCsv.value = false
  }
}

async function consolidarAhora() {
  if (busyConsolidar.value) return
  busyConsolidar.value = true
  try {
    const token = await getAuthToken()
    const res = await fetch(`${WORKER_BASE}/admin/visitas/consolidar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })
    const d = (await res.json()) as ConsolidarResp
    if (!res.ok || !d.ok) throw new Error(d.error || 'Error consolidando')
    showNotice(`Consolidados ${d.diasConsolidados ?? 0} días · Purgadas ${d.filasPurgadas ?? 0} filas viejas.`)
    await cargarDatos(true)
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Error consolidando.'
  } finally {
    busyConsolidar.value = false
  }
}

function cambiarSitio(s: 'all' | 'main' | 'blog') {
  sitio.value = s
  cargarDatos()
}

function cambiarRango(r: (typeof RANGOS)[number]) {
  rango.value = r
  cargarDatos()
}

function toggleFiltro(dim: string, val: string) {
  if (filtros[dim] === val) delete filtros[dim]
  else filtros[dim] = val
  cargarDatos()
}

function quitarFiltro(dim: string) {
  delete filtros[dim]
  cargarDatos()
}

function limpiarFiltros() {
  for (const k of Object.keys(filtros)) delete filtros[k]
  cargarDatos()
}

function toggleAuto() {
  autoRefresh.value = !autoRefresh.value
  if (autoTimer) {
    clearInterval(autoTimer)
    autoTimer = null
  }
  if (autoRefresh.value) {
    autoTimer = setInterval(() => {
      if (document.visibilityState === 'visible') cargarDatos(true)
    }, 30_000)
  }
}

function guardarNoTrack() {
  try {
    localStorage.setItem(NO_TRACK_KEY, noTrackLocal.value ? '1' : '0')
    showNotice(noTrackLocal.value ? 'Este navegador quedó excluido del conteo.' : 'Este navegador volverá a contarse.')
  } catch {
    /* silencioso */
  }
}

function esIsoValido(code: string): boolean {
  const c = String(code || '').toUpperCase()
  return /^[A-Z]{2}$/.test(c) && c !== 'XX'
}

function extraerCiudad(label: string): string {
  const idx = label.indexOf(',')
  const idxP = label.indexOf(' (')
  if (idx > 0) return label.slice(0, idx).trim()
  if (idxP > 0) return label.slice(0, idxP).trim()
  return label
}

function pctBar(v: number, lista: DesgloseItem[]): number {
  const max = Math.max(1, ...lista.map((x) => x.vistas))
  return Math.max(4, Math.round((v / max) * 100))
}

function formatDelta(v: number | null): string {
  if (v === null || v === undefined) return '—'
  return `${v > 0 ? '▲ +' : v < 0 ? '▼ ' : ''}${v}%`
}

function deltaClass(v: number | null): string {
  if (v === null || v === undefined || v === 0) return 'flat'
  return v > 0 ? 'up' : 'down'
}

function fmtDur(seg: number): string {
  const s = Math.max(0, Math.round(seg || 0))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}m ${r < 10 ? '0' : ''}${r}s`
}

function fmtRel(tsUnix: number): string {
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - Number(tsUnix || 0))
  if (diff < 60) return `hace ${diff}s`
  if (diff < 3600) return `hace ${Math.floor(diff / 60)}m`
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)}h`
  return `hace ${Math.floor(diff / 86400)}d`
}

onMounted(() => {
  try {
    if (localStorage.getItem(NO_TRACK_KEY) === null) {
      localStorage.setItem(NO_TRACK_KEY, '1')
    }
    noTrackLocal.value = localStorage.getItem(NO_TRACK_KEY) === '1'
  } catch {
    noTrackLocal.value = false
  }
  cargarDatos()
})

onUnmounted(() => {
  if (autoTimer) clearInterval(autoTimer)
})
</script>

<style scoped>
.visitas-admin {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.vis-live-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: 10px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--ok-bg);
  border: 1px solid var(--ok-borde);
  color: var(--ok);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  vertical-align: middle;
}

.vis-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ok);
}

.vis-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.vis-btn-active {
  border-color: var(--ok);
  color: var(--ok);
}

.vis-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
}

.vis-seg {
  display: inline-flex;
  gap: 3px;
  padding: 3px;
  border-radius: 9px;
  background: var(--bg);
  border: 1px solid var(--border);
}

.vis-seg__btn {
  border: 0;
  background: transparent;
  color: var(--text3);
  padding: 6px 12px;
  border-radius: 7px;
  font-size: 0.78rem;
  font-weight: 700;
  font-family: var(--font-mono);
  cursor: pointer;
}

.vis-seg__btn.act {
  background: var(--copper);
  color: var(--bg);
}

.vis-filters-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.vis-filter-chip {
  border: 1px solid var(--copper);
  background: var(--bg2);
  color: var(--copper);
  border-radius: 999px;
  padding: 4px 11px;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
}

.vis-notice {
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--ok-bg);
  border: 1px solid var(--ok-borde);
  color: var(--ok);
  font-size: 0.84rem;
  margin: 0;
}

.vis-kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}

.vis-kpi {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.vis-kpi--live {
  border-color: var(--ok-borde);
}

.vis-kpi__lbl {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text3);
}

.vis-kpi__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}

.vis-kpi__val {
  font-family: var(--font-mono);
  font-size: 1.5rem;
  color: var(--text);
}

.vis-kpi__sub {
  font-size: 0.72rem;
  color: var(--text3);
}

.vis-delta {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 99px;
}

.vis-delta.up {
  background: var(--ok-bg);
  color: var(--ok);
}

.vis-delta.down {
  color: var(--copper);
}

.vis-delta.flat {
  color: var(--text3);
}

.vis-panel {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.vis-panel__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.vis-hint {
  font-size: 0.74rem;
  color: var(--text3);
}

.vis-legend {
  display: flex;
  gap: 12px;
  font-size: 0.74rem;
  color: var(--text2);
}

.vis-leg-dot {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 3px;
  margin-right: 4px;
}

.vis-leg-dot--v {
  background: var(--copper);
}

.vis-leg-dot--u {
  background: var(--ok);
}

.vis-chart-wrap {
  position: relative;
  width: 100%;
  min-height: 210px;
}

.vis-chart-svg {
  width: 100%;
  height: 210px;
  display: block;
  color: var(--text2);
}

.vis-bar {
  fill: var(--copper);
  fill-opacity: 0.45;
}

.vis-line {
  stroke: var(--ok);
}

.vis-dot {
  fill: var(--ok);
}

.vis-chart-tip {
  position: absolute;
  top: 8px;
  transform: translateX(-50%);
  pointer-events: none;
  z-index: 5;
  background: var(--bg2);
  border: 1px solid var(--copper);
  border-radius: 8px;
  padding: 6px 10px;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--text);
  box-shadow: var(--sh2);
  white-space: nowrap;
}

.vis-heat-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 5px;
}

@media (min-width: 900px) {
  .vis-heat-grid {
    grid-template-columns: repeat(24, 1fr);
  }
}

.vis-heat-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px 2px;
  border-radius: 7px;
  background: var(--bg);
  border: 1px solid var(--border);
  font-family: var(--font-mono);
  font-size: 0.68rem;
}

.vis-heat-cell.ahora {
  border-color: var(--ok);
}

.vis-split-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 14px;
}

.vis-split-3 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
}

.vis-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.vis-row {
  position: relative;
  width: 100%;
  border: 1px solid transparent;
  background: var(--bg);
  border-radius: 8px;
  padding: 7px 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  overflow: hidden;
  color: var(--text);
  font-size: 0.8rem;
  text-align: left;
}

.vis-row:hover,
.vis-row.sel {
  border-color: var(--copper);
}

.vis-row__bar {
  position: absolute;
  inset: 0 auto 0 0;
  background: var(--copper);
  opacity: 0.16;
  pointer-events: none;
}

.vis-row__bar--ev {
  background: var(--ok);
}

.vis-row__lbl {
  position: relative;
  z-index: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 600;
}

.vis-flag-lbl {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.vis-flag-img {
  width: 16px;
  height: 12px;
  object-fit: cover;
  border-radius: 2px;
  flex: none;
}

.vis-row__num {
  position: relative;
  z-index: 1;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  display: flex;
  gap: 8px;
  white-space: nowrap;
  color: var(--text3);
}

.vis-row__num b {
  color: var(--text);
}

.vis-empty {
  font-size: 0.8rem;
  color: var(--text3);
  padding: 10px 4px;
  text-align: center;
}

.vis-feed {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 320px;
  overflow-y: auto;
}

.vis-feed__row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 8px;
  background: var(--bg);
  border: 1px solid var(--border);
  font-size: 0.76rem;
}

.vis-feed__main {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  flex: 1;
}

.vis-site-tag {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--bg2);
  border: 1px solid var(--border);
  color: var(--copper);
  flex: none;
}

.vis-feed__txt {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text2);
}

.vis-feed__txt strong {
  color: var(--text);
}

.vis-feed__time {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: var(--text3);
  white-space: nowrap;
}

.vis-cfg-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 11px 12px;
  border-radius: 10px;
  background: var(--bg);
  border: 1px solid var(--border);
}

.vis-cfg-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.vis-chk {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.8rem;
  cursor: pointer;
}

.vis-offset-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 0.78rem;
}

.vis-offset-inp {
  width: 110px;
  padding: 5px 8px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--bg2);
  color: var(--text);
  font-family: var(--font-mono);
}
</style>
