import Link from 'next/link'
import SearchBar from '@/components/SearchBar'
import ListingCard from '@/components/ListingCard'
import { getListings } from '@/lib/data'

// Refresh from the database about once a minute
export const revalidate = 60

export default async function Home() {
  const all = await getListings({})
  const featured = all.slice(0, 8)

  return (
    <main className="page">
      <section className="hero"><div className="container">
        <div className="eyebrow" style={{ opacity: .75 }}>TENANT-POWERED HOUSE HUNTING</div>
        <h1>Find a home from people who actually lived there.</h1>
        <p>Real room photos, rent, water, security, road access and vacancy timing — shared by tenants who are moving out.</p>
        <SearchBar />
      </div></section>
      <section className="section"><div className="container">
        <div className="section-head">
          <div>
            <h2>Houses currently available</h2>
            <div className="muted">{all.length > 0 ? `${all.length} listing${all.length === 1 ? '' : 's'} available now` : 'No listings yet — be the first to post one'}</div>
          </div>
          <Link href="/search" className="btn btn-secondary">View all</Link>
        </div>
        <div className="grid">{featured.map(l => <ListingCard key={l.id} l={l} />)}</div>
      </div></section>
      <section className="section" style={{ paddingTop: 8 }}><div className="container"><div className="panel">
        <div className="two">
          <div>
            <div className="eyebrow">HOW NESTA WORKS</div>
            <h2 style={{ margin: '7px 0 10px' }}>Moving out? Help the next person.</h2>
            <p className="muted">After you give notice, capture your current home using Nesta&apos;s live camera, add the living details, and publish your vacancy. Posting unlocks the wider marketplace.</p>
            <Link href="/post" className="btn btn-primary">I&apos;m moving out →</Link>
          </div>
          <div><div className="notice"><b>Fresh by design.</b><br />Every listing&apos;s photos are captured live and checked by AI to confirm they actually show a house — no gallery uploads, no recycled photos.</div></div>
        </div>
      </div></div></section>
      
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">KENYAN HOMES</div>
              <h2>Get a feel for the homes around you.</h2>
              <p className="muted">Real photographs of Kenyan residential buildings. These are illustrative photos, not available listings.</p>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            <div>
              <img src="/images/kenya-homes/nairobi-home.jpg" alt="Residential home in Nairobi, Kenya" style={{ width: '100%', height: 220, objectFit: 'cover', borderRadius: 12 }} />
              <p className="muted" style={{ fontSize: 12 }}>Photo: Nina R · <a href="https://commons.wikimedia.org/wiki/File:Nairobi,_Kenya_(49906660812).jpg" target="_blank" rel="noreferrer">CC BY 2.0</a></p>
            </div>
            <div>
              <img src="/images/kenya-homes/kenyan-apartments.jpg" alt="Apartment building in Kenya" style={{ width: '100%', height: 220, objectFit: 'cover', borderRadius: 12 }} />
              <p className="muted" style={{ fontSize: 12 }}>Photo: Lijova1 · <a href="https://commons.wikimedia.org/wiki/File:Building_apartments.jpg" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></p>
            </div>
            <div>
              <img src="/images/kenya-homes/kenyan-homes.jpg" alt="Kenyan residential apartments" style={{ width: '100%', height: 220, objectFit: 'cover', borderRadius: 12 }} />
              <p className="muted" style={{ fontSize: 12 }}>Photo: Mwe17 · <a href="https://commons.wikimedia.org/wiki/File:Artistic_Photo_of_Kenyan_Apartments.jpg" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></p>
            </div>
          </div>
        </div>
      </section>

      <footer className="footer"><div className="container">Nesta MVP · {all.length.toLocaleString()} listing{all.length === 1 ? '' : 's'}.</div></footer>
    </main>
  )
}
