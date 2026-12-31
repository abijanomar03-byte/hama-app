'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { HOODS } from '@/lib/locations'

export default function SearchBar() {
  const [query, setQuery] = useState('')
  const [selectedLocation, setSelectedLocation] = useState('')
  const [selectedEstate, setSelectedEstate] = useState('')
  const [showLocations, setShowLocations] = useState(false)
  const [type, setType] = useState('')
  const [budget, setBudget] = useState('')
  const router = useRouter()

  const areas = selectedLocation
    ? HOODS[selectedLocation as keyof typeof HOODS]
    : []

  const parentMatches = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term || selectedLocation) return []
    return Object.keys(HOODS)
      .filter(area => area.toLowerCase().includes(term))
      .slice(0, 7)
  }, [query, selectedLocation])

  const estateMatches = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term || selectedLocation) return []
    return Object.entries(HOODS).flatMap(([parent, estates]) =>
      estates
        .filter(estate => estate.toLowerCase().includes(term))
        .map(estate => ({ parent, estate }))
    ).slice(0, 7)
  }, [query, selectedLocation])

  const chooseLocation = (area: string) => {
    setSelectedLocation(area)
    setSelectedEstate('')
    setQuery(area)
    setShowLocations(true)
  }

  const chooseEstate = (parent: string, estate: string) => {
    setSelectedLocation(parent)
    setSelectedEstate(estate)
    setQuery(`${parent} · ${estate}`)
    setShowLocations(false)
  }

  const go = () => {
    const location = selectedEstate || selectedLocation || query.trim()
    const params = new URLSearchParams()
    if (location) params.set('location', location)
    if (type) params.set('type', type)
    if (budget.trim()) params.set('budget', budget.trim())
    router.push(`/search?${params.toString()}`)
  }

  return (
    <div className="searchbar">
      <div style={{ position: 'relative', minWidth: 0 }}>
        <input
          className="field"
          style={{ width: '100%' }}
          placeholder="Search area or estate e.g. Kasarani"
          value={query}
          onFocus={() => setShowLocations(true)}
          onChange={event => {
            setQuery(event.target.value)
            setSelectedLocation('')
            setSelectedEstate('')
            setShowLocations(true)
          }}
          onKeyDown={event => {
            if (event.key === 'Escape') setShowLocations(false)
            if (event.key === 'Enter') {
              event.preventDefault()
              go()
            }
          }}
        />

        {showLocations && (
          <div style={{
            position: 'absolute',
            zIndex: 50,
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            maxHeight: 320,
            overflowY: 'auto',
            background: 'white',
            color: '#172033',
            border: '1px solid #d8dee8',
            borderRadius: 10,
            boxShadow: '0 12px 30px rgba(0,0,0,.14)'
          }}>
            {areas.length > 0 && (
              <>
                <div style={{ padding: '10px 13px', fontSize: 12, fontWeight: 700, color: '#667085' }}>
                  ESTATES IN {selectedLocation.toUpperCase()}
                </div>
                {areas.map(estate => (
                  <button
                    key={estate}
                    type="button"
                    onClick={() => chooseEstate(selectedLocation, estate)}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '11px 13px',
                      border: 0,
                      borderTop: '1px solid #eef0f4',
                      background: 'white',
                      color: '#172033',
                      cursor: 'pointer'
                    }}
                  >
                    {estate}
                  </button>
                ))}
              </>
            )}

            {parentMatches.length > 0 && (
              <>
                <div style={{ padding: '10px 13px', fontSize: 12, fontWeight: 700, color: '#667085' }}>
                  AREAS
                </div>
                {parentMatches.map(area => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => chooseLocation(area)}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '11px 13px',
                      border: 0,
                      borderTop: '1px solid #eef0f4',
                      background: 'white',
                      color: '#172033',
                      cursor: 'pointer'
                    }}
                  >
                    <strong>{area}</strong>
                    <span style={{ display: 'block', fontSize: 12, color: '#667085', marginTop: 2 }}>
                      Main area · Select to view estates
                    </span>
                  </button>
                ))}
              </>
            )}

            {estateMatches.length > 0 && (
              <>
                <div style={{ padding: '10px 13px', fontSize: 12, fontWeight: 700, color: '#667085' }}>
                  MATCHING ESTATES
                </div>
                {estateMatches.map(({ parent, estate }) => (
                  <button
                    key={`${parent}-${estate}`}
                    type="button"
                    onClick={() => chooseEstate(parent, estate)}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '11px 13px',
                      border: 0,
                      borderTop: '1px solid #eef0f4',
                      background: 'white',
                      color: '#172033',
                      cursor: 'pointer'
                    }}
                  >
                    <strong>{estate}</strong>
                    <span style={{ display: 'block', fontSize: 12, color: '#667085', marginTop: 2 }}>
                      {parent}
                    </span>
                  </button>
                ))}
              </>
            )}

            {query.trim() && parentMatches.length === 0 && estateMatches.length === 0 && areas.length === 0 && (
              <div style={{ padding: 14, color: '#667085', fontSize: 13 }}>
                No matching areas found. Try another spelling.
              </div>
            )}
          </div>
        )}
      </div>

      <select className="field" value={type} onChange={event => setType(event.target.value)}>
        <option value="">House type</option>
        <option>Bedsitter</option>
        <option>1 Bedroom</option>
        <option>2 Bedrooms</option>
        <option>3 Bedrooms</option>
        <option>4 Bedrooms</option>
      </select>

      <input
        className="field"
        placeholder="Max rent e.g. 18000"
        inputMode="numeric"
        value={budget}
        onChange={event => setBudget(event.target.value)}
      />

      <button className="btn btn-primary" onClick={go}>
        Search
      </button>
    </div>
  )
}
