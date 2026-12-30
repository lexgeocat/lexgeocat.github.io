import { ref } from 'vue'

export interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

const state = ref<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null)

export function useConfirmDialog() {
  function askConfirm(opts: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => {
      state.value = {
        title: opts.title,
        message: opts.message,
        confirmText: opts.confirmText ?? 'Confirmar',
        cancelText: opts.cancelText ?? 'Cancelar',
        danger: opts.danger ?? true,
        resolve,
      }
    })
  }

  function answer(ok: boolean) {
    const current = state.value
    state.value = null
    current?.resolve(ok)
  }

  return { state, askConfirm, answer }
}
