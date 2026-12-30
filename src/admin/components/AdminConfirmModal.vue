<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useFocusTrap } from '../../shared/composables/useFocusTrap'
import { useConfirmDialog } from '../composables/useConfirmDialog'

const { state, answer } = useConfirmDialog()
const modalRef = ref<HTMLElement | null>(null)
const trap = useFocusTrap(modalRef)

watch(state, (val) => {
  if (val) trap.activate()
  else trap.deactivate()
})

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' && state.value) answer(false)
}

onMounted(() => document.addEventListener('keydown', onKeyDown))
onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown)
  trap.deactivate()
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="state"
      class="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      :aria-label="state.title"
      @click.self="answer(false)"
    >
      <div
        ref="modalRef"
        class="admin-modal admin-modal--sm"
      >
        <div class="admin-modal-head">
          <h3>{{ state.title }}</h3>
          <button
            type="button"
            class="admin-btn admin-btn--ghost admin-btn--sm"
            aria-label="Cerrar confirmación"
            @click="answer(false)"
          >
            <i
              aria-hidden="true"
              class="fa-solid fa-xmark"
            />
          </button>
        </div>
        <div class="admin-modal-body">
          <p style="font-size: 0.9rem; color: var(--text2); line-height: 1.55">
            {{ state.message }}
          </p>
          <div class="admin-modal-actions">
            <button
              type="button"
              class="admin-btn admin-btn--outline"
              @click="answer(false)"
            >
              {{ state.cancelText }}
            </button>
            <button
              type="button"
              :class="['admin-btn', state.danger ? 'admin-btn--danger' : '']"
              @click="answer(true)"
            >
              {{ state.confirmText }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
