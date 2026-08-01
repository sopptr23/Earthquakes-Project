import { useEffect, useState } from 'react'
import MapView from './components/MapView'
import FilterBar from './components/FilterBar'
import Legend from './components/Legend'
import { fetchRecentEarthquakes, filterByDays } from './lib/usgs'
import './App.css'

export default function App() {
  const [allEarthquakes, setAllEarthquakes] = useState([])
  const [faults, setFaults] = useState(null)
  const [selectedDays, setSelectedDays] = useState(30)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)

  useEffect(() => {
    Promise.all([
      fetchRecentEarthquakes(),
      fetch('/data/faults.geojson').then((res) => {
        if (!res.ok) throw new Error(`Failed to load fault data: ${res.status}`)
        return res.json()
      }),
    ])
      .then(([earthquakes, faultData]) => {
        setAllEarthquakes(earthquakes)
        setFaults(faultData)
        setStatus('ready')
      })
      .catch((err) => {
        setError(err.message)
        setStatus('error')
      })
  }, [])

  const visibleEarthquakes = filterByDays(allEarthquakes, selectedDays)

  return (
    <div className="app">
      <header className="app-header">
        <h1>US Earthquakes &amp; Fault Lines</h1>
      </header>

      {status === 'loading' && <div className="status-banner">Loading earthquake data…</div>}
      {status === 'error' && (
        <div className="status-banner status-error">Failed to load data: {error}</div>
      )}

      <FilterBar
        selectedDays={selectedDays}
        onSelect={setSelectedDays}
        earthquakeCount={visibleEarthquakes.length}
      />

      <div className="map-wrapper">
        <MapView faults={faults} earthquakes={visibleEarthquakes} />
        <Legend />
      </div>
    </div>
  )
}
