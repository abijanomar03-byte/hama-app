'use client'
import { useEffect, useState } from 'react'
import { getSupabase } from '@/lib/supabase'
import { isFavorited, toggleFavorite } from '@/lib/favorites'

export default function FavoriteButton({ propertyId }: { propertyId: string }) {
  const [userId, setUserId] = useState<string | null>(null)
  const [favorited, setFavorited] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) return
    supabase.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id || null
      setUserId(uid)
      if (uid) setFavorited(await isFavorited(uid, propertyId))
    })
  }, [propertyId])

  async function onClick(e: React.MouseEvent) {
    // Card wraps this button in a <Link> — stop the click from also navigating.
    e.preventDefault()
    e.stopPropagation()
    if (!userId) { window.location.href = `/auth?next=${encodeURIComponent(window.location.pathname)}`; return }
    if (busy) return
    setBusy(true)
    const prev = favorited
    setFavorited(!prev) // optimistic
    const { favorited: newState, error } = await toggleFavorite(userId, propertyId)
    if (error) setFavorited(prev) // revert on failure
    else setFavorited(newState)
    setBusy(false)
  }

  return (
    <button
      onClick={onClick}
      aria-label={favorited ? 'Remove from favorites' : 'Save to favorites'}
      aria-pressed={favorited}
      style={{
        position: 'absolute', top: 8, right: 8, zIndex: 2,
        width: 32, height: 32, borderRadius: '50%', border: 'none',
        background: 'rgba(0,0,0,0.55)', color: favorited ? '#ff4d6d' : '#fff',
        fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', lineHeight: 1
      }}
    >
      {favorited ? '♥' : '♡'}
    </button>
  )
}
