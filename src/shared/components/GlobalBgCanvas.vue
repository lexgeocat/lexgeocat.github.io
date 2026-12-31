<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import isotipo from '@/assets/img/isotipo.webp'
import { mountCanvasEngine, type MountedCanvasEngine } from '../backgrounds'
import { useCanvasBackground } from '../composables/useCanvasBackground'

const { effectiveBg } = useCanvasBackground()
const canvasRef = ref<HTMLCanvasElement | null>(null)

let engine: MountedCanvasEngine | null = null

function syncHtmlAttr(mode: string) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.canvasBg = mode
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
    isotipoSrc: isotipo,
  })
}

watch(effectiveBg, async () => {
  await nextTick()
  mountCurrent()
})

onMounted(() => {
  mountCurrent()
})

onUnmounted(() => {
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
}
</style>
