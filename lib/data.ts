import { getSupabase } from './supabase'
import { locationMatches } from './locations'
import { Listing, PropertyRow, PropertyMediaRow, ProfileRow, VacancyStatus } from './types'

const ROOM_KEYS = ['sittingRoom', 'bedroom', 'bedroom2', 'bedroom4', 'bedroom3', 'kitchen', 'washroom'] as const
// Multiple labels can map to the same stored field — old listings used plain
// 'Bedroom'/'Kitchen' even for bedsitters; new ones use type-aware labels.
// Keeping both mapped means older listings' photos never disappear.
const ROOM_TYPE_MAP: Record<string, typeof ROOM_KEYS[number]> = {
  'Sitting Room': 'sittingRoom', 'Main Room': 'sittingRoom',
  'Bedroom': 'bedroom', 'Bedroom 1': 'bedroom', 'Bedroom 2': 'bedroom2', 'Bedroom 3': 'bedroom3', 'Bedroom 4': 'bedroom4',
  'Kitchen': 'kitchen', 'Washroom': 'washroom'
}

function publicUrlFor(path: string): string {
  const supabase = getSupabase()
  if (!supabase) return ''
  return supabase.storage.from('property-media').getPublicUrl(path).data.publicUrl
}

function vacancyLabelFromDate(dateStr: string): VacancyStatus {
  const days = Math.round((new Date(dateStr).getTime() - Date.now()) / 86400000)
  if (days <= 0) return 'Vacant now'
  if (days <= 5) return 'Vacant in 5 days'
  if (days <= 10) return 'Vacant in 10 days'
  if (days <= 15) return 'Vacant in 15 days'
  return 'Vacant in 30 days'
}

export function mapPropertyToListing(
  property: PropertyRow,
  media: PropertyMediaRow[],
  owner: ProfileRow | null
): Listing {
  const photos: Record<string, string> = {}
  for (const m of media) {
    if (m.media_type !== 'photo' || !m.room_type) continue
    const key = ROOM_TYPE_MAP[m.room_type]
    if (key) photos[key] = publicUrlFor(m.storage_path)
  }
  return {
    id: property.id,
    hood: property.hood,
    area: property.area,
    houseType: property.house_type,
    rent: property.rent,
    deposit: property.deposit ?? null,
    vacancy: vacancyLabelFromDate(property.vacancy_date),
    water: property.water || '—',
    security: property.security || '—',
    road: property.road || '—',
    internet: property.internet || '—',
    parking: property.parking || '—',
    sittingRoom: photos.sittingRoom || '',
    bedroom: photos.bedroom || '',
    bedroom2: photos.bedroom2 || undefined,
    bedroom3: photos.bedroom3 || undefined,
    bedroom4: photos.bedroom4 || undefined,
    kitchen: photos.kitchen || '',
    washroom: photos.washroom || '',
    contactName: owner?.full_name || 'Outgoing tenant',
    contactPhone: owner?.phone || undefined,
    caretakerName: property.caretaker_name || undefined,
    caretakerPhone: property.caretaker_phone || undefined,
    isDemo: false,
    ownerId: property.owner_id || undefined,
    status: property.status
  }
}

/** Real listings from Supabase. Returns [] if Supabase isn't configured or the query fails —
 *  callers decide whether/how to fall back to demo data, so this never silently pretends. */
