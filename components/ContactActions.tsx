'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase'
import { Listing } from '@/lib/types'

export default function ContactActions({ l }: { l: Listing }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) { setUserId(null); return }
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id || null))
  }, [])

  if (l.isDemo) {
    return <button className="btn btn-primary" style={{ width: '100%', marginTop: 12 }} disabled>Demo listing — no contact</button>
  }

  const isOwner = userId && l.ownerId && userId === l.ownerId

  if (isOwner) {
    return (
      <Link
        href={`/listing/${encodeURIComponent(l.id)}/edit`}
        className="btn btn-primary"
        style={{ width: '100%', marginTop: 12, display: 'block', textAlign: 'center', textDecoration: 'none' }}
      >
        This is your listing — Edit
      </Link>
    )
  }

  const messageHref = l.ownerId
    ? `/messages/${encodeURIComponent(l.ownerId)}?property=${encodeURIComponent(l.id)}`
    : `/auth?next=${encodeURIComponent(`/listing/${l.id}`)}`

  return (
    <>
      {l.contactPhone && (
        <a
          className="btn btn-primary"
          style={{ width: '100%', marginTop: 12, display: 'block', textAlign: 'center' }}
          href={`tel:${l.contactPhone.replace(/\s+/g, '')}`}
        >
          Call {l.contactName}
        </a>
      )}
      <Link
        href={messageHref}
        className="btn btn-secondary"
        style={{ width: '100%', marginTop: l.contactPhone ? 8 : 12, display: 'block', textAlign: 'center', textDecoration: 'none' }}
      >
        Message {l.contactName}
      </Link>
    </>
  )
}
