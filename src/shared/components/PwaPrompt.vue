<script setup lang="ts">
import { ref } from 'vue'
import { usePwa } from '../composables/usePwa'
import isotipo from '@/assets/img/isotipo.webp'

const {
  isOffline,
  updateReady,
  showInstallBanner,
  hasNativePrompt,
  isIosSafari,
  promptInstall,
  dismissInstall,
  applyUpdate,
} = usePwa()

const showIosGuide = ref(false)

async function onInstallClick() {
  if (hasNativePrompt.value) {
    await promptInstall()
  } else if (isIosSafari.value) {
    showIosGuide.value = !showIosGuide.value
  }
}
</script>

<template>
  <!-- Aviso sutil de modo sin conexión -->
  <div
    v-if="isOffline"
    class="pwa-pill pwa-pill--offline"
    role="status"
    aria-live="polite"
  >
    <i
      aria-hidden="true"
      class="fa-solid fa-wifi"
    />
    <span>Sin conexión · Modo offline activo</span>
  </div>

  <!-- Aviso de actualización disponible -->
  <div
    v-if="updateReady"
    class="pwa-toast"
    role="status"
    aria-live="polite"
  >
    <div class="pwa-toast__txt">
      <i
        aria-hidden="true"
        class="fa-solid fa-sparkles"
      />
      <span>Nueva versión de LexGeoCat disponible</span>
    </div>
    <button
      type="button"
      class="pwa-toast__btn"
      @click="applyUpdate"
    >
      Actualizar
    </button>
  </div>

  <!-- Banner discreto de instalación PWA -->
  <div
    v-if="showInstallBanner && !updateReady"
    class="pwa-install"
    role="region"
    aria-label="Instalar aplicación LexGeoCat"
  >
    <img
      :src="isotipo"
      alt=""
      aria-hidden="true"
      class="pwa-install__icon"
    >
    <div class="pwa-install__body">
      <strong>Instalar LexGeoCat App</strong>
      <span v-if="!showIosGuide">Acceso rápido offline desde tu pantalla de inicio</span>
      <span v-else>Toca <strong>Compartir</strong> y elige <strong>Añadir a inicio</strong></span>
    </div>
    <button
      type="button"
      class="pwa-install__cta"
      @click="onInstallClick"
    >
      {{ isIosSafari && !hasNativePrompt ? (showIosGuide ? 'Entendido' : 'Cómo') : 'Instalar' }}
    </button>
    <button
      type="button"
      class="pwa-install__close"
      aria-label="Cerrar aviso de instalación"
      @click="dismissInstall"
    >
      <i
        aria-hidden="true"
        class="fa-solid fa-xmark"
      />
    </button>
  </div>
</template>

<style scoped>
.pwa-pill {
  position: fixed;
  top: calc(var(--h) + env(safe-area-inset-top, 0px) + 6px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 1100;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  font-family: var(--font-heading);
  font-size: 0.76rem;
  font-weight: 600;
  box-shadow: var(--sh2);
  backdrop-filter: blur(14px);
}

.pwa-pill--offline {
  background: color-mix(in srgb, var(--adv-bg) 92%, var(--card));
  border: 1px solid var(--adv-borde);
  color: var(--adv);
}

.pwa-toast,
.pwa-install {
  position: fixed;
  right: 16px;
  bottom: calc(18px + env(safe-area-inset-bottom, 0px));
  z-index: 1150;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 12px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--card) 94%, transparent);
  backdrop-filter: blur(20px) saturate(145%);
  border: 1px solid var(--border2);
  box-shadow: var(--sh3);
  max-width: min(370px, calc(100vw - 24px));
}

.pwa-toast__txt {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text);
}

.pwa-toast__txt i {
  color: var(--copper);
}

.pwa-toast__btn,
.pwa-install__cta {
  padding: 7px 13px;
  border-radius: 999px;
  border: none;
  background: var(--primario);
  color: #fff;
  font-family: var(--font-heading);
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.pwa-install__icon {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  padding: 4px;
  background: var(--bg2);
  border: 1px solid var(--border);
  object-fit: contain;
  flex-shrink: 0;
}

.pwa-install__body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

.pwa-install__body strong {
  font-size: 0.82rem;
  color: var(--text);
  line-height: 1.2;
}

.pwa-install__body span {
  font-size: 0.72rem;
  color: var(--text2);
  line-height: 1.3;
  margin-top: 2px;
}

.pwa-install__close {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: var(--text3);
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
}

@media (max-width: 768px) {
  .pwa-toast,
  .pwa-install {
    left: 12px;
    right: 12px;
    max-width: none;
    bottom: calc(74px + env(safe-area-inset-bottom, 0px));
  }
}
</style>
