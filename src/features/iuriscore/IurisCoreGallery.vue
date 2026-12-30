<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { useFocusTrap } from '../../shared/composables/useFocusTrap'
import type { IurisCoreCatalog } from './useIurisCoreCatalog'

const props = defineProps<{ catalog: IurisCoreCatalog }>()
const {
  capturasGaleria,
  filtroGaleria,
  itemsGaleriaFiltrados,
  lightboxItem,
  esTipoMovil,
  etiquetaTipoMedia,
} = props.catalog

const lightboxPanelRef = ref<HTMLElement | null>(null)
const trap = useFocusTrap(lightboxPanelRef)

watch(lightboxItem, (val) => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = val ? 'hidden' : ''
  }
  if (val) trap.activate()
  else trap.deactivate()
})

onUnmounted(() => {
  if (typeof document !== 'undefined') document.body.style.overflow = ''
  trap.deactivate()
})
</script>

<template>
  <section
    v-if="capturasGaleria.length > 0"
    class="sec ic-galeria-sec"
  >
    <div class="c">
      <div class="sh center">
        <span class="sl">VISTAS REALES DEL SISTEMA</span>
        <h2 class="st">
          Galería de Interfaces (PC, Android y Web)
        </h2>
        <p class="sd">
          Explora las pantallas del entorno de escritorio, la App Web y la experiencia táctil en
          dispositivos móviles.
        </p>
      </div>

      <div
        class="ic-galeria-filtros"
        role="group"
        aria-label="Filtrar capturas por plataforma"
      >
        <button
          type="button"
          :class="['ic-mod-btn', { activo: filtroGaleria === 'todas' }]"
          @click="filtroGaleria = 'todas'"
        >
          Todas ({{ capturasGaleria.length }})
        </button>
        <button
          type="button"
          :class="['ic-mod-btn', { activo: filtroGaleria === 'pc' }]"
          @click="filtroGaleria = 'pc'"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-desktop"
          /> Escritorio PC
        </button>
        <button
          type="button"
          :class="['ic-mod-btn', { activo: filtroGaleria === 'movil' }]"
          @click="filtroGaleria = 'movil'"
        >
          <i
            aria-hidden="true"
            class="fa-brands fa-android"
          /> Móvil Android
        </button>
      </div>

      <div class="ic-galeria-grid">
        <article
          v-for="item in itemsGaleriaFiltrados"
          :key="item.id || item.key"
          class="ic-galeria-card"
        >
          <button
            type="button"
            :class="['ic-galeria-media-btn', { movil: esTipoMovil(item.tipo) }]"
            :aria-label="`Ampliar ${item.titulo}`"
            @click="lightboxItem = item"
          >
            <img
              :src="item.url"
              :alt="item.titulo"
              loading="lazy"
            >
            <span class="ic-galeria-zoom">
              <i
                aria-hidden="true"
                class="fa-solid fa-magnifying-glass-plus"
              /> Ampliar
            </span>
          </button>
          <div class="ic-galeria-body">
            <span class="ic-badge-producto">{{ etiquetaTipoMedia(item.tipo) }}</span>
            <h3>{{ item.titulo }}</h3>
            <p v-if="item.descripcion">
              {{ item.descripcion }}
            </p>
          </div>
        </article>
      </div>
    </div>
  </section>

  <div
    v-if="lightboxItem"
    class="ic-lightbox"
    role="dialog"
    aria-modal="true"
    :aria-label="lightboxItem.titulo"
    @click.self="lightboxItem = null"
  >
    <div
      ref="lightboxPanelRef"
      class="ic-lightbox-panel"
    >
      <div class="ic-lightbox-head">
        <div>
          <span class="ic-badge-producto">{{ etiquetaTipoMedia(lightboxItem.tipo) }}</span>
          <strong>{{ lightboxItem.titulo }}</strong>
        </div>
        <button
          type="button"
          class="ic-lightbox-close"
          aria-label="Cerrar vista previa"
          @click="lightboxItem = null"
        >
          <i
            aria-hidden="true"
            class="fa-solid fa-xmark"
          />
        </button>
      </div>
      <img
        :src="lightboxItem.url"
        :alt="lightboxItem.titulo"
        class="ic-lightbox-img"
      >
      <p
        v-if="lightboxItem.descripcion"
        class="ic-lightbox-desc"
      >
        {{ lightboxItem.descripcion }}
      </p>
    </div>
  </div>
</template>
