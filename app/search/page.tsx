import ListingCard from '@/components/ListingCard'
import { HOODS } from '@/lib/locations'
import { getListings } from '@/lib/data'

export default async function Search({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams
  const location = q.location || ''
  const type = q.type || ''
  const budget = Number(q.budget || 0)
  const results = await getListings({ location, type, budget })

  return (
    <main className="page"><section className="section"><div className="container">
      <div className="section-head"><div>
        <div className="eyebrow">NESTA SEARCH</div>
        <h2>{results.length.toLocaleString()} houses</h2>
        <div className="muted">Use the filters to narrow by hood, house type and budget.</div>
      </div></div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <form className="searchbar" style={{ boxShadow: 'none', marginTop: 0, padding: 0 }}>
          <select name="location" className="field" defaultValue={location}>
            <option value="">All locations</option>
            {Object.keys(HOODS).map(h => <option key={h}>{h}</option>)}
          </select>
          <select name="type" className="field" defaultValue={type}>
            <option value="">All types</option>
            <option>Bedsitter</option><option>1 Bedroom</option><option>2 Bedrooms</option>
          </select>
          <input name="budget" className="field" defaultValue={budget || ''} placeholder="Max rent" />
          <button className="btn btn-primary">Filter</button>
        </form>
      </div>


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

      <div className="grid">{results.slice(0, 60).map(l => <ListingCard key={l.id} l={l} />)}</div>
    </div></section></main>
  )
}
