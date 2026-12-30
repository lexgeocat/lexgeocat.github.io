import { ref } from 'vue'

export interface AdminToastState {
  message: string
  type: 'ok' | 'error'
  leaving: boolean
}

const toast = ref<AdminToastState | null>(null)
let leaveTimer: ReturnType<typeof setTimeout> | null = null
let clearTimer: ReturnType<typeof setTimeout> | null = null

function clearTimers() {
  if (leaveTimer) {
    clearTimeout(leaveTimer)
    leaveTimer = null
  }
  if (clearTimer) {
    clearTimeout(clearTimer)
    clearTimer = null
  }
}

export function useAdminToast() {
  function showToast(message: string, type: 'ok' | 'error' = 'ok', durationMs = 3200) {
    clearTimers()
    toast.value = { message, type, leaving: false }
    leaveTimer = setTimeout(() => {
      if (toast.value) toast.value.leaving = true
    }, Math.max(400, durationMs - 280))
    clearTimer = setTimeout(() => {
      toast.value = null
    }, durationMs)
  }

  function dismissToast() {
    clearTimers()
    toast.value = null
  }

  return { toast, showToast, dismissToast }
}
