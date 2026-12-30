import { getSupabase } from '../../lib/supabase/client'

export async function getAdminAccessToken(): Promise<string> {
  const { data } = await getSupabase().auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sesión expirada. Vuelve a iniciar sesión.')
  return token
}
