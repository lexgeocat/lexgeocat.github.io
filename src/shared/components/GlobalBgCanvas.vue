<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import isotipoSm from '@/assets/img/isotipo-sm.webp'
import { mountCanvasEngine, type MountedCanvasEngine } from '../backgrounds'
import { useCanvasBackground } from '../composables/useCanvasBackground'

const { effectiveBg } = useCanvasBackground()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const readyToPaint = ref(false)

let engine: MountedCanvasEngine | null = null
let bootTimer = 0

function syncHtmlAttr(mode: string) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.canvasBg = mode
}

function mountCurrent() {
  engine?.destroy()
  engine = null

  const mode = effectiveBg.value
  syncHtmlAttr(mode)

  if (mode === 'ninguno') {
    readyToPaint.value = false
    return
  }
  const cv = canvasRef.value
  if (!cv) return

  engine = mountCanvasEngine(cv, {
    mode,
    isotipoSrc: isotipoSm,
  })
  readyToPaint.value = true
}

watch(effectiveBg, async () => {
  if (bootTimer) {
    window.clearTimeout(bootTimer)
    bootTimer = 0
  }
  await nextTick()
  mountCurrent()
})

onMounted(() => {
  syncHtmlAttr(effectiveBg.value)
  // Diferir brevemente el inicio del motor Canvas global para no competir con el LCP del Hero en móvil
  bootTimer = window.setTimeout(() => {
    bootTimer = 0
    mountCurrent()
  }, 420)
})

onUnmounted(() => {
  if (bootTimer) window.clearTimeout(bootTimer)
  engine?.destroy()
  engine = null
  if (typeof document !== 'undefined') {
    delete document.documentElement.dataset.canvasBg
  }
})
</script>

<template>
  <canvas
    v-show="effectiveBg !== 'ninguno'"
    ref="canvasRef"
    class="lgc-global-canvas"
    :class="{ 'is-ready': readyToPaint }"
    aria-hidden="true"
  />
</template>

<style scoped>
.lgc-global-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
  display: block;
  opacity: 0;
  transition: opacity 0.45s ease;
}

.lgc-global-canvas.is-ready {
  opacity: 1;
}
</style>
