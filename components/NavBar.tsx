'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getSupabase } from '@/lib/supabase'
import { isAdmin } from '@/lib/data'

export default function NavBar() {
  const [userId, setUserId] = useState<string | null | undefined>(undefined) // undefined = still checking
  const [admin, setAdmin] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) { setUserId(null); return }
    supabase.auth.getUser().then(({ data }) => {
      const uid = data.user?.id || null
      setUserId(uid)
      if (uid) isAdmin(uid).then(setAdmin)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id || null
      setUserId(uid)
      if (uid) isAdmin(uid).then(setAdmin); else setAdmin(false)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  async function logout() {
    const supabase = getSupabase()
    if (!supabase) return
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  const links = (
    <>
      <Link href="/" onClick={() => setMenuOpen(false)}>Home</Link>
      <Link href="/search" onClick={() => setMenuOpen(false)}>Find a home</Link>
      <Link href="/post" onClick={() => setMenuOpen(false)}>Post your house</Link>
      {userId && <Link href="/my-listings" onClick={() => setMenuOpen(false)}>My listings</Link>}
      {userId && <Link href="/favorites" onClick={() => setMenuOpen(false)}>Favorites</Link>}
      {userId && <Link href="/messages" onClick={() => setMenuOpen(false)}>Messages</Link>}
      {admin && <Link href="/admin" onClick={() => setMenuOpen(false)}>Admin</Link>}
      {userId && (
        <button
          onClick={() => { setMenuOpen(false); logout() }}
          style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', font: 'inherit', padding: 0, textAlign: 'left' }}
        >
          Log out
        </button>
      )}
    </>
  )

  return (
    <header className="nav">
      <div className="container navin">
        <Link href="/" className="brand">Nesta</Link>
        <nav className="navlinks">{links}</nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link href="/post" className="btn btn-primary">I&apos;m Moving Out</Link>
          <button
            className="mobile-menu-btn"
            aria-label="Menu"
            onClick={() => setMenuOpen(o => !o)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>
      {menuOpen && (
        <div className="mobile-dropdown">
          {links}
        </div>
      )}
    </header>
  )
}