export async function getRealListings(): Promise<Listing[]> {
  const supabase = getSupabase()
  if (!supabase) return []
  // Same split-query approach as getRealListingById — see the note there.
  const { data: props, error } = await supabase
    .from('properties').select('*').eq('status', 'active').order('created_at', { ascending: false })
  if (error) { console.error('[hama] list query failed:', JSON.stringify(error)); return [] }
  if (!props || props.length === 0) return []

  const ids = props.map((p: any) => p.id)
  const ownerIds = [...new Set(props.map((p: any) => p.owner_id).filter(Boolean))]
  const { data: media } = await supabase.from('property_media').select('*').in('property_id', ids)
  const { data: owners } = ownerIds.length
    ? await supabase.from('profiles').select('*').in('id', ownerIds)
    : { data: [] }

  const mediaBy = new Map<string, PropertyMediaRow[]>()
  for (const m of (media || []) as PropertyMediaRow[]) {
    const list = mediaBy.get(m.property_id) || []
    list.push(m); mediaBy.set(m.property_id, list)
  }
  const ownerBy = new Map((((owners || []) as ProfileRow[]).map(o => [o.id, o])))

  const listings = props.map((p: any) =>
    mapPropertyToListing(p as PropertyRow, mediaBy.get(p.id) || [], ownerBy.get(p.owner_id) || null)
  )

  // Listings with at least one admin-uploaded photo (ai_verified: false) show
  // first on the homepage/search — this is how "featured"/curated listings
  // surface above the rest, since that's the signal an admin has personally
  // reviewed and added photos for this one. Newest-first still applies within
  // each group (the query above already ordered by created_at).
  const hasAdminPhoto = (id: string) => (mediaBy.get(id) || []).some(m => m.ai_verified === false)
  return listings.sort((a, b) => {
    const aFeatured = hasAdminPhoto(a.id) ? 1 : 0
    const bFeatured = hasAdminPhoto(b.id) ? 1 : 0
    return bFeatured - aFeatured
  })
}

export async function getRealListingById(id: string): Promise<Listing | null> {
  const supabase = getSupabase()
  if (!supabase) { console.error('[hama] Supabase not configured'); return null }

  // Fetched as three simple queries rather than one query with embedded joins.
  // A single joined query fails as a whole if the embed errors (RLS on profiles,
  // a missing/renamed FK, or maybeSingle() choking on the embed), which surfaces
  // as a blanket 404 even when the property row is perfectly fine.
  const { data: prop, error: propErr } = await supabase
    .from('properties').select('*').eq('id', id).maybeSingle()

  if (propErr) { console.error('[hama] property query failed:', JSON.stringify(propErr)); return null }
  if (!prop) { console.error('[hama] no property row with id', id, '(does not exist, or RLS correctly hid it)'); return null }
  // No status check here on purpose: RLS already decides who's allowed to see this row
  // (public → active only; owner/admin → any status). If a row came back, the viewer
  // is allowed to see it — the page itself decides how to display a non-active one.

  const { data: media } = await supabase.from('property_media').select('*').eq('property_id', id)
  const { data: owner } = prop.owner_id
    ? await supabase.from('profiles').select('*').eq('id', prop.owner_id).maybeSingle()
    : { data: null }

  return mapPropertyToListing(prop as PropertyRow, (media || []) as PropertyMediaRow[], (owner || null) as ProfileRow | null)
}

/** Combined feed: real listings first, demo ones appended (clearly flagged
 *  isDemo) to fill the page while the real inventory is still small. Never
 *  mixes the two silently — every demo card carries isDemo:true so the UI
 *  can label it. */
/** Real listings only. Demo/filler listings were removed once there was
 *  enough real inventory — see lib/demo.ts, kept in the repo but no longer
 *  referenced, in case it's ever useful again (e.g. for a future test/staging
 *  environment). */
export async function getListings(filters: { location?: string; type?: string; budget?: number }): Promise<Listing[]> {
  const real = await getRealListings()
  return real.filter(l =>
    (!filters.location || locationMatches(l, filters.location)) &&
    (!filters.type || l.houseType === filters.type) &&
    (!filters.budget || l.rent <= filters.budget)
  )
}

export async function getListingById(id: string): Promise<Listing | null> {
  return getRealListingById(id)
}

/** All real listings owned by this user, any status (active + inactive), newest first.
 *  Used by /my-listings so a poster can see and manage everything they've posted. */
export async function getMyListings(ownerId: string): Promise<(Listing & { status: string })[]> {
  const supabase = getSupabase()
  if (!supabase) return []
  const { data: props, error } = await supabase
    .from('properties').select('*').eq('owner_id', ownerId).order('created_at', { ascending: false })
  if (error || !props || props.length === 0) return []

  const ids = props.map((p: any) => p.id)
  const { data: media } = await supabase.from('property_media').select('*').in('property_id', ids)
  const { data: owner } = await supabase.from('profiles').select('*').eq('id', ownerId).maybeSingle()

  const mediaBy = new Map<string, PropertyMediaRow[]>()
  for (const m of (media || []) as PropertyMediaRow[]) {
    const list = mediaBy.get(m.property_id) || []
    list.push(m); mediaBy.set(m.property_id, list)
  }

  return props.map((p: any) => ({
    ...mapPropertyToListing(p as PropertyRow, mediaBy.get(p.id) || [], (owner || null) as ProfileRow | null),
    status: p.status as string
  }))
}

