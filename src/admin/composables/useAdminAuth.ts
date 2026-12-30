import { computed, ref } from 'vue'
import { getSupabase } from '../../lib/supabase/client'
import type { User } from '@supabase/supabase-js'

const user = ref<User | null>(null)
const loading = ref(true)
const initialized = ref(false)
let authListenerBound = false

function onExpiredCallbackRegistry(): Array<() => void> {
  return listeners
}
const listeners: Array<() => void> = []

function init() {
  if (initialized.value) return
  initialized.value = true
  getSupabase()
    .auth.getSession()
    .then(({ data }) => {
      user.value = data.session?.user ?? null
      loading.value = false
    })
    .catch(() => {
      loading.value = false
    })

  if (!authListenerBound) {
    authListenerBound = true
    getSupabase().auth.onAuthStateChange((_event, session) => {
      const hadUser = Boolean(user.value)
      user.value = session?.user ?? null
      if (hadUser && !session?.user) {
        onExpiredCallbackRegistry().forEach((fn) => fn())
      }
    })
  }
}

init()

export function useAdminAuth() {
  const isAdmin = computed(() => {
    const role = (user.value?.app_metadata as Record<string, unknown> | undefined)?.role
    return role === 'admin'
  })

  function onSessionExpired(fn: () => void) {
    if (!listeners.includes(fn)) listeners.push(fn)
    return () => {
      const idx = listeners.indexOf(fn)
      if (idx >= 0) listeners.splice(idx, 1)
    }
  }

  async function signIn(email: string, password: string): Promise<string | null> {
    const { data, error } = await getSupabase().auth.signInWithPassword({ email, password })
    if (error) {
      if (error.message.toLowerCase().includes('invalid login')) {
        return 'Correo o contraseña incorrectos.'
      }
      return error.message
    }
    user.value = data.user
    return null
  }

  async function signOut(): Promise<void> {
    await getSupabase().auth.signOut()
    user.value = null
  }

  return { user, isAdmin, loading, signIn, signOut, onSessionExpired }
}
