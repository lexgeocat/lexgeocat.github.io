import { getSupabase } from '../supabase/client'
import type { Cotizacion } from '../../types/supabase'

export interface CotizacionInsert {
  servicio_id: string
  area: string
  detalles: Record<string, string | string[] | number>
  nota?: string
  rango_min?: number | null
  rango_max?: number | null
  multiplicador_aplicado?: number
  extra_aplicado?: number
}

export async function insertCotizacion(payload: CotizacionInsert): Promise<void> {
  const { error } = await getSupabase().from('cotizaciones').insert(payload)
  if (error) throw new Error(`[cotizaciones] ${error.message}`)
}

export async function fetchCotizacionesAdmin(limit = 500): Promise<Cotizacion[]> {
  const { data, error } = await getSupabase()
    .from('cotizaciones')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw new Error(`[cotizaciones] ${error.message}`)
  return data ?? []
}

export async function fetchCotizacionesPendientesCount(): Promise<number> {
  const { count, error } = await getSupabase()
    .from('cotizaciones')
    .select('id', { count: 'exact', head: true })
    .eq('contactado', false)
  if (error) return 0
  return count ?? 0
}

export async function setCotizacionContactado(
  id: string,
  contactado: boolean,
  notaSeguimiento?: string,
): Promise<void> {
  const payload: { contactado: boolean; nota_seguimiento?: string } = { contactado }
  if (notaSeguimiento !== undefined) payload.nota_seguimiento = notaSeguimiento
  const { error } = await getSupabase().from('cotizaciones').update(payload).eq('id', id)
  if (error) throw new Error(`[cotizaciones] ${error.message}`)
}

export async function deleteCotizacion(id: string): Promise<void> {
  const { error } = await getSupabase().from('cotizaciones').delete().eq('id', id)
  if (error) throw new Error(`[cotizaciones] ${error.message}`)
}