/** Editable fields on a listing. RLS (see schema.sql "owner can update property")
 *  only allows this to succeed when the caller is signed in as the owner. */
export type ListingEditableFields = Partial<{
  rent: number; deposit: number | null; vacancyDate: string;
  water: string; security: string; road: string; internet: string; parking: string;
  caretakerName: string; caretakerPhone: string;
}>

export async function updateListing(id: string, fields: ListingEditableFields): Promise<{ error: string | null }> {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const patch: Record<string, any> = {}
  if (fields.rent !== undefined) patch.rent = fields.rent
  if (fields.deposit !== undefined) patch.deposit = fields.deposit
  if (fields.vacancyDate !== undefined) patch.vacancy_date = fields.vacancyDate
  if (fields.water !== undefined) patch.water = fields.water
  if (fields.security !== undefined) patch.security = fields.security
  if (fields.road !== undefined) patch.road = fields.road
  if (fields.internet !== undefined) patch.internet = fields.internet
  if (fields.parking !== undefined) patch.parking = fields.parking
  if (fields.caretakerName !== undefined) patch.caretaker_name = fields.caretakerName || null
  if (fields.caretakerPhone !== undefined) patch.caretaker_phone = fields.caretakerPhone || null
  const { error } = await supabase.from('properties').update(patch).eq('id', id)
  return { error: error?.message || null }
}

/** Soft delete: flips status to 'deleted' rather than removing the row, so
 *  photos/messages tied to it survive and the listing just stops appearing
 *  in search (which only reads status='active'). Uses the same owner-only
 *  RLS update policy as updateListing — no schema change needed. */
export async function deleteListing(id: string): Promise<{ error: string | null }> {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.from('properties').update({ status: 'deleted' }).eq('id', id)
  return { error: error?.message || null }
}

/** Reactivate a listing you'd deleted or marked let (e.g. tenant fell through). */
export async function reactivateListing(id: string): Promise<{ error: string | null }> {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.from('properties').update({ status: 'active' }).eq('id', id)
  return { error: error?.message || null }
}

/** Admin-only in practice (the UI only exposes this on /admin): marks a
 *  pending submission as not approved. Distinct from deleteListing's
 *  'deleted' status so a poster can tell "never approved" apart from
 *  "was live, then taken down". */
export async function rejectListing(id: string): Promise<{ error: string | null }> {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.from('properties').update({ status: 'rejected' }).eq('id', id)
  return { error: error?.message || null }
}

export async function isAdmin(userId: string): Promise<boolean> {
  const supabase = getSupabase()
  if (!supabase) return false
  const { data } = await supabase.from('profiles').select('is_admin').eq('id', userId).maybeSingle()
  return !!(data as any)?.is_admin
}

/** Every real listing on the site, any owner, any status — for the admin page.
 *  Relies on the "read active or own or admin properties" RLS policy; if the
 *  caller isn't actually an admin, this silently returns only what they'd
 *  normally see (their own + active), not an error. */
export async function getAllListingsAdmin(): Promise<(Listing & { status: string; ownerName: string })[]> {
  const supabase = getSupabase()
  if (!supabase) return []
  const { data: props, error } = await supabase
    .from('properties').select('*').order('created_at', { ascending: false })
  if (error || !props || props.length === 0) return []

  const ids = props.map((p: any) => p.id)
  const ownerIds = [...new Set(props.map((p: any) => p.owner_id).filter(Boolean))]
  const { data: media } = await supabase.from('property_media').select('*').in('property_id', ids)
  const { data: owners } = ownerIds.length
    ? await supabase.from('profiles').select('*').in('id', ownerIds)
    : { data: [] }

  const mediaBy = new Map<string, PropertyMediaRow[]>()
  for (const m of (media || []) as PropertyMediaRow[]) {
    const list = mediaBy.get(m.property_id) || []
    list.push(m); mediaBy.set(m.property_id, list)
  }
  const ownerBy = new Map((((owners || []) as ProfileRow[]).map(o => [o.id, o])))

  return props.map((p: any) => ({
    ...mapPropertyToListing(p as PropertyRow, mediaBy.get(p.id) || [], ownerBy.get(p.owner_id) || null),
    status: p.status as string,
    ownerName: ownerBy.get(p.owner_id)?.full_name || 'Unknown'
  }))
}

