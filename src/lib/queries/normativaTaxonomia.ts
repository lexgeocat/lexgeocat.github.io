import { getSupabase } from '../supabase/client'
import type { NormativaGrupo, NormativaTipo } from '../../types/supabase'

export async function fetchNormativaGrupos(): Promise<NormativaGrupo[]> {
  const { data, error } = await getSupabase()
    .from('normativa_grupos')
    .select('*')
    .order('orden', { ascending: true })
  if (error) throw new Error(`[normativa_grupos] ${error.message}`)
  return data ?? []
}

export async function upsertNormativaGrupo(payload: {
  id: string
  numeral: string
  nombre: string
  orden: number
}): Promise<void> {
  const { error } = await getSupabase().from('normativa_grupos').upsert(payload)
  if (error) throw new Error(`[normativa_grupos] ${error.message}`)
}

export async function deleteNormativaGrupo(id: string): Promise<void> {
  const { error } = await getSupabase().from('normativa_grupos').delete().eq('id', id)
  if (error) throw new Error(`[normativa_grupos] ${error.message}`)
}

export async function fetchNormativaTipos(): Promise<NormativaTipo[]> {
  const { data, error } = await getSupabase()
    .from('normativa_tipos')
    .select('*')
    .eq('activo', true)
    .order('orden', { ascending: true })
  if (error) throw new Error(`[normativa_tipos] ${error.message}`)
  return data ?? []
}

export async function fetchNormativaTiposAdmin(): Promise<NormativaTipo[]> {
  const { data, error } = await getSupabase()
    .from('normativa_tipos')
    .select('*')
    .order('orden', { ascending: true })
  if (error) throw new Error(`[normativa_tipos] ${error.message}`)
  return data ?? []
}

export async function upsertNormativaTipo(payload: {
  id: string
  grupo_id: string
  numero: number
  nombre: string
  orden: number
  activo: boolean
}): Promise<void> {
  const { error } = await getSupabase().from('normativa_tipos').upsert(payload)
  if (error) throw new Error(`[normativa_tipos] ${error.message}`)
}

export async function deleteNormativaTipo(id: string): Promise<void> {
  const { error } = await getSupabase().from('normativa_tipos').delete().eq('id', id)
  if (error) throw new Error(`[normativa_tipos] ${error.message}`)
}
