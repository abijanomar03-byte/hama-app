import Link from 'next/link'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { getListingById } from '@/lib/data'
import { buildHamaWhatsAppLink } from '@/lib/whatsapp'
import ContactActions from '@/components/ContactActions'
import FavoriteButton from '@/components/FavoriteButton'

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const l = await getListingById(decodeURIComponent(id))
  if (!l) notFound()

  if (l.status && l.status !== 'active') {
    const statusText: Record<string, { eyebrow: string; body: string }> = {
      pending: {
        eyebrow: 'AWAITING APPROVAL',
        body: "This listing has been submitted and is waiting for a Nesta admin to review the photos before it goes public. You can see this page because you own it or have admin access."
      },
      rejected: {
        eyebrow: 'NOT APPROVED',
        body: "This listing wasn't approved to go public. You can edit it and it will need another review, or reach out if you're not sure why."
      }
    }
    const info = statusText[l.status] || {
      eyebrow: 'NOT LIVE',
      body: "This listing has been taken down and isn't visible to the public right now. You can see this page because you own it or have admin access."
    }
    return (
      <main className="page"><section className="section"><div className="container">
        <Link href="/search" className="muted" style={{ textDecoration: 'none' }}>← Back to houses</Link>
        <div className="panel" style={{ marginTop: 14, maxWidth: 520 }}>
          <div className="eyebrow">{info.eyebrow}</div>
          <h1 style={{ margin: '6px 0 8px', fontSize: 22 }}>{l.houseType} · {l.hood}</h1>
          <p className="muted">{info.body}</p>
          {l.ownerId && (
            <Link href={`/my-listings`} className="btn btn-primary" style={{ marginTop: 10, display: 'inline-block', textDecoration: 'none' }}>
              Manage in My Listings →
            </Link>
          )}
        </div>
      </div></section></main>
    )
  }

  const h = await headers()
  const origin = `${h.get('x-forwarded-proto') || 'https'}://${h.get('host') || ''}`
  const hamaLink = buildHamaWhatsAppLink(l, origin)

  // Room slots shown depend on house type (a bedsitter has no separate
  // bedroom/kitchen, 2 bedrooms gets a second bedroom slot) — but a slot is
  // also shown if it actually has a photo, so older listings captured before
  // this change never lose a photo just because the rules changed later.
  const bedroomCount = l.houseType === 'Bedsitter' ? 0
    : l.houseType === '1 Bedroom' ? 1
    : l.houseType === '2 Bedrooms' ? 2
    : l.houseType === '3 Bedrooms' ? 3 : 4
  const rooms: (readonly [string, string])[] = [['Sitting Room', l.sittingRoom]]
  const bedroomPhotos = [l.bedroom, l.bedroom2 || '', l.bedroom3 || '', l.bedroom4 || '']
  for (let i = 0; i < bedroomCount; i++) {
    if (i < 2 || bedroomPhotos[i]) rooms.push([`Bedroom ${i + 1}`, bedroomPhotos[i]])
  }
  if (bedroomCount > 0 || l.kitchen) rooms.push(['Kitchen', l.kitchen])
  rooms.push(['Washroom', l.washroom])

  return (
    <main className="page"><section className="section"><div className="container">
      <Link href="/search" className="muted" style={{ textDecoration: 'none' }}>← Back to houses</Link>
      <div style={{ marginTop: 20, marginBottom: 18 }}>
        <div className="eyebrow">NESTA HOUSE HANDOVER</div>
        <h1 style={{ fontSize: 30, margin: '6px 0' }}>{l.houseType} in {l.hood}</h1>
        <p className="muted" style={{ margin: 0 }}>Explore the home, meet the outgoing tenant and arrange a viewing.</p>
      </div>
      <div className="two" style={{ marginTop: 14 }}>
        <div className="panel" style={{ position: 'relative' }}>
          {!l.isDemo && <FavoriteButton propertyId={l.id} />}
          <div className="rooms">
            {rooms.map(([name, src]) => (
              <div className="room" key={name}>
                {src ? <img src={src} alt={name} /> : <div style={{ background: '#eee', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', fontSize: 13 }}>No photo yet</div>}
                <div className="rt">{name}</div>
              </div>
            ))}
          </div>
        </div>
        <aside className="panel">
          <span className="badge">{l.vacancy}</span>
          {l.isDemo && <span className="badge" style={{ marginLeft: 8, background: '#444' }}>DEMO LISTING</span>}
          <div className="price" style={{ fontSize: 28 }}>KSh {l.rent.toLocaleString()} <span style={{ fontSize: 14, fontWeight: 700 }}>/ month</span></div>
          <h2 style={{ fontSize: 21, margin: '7px 0' }}>House details</h2>
          <div className="muted">📍 {l.hood} · {l.area}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '13px 0', marginTop: 10, borderTop: '1px solid #eee', borderBottom: '1px solid #eee' }}>
            <span className="muted">Security deposit</span>
            <b>{l.deposit == null ? 'Not specified' : `KSh ${l.deposit.toLocaleString()}`}</b>
          </div>
          <div className="statgrid" style={{ marginTop: 16 }}>
            <div className="stat"><b>{l.water}</b><span className="muted">Water</span></div>
            <div className="stat"><b>{l.security}</b><span className="muted">Security</span></div>
            <div className="stat"><b>{l.road}</b><span className="muted">To road</span></div>
          </div>
          <div className="chips">
            <span className="chip">📶 {l.internet}</span>
            <span className="chip">🚗 Parking {l.parking}</span>
            <span className="chip">Fresh room captures</span>
          </div>
          <div className="notice" style={{ marginTop: 18 }}>
            <div className="eyebrow">OUTGOING TENANT</div>
            <h3 style={{ margin: '8px 0 4px', fontSize: 19 }}>{l.contactName}</h3>
            <p style={{ margin: 0 }}>
              {l.isDemo
                ? 'This is demonstration information, not a real house handover.'
                : 'This is the tenant currently moving out. Contact them to ask questions and arrange a viewing.'}
            </p>
          </div>
          <div className="notice" style={{ marginTop: 8 }}>
            <b>Important handover information</b><br />
            The incoming tenant must confirm the handover and obtain approval from the property owner or agent. Contacting the outgoing tenant does not guarantee the house.
          </div>
          {l.caretakerName && (
            <div className="notice" style={{ marginTop: 8 }}>
              🔑 Caretaker: {l.caretakerName}{l.caretakerPhone ? ` · ${l.caretakerPhone}` : ''}<br />
              Contact them if the tenant above has already moved out.
            </div>
          )}
          <ContactActions l={l} />
          {l.caretakerPhone && (
            <a
              className="btn btn-secondary"
              style={{ width: '100%', marginTop: 8, display: 'block', textAlign: 'center' }}
              href={`tel:${l.caretakerPhone.replace(/\s+/g, '')}`}
            >
              Call caretaker {l.caretakerName || ''}
            </a>
          )}
          {hamaLink && (
            <a
              href={hamaLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ width: '100%', marginTop: 8, display: 'block', textAlign: 'center', textDecoration: 'none' }}
            >
              📅 Arrange a viewing with the outgoing tenant
            </a>
          )}
        </aside>
      </div>
    </div></section></main>
  )
}