// ---- Admin photo management (see /admin/listing/[id]/photos) ----
// Regular posting only ever accepts fresh live-camera captures, on purpose —
// that's the whole trust mechanic. These admin-only functions are the one
// deliberate exception: they let an admin fix a listing's photos (replace a
// bad one, add a missing one, remove something inappropriate) without that
// bypass ever being available to ordinary posters.

export type PropertyMediaAdminRow = { id: string; room_type: string | null; storage_path: string; url: string }

export async function getPropertyMediaForAdmin(propertyId: string): Promise<PropertyMediaAdminRow[]> {
  const supabase = getSupabase()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('property_media').select('*').eq('property_id', propertyId).order('created_at', { ascending: true })
  if (error || !data) return []
  return (data as PropertyMediaRow[]).map(m => ({
    id: m.id, room_type: m.room_type, storage_path: m.storage_path, url: publicUrlFor(m.storage_path)
  }))
}

/** Admin uploads a photo from their gallery (not the live camera) for any
 *  listing. Stored under the LISTING OWNER's folder (not the admin's) so
 *  storage paths stay consistent with how every other photo on the site is
 *  organized; the admin-only storage policy is what makes writing into
 *  someone else's folder possible here. Marked ai_verified:false since it
 *  skipped the live-capture AI check — this is a deliberate, visible trade
 *  for admin convenience, not something silently presented as verified. */
