import { getSupabase } from './supabase'
import { getRealListingById } from './data'
import { Listing } from './types'

/** IDs of every listing this user has favorited. Used to pre-check hearts
 *  on cards without one query per card. */
export async function getFavoriteIds(userId: string): Promise<Set<string>> {
  const supabase = getSupabase()
  if (!supabase) return new Set()
  const { data, error } = await supabase.from('favorites').select('property_id').eq('user_id', userId)
  if (error || !data) return new Set()
  return new Set(data.map((r: any) => r.property_id as string))
}

export async function isFavorited(userId: string, propertyId: string): Promise<boolean> {
  const supabase = getSupabase()
  if (!supabase) return false
  const { data } = await supabase
    .from('favorites').select('property_id')
    .eq('user_id', userId).eq('property_id', propertyId).maybeSingle()
  return !!data
}

/** Adds the favorite if missing, removes it if present. Returns the new state. */
export async function toggleFavorite(userId: string, propertyId: string): Promise<{ favorited: boolean; error: string | null }> {
  const supabase = getSupabase()
  if (!supabase) return { favorited: false, error: 'Supabase is not configured.' }
  const already = await isFavorited(userId, propertyId)
  if (already) {
    const { error } = await supabase.from('favorites').delete().eq('user_id', userId).eq('property_id', propertyId)
    return { favorited: false, error: error?.message || null }
  }
  const { error } = await supabase.from('favorites').insert({ user_id: userId, property_id: propertyId })
  return { favorited: true, error: error?.message || null }
}

/** Full listing objects for everything this user has favorited (real listings only —
 *  demo listings aren't in the database so they can't be favorited). Skips any listing
 *  that's since been deleted, rather than erroring. */
export async function getFavoriteListings(userId: string): Promise<Listing[]> {
  const ids = await getFavoriteIds(userId)
  const results = await Promise.all([...ids].map(id => getRealListingById(id)))
  return results.filter((l): l is Listing => l !== null)
}
