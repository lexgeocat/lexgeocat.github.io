<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import isotipoSm from '@/assets/img/isotipo-sm.webp'
import { mountCanvasEngine, type MountedCanvasEngine } from '../backgrounds'
import { useCanvasBackground } from '../composables/useCanvasBackground'

const { effectiveBg } = useCanvasBackground()
const canvasRef = ref<HTMLCanvasElement | null>(null)

let engine: MountedCanvasEngine | null = null
let bootTimer = 0
const bootEvents = ['pointerdown', 'scroll', 'touchstart'] as const

function syncHtmlAttr(mode: string) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.canvasBg = mode
}

function clearBootListeners() {
  if (bootTimer) {
    window.clearTimeout(bootTimer)
    bootTimer = 0
  }
  for (const ev of bootEvents) {
    window.removeEventListener(ev, bootNow)
  }
}

function mountCurrent() {
  engine?.destroy()
  engine = null

  const mode = effectiveBg.value
  syncHtmlAttr(mode)

  if (mode === 'ninguno') return
  const cv = canvasRef.value
  if (!cv) return

  engine = mountCanvasEngine(cv, {
    mode,
    isotipoSrc: isotipoSm,
  })
}

function bootNow() {
  clearBootListeners()
  mountCurrent()
}

watch(effectiveBg, async () => {
  clearBootListeners()
  await nextTick()
  mountCurrent()
})

onMounted(() => {
  syncHtmlAttr(effectiveBg.value)
  // En escritorio inicia tras el primer paint; en móvil se difiere para liberar CPU durante el LCP
  const delay = window.innerWidth < 768 ? 2200 : 320
  for (const ev of bootEvents) {
    window.addEventListener(ev, bootNow, { once: true, passive: true })
  }
  bootTimer = window.setTimeout(bootNow, delay)
})

onUnmounted(() => {
  clearBootListeners()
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
  contain: strict;
  transform: translateZ(0);
}
</style>