export async function adminUploadPhoto(
  propertyId: string, listingOwnerId: string | undefined, roomLabel: string, file: File
): Promise<{ error: string | null }> {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { data: { user } } = await supabase.auth.getUser()
  const folder = listingOwnerId || user?.id
  if (!folder) return { error: 'Could not determine a storage folder for this upload.' }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const slug = roomLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  const path = `${folder}/${propertyId}/admin-${slug}-${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage.from('property-media').upload(path, file, { contentType: file.type || 'image/jpeg' })
  if (uploadError) return { error: uploadError.message }

  const { error: mediaError } = await supabase.from('property_media').insert({
    property_id: propertyId, room_type: roomLabel, media_type: 'photo',
    storage_path: path, captured_at: new Date().toISOString(), ai_verified: false
  })
  return { error: mediaError?.message || null }
}

/** Permanently removes a photo: deletes the actual file from storage AND its
 *  database row. Unlike deleteListing (a reversible soft delete), this is not
 *  recoverable. */
export async function adminDeletePhoto(mediaId: string, storagePath: string): Promise<{ error: string | null }> {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error: storageError } = await supabase.storage.from('property-media').remove([storagePath])
  if (storageError) return { error: storageError.message }
  const { error: rowError } = await supabase.from('property_media').delete().eq('id', mediaId)
  return { error: rowError?.message || null }
}

/** Every photo across every listing that came from the live camera (as opposed
 *  to an admin gallery upload) — i.e. ai_verified = true. Used for the
 *  one-time "clear out my test photos" bulk cleanup on /admin. */
/** Every photo across every listing that came from the live camera (as opposed
 *  to an admin gallery upload). Uses the storage path rather than the
 *  ai_verified flag to decide — adminUploadPhoto always names its files
 *  "admin-...", which is a reliable marker; ai_verified isn't, since some
 *  older listings' photos predate that being set consistently, which is why
 *  a previous version of this bulk cleanup missed some live-camera photos. */
export async function getAllLiveCameraMedia(): Promise<{ id: string; storage_path: string; property_id: string }[]> {
  const supabase = getSupabase()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('property_media').select('id, storage_path, property_id')
  if (error || !data) return []
  const rows = data as { id: string; storage_path: string; property_id: string }[]
  return rows.filter(r => !r.storage_path.includes('/admin-'))
}

/** Permanently deletes every live-camera photo across every listing (files +
 *  rows), leaving admin gallery uploads untouched. Deletes storage objects in
 *  one batched call per 100 items rather than one-by-one, since this can be a
 *  large list. Returns how many succeeded and any per-batch error messages. */
export async function adminBulkDeleteLiveCameraPhotos(
  onProgress?: (done: number, total: number) => void
): Promise<{ deleted: number; errors: string[]; listingsTakenDown: number }> {
  const supabase = getSupabase()
  if (!supabase) return { deleted: 0, errors: ['Supabase is not configured.'], listingsTakenDown: 0 }
  const rows = await getAllLiveCameraMedia()

  const errors: string[] = []
  let deleted = 0
  // Smaller batches than before, and each one retried once on a genuine
  // network failure (e.g. "Failed to fetch" from a dropped mobile connection)
  // before being recorded as an error — a single bad request no longer
  // aborts the whole cleanup or leaves the button stuck.
  const BATCH = 20
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    const paths = batch.map(r => r.storage_path)
    const ids = batch.map(r => r.id)

    let attempt = 0
    let batchOk = false
    let lastMessage = ''
    while (attempt < 2 && !batchOk) {
      attempt++
      try {
        const { error: storageError } = await supabase.storage.from('property-media').remove(paths)
        if (storageError) { lastMessage = storageError.message; continue }
        const { error: rowError } = await supabase.from('property_media').delete().in('id', ids)
        if (rowError) { lastMessage = rowError.message; continue }
        batchOk = true
      } catch (e: any) {
        // storage.remove() can reject outright (not just return {error}) on a
        // real network failure — e.g. "TypeError: Failed to fetch" — this
        // catch is what stops that from being an unhandled crash.
        lastMessage = e?.message || 'Network error — check your connection and try again.'
      }
    }
    if (batchOk) deleted += batch.length
    else errors.push(`Batch ${Math.floor(i / BATCH) + 1}: ${lastMessage}`)
    onProgress?.(Math.min(i + BATCH, rows.length), rows.length)
  }

  // A listing that lost every photo doesn't vanish on its own — it just sits
  // there with a blank thumbnail. So after deleting, sweep EVERY active listing
  // (not only the ones touched in this run — listings emptied by an earlier run
  // would otherwise never be checked again) and take down any with zero photos.
  const sweep = await adminTakeDownPhotolessListings()
  if (sweep.error) errors.push(`Taking down empty listings: ${sweep.error}`)
  return { deleted, errors, listingsTakenDown: sweep.takenDown }
}

/** Active listings that currently have no photos at all. Counted per listing
 *  (exact count, no row-limit surprises) so a listing is only ever flagged if it
 *  genuinely has zero media rows. */
export async function getPhotolessActiveListingIds(): Promise<string[]> {
  const supabase = getSupabase()
  if (!supabase) return []
  const { data: props, error } = await supabase.from('properties').select('id').eq('status', 'active')
  if (error || !props || props.length === 0) return []
  const checks = await Promise.all(props.map(async (p: any) => {
    const { count } = await supabase
      .from('property_media').select('id', { count: 'exact', head: true }).eq('property_id', p.id)
    return { id: p.id as string, count: count ?? -1 }
  }))
  // count of -1 means the count query failed — never treat that as "no photos".
  return checks.filter(c => c.count === 0).map(c => c.id)
}

/** Takes down (soft delete, restorable from /admin) every active listing that
 *  has no photos. Pending listings are left alone — approving those is a
 *  manual decision. */
export async function adminTakeDownPhotolessListings(): Promise<{ takenDown: number; error: string | null }> {
  const supabase = getSupabase()
  if (!supabase) return { takenDown: 0, error: 'Supabase is not configured.' }
  const ids = await getPhotolessActiveListingIds()
  if (ids.length === 0) return { takenDown: 0, error: null }
  const { error } = await supabase.from('properties').update({ status: 'deleted' }).in('id', ids)
  return { takenDown: error ? 0 : ids.length, error: error?.message || null }
}
