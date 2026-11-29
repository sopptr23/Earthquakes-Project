import { useCallback, useEffect, useMemo, useState } from 'react'
import MapView from './components/MapView'
import HeaderCard from './components/HeaderCard'
import Legend from './components/Legend'
import { fetchRecentEarthquakes, filterByDays } from './lib/usgs'
import { fetchDetectingStations, fetchStations } from './lib/stations'
import { BASEMAPS } from './lib/basemaps'
import './App.css'

export default function App() {
  const [allEarthquakes, setAllEarthquakes] = useState([])
  const [faults, setFaults] = useState(null)
  const [selectedDays, setSelectedDays] = useState(30)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)

  const [basemapId, setBasemapId] = useState(BASEMAPS[0].id)
  const [showStations, setShowStations] = useState(false)
  const [stations, setStations] = useState({ status: 'idle', list: [] })
  // { quake, status: 'loading' | 'ready' | 'error', stations, picked, error }
  const [detection, setDetection] = useState(null)

  const load = useCallback(() => {
    setStatus('loading')
    setError(null)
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

  useEffect(load, [load])

  // Stations are only fetched the first time someone turns them on.
  const toggleStations = () => {
    const next = !showStations
    setShowStations(next)
    if (!next || stations.status === 'loading' || stations.status === 'ready') return
    setStations({ status: 'loading', list: [] })
    fetchStations()
      .then((list) => setStations({ status: 'ready', list }))
      .catch(() => setStations({ status: 'error', list: [] }))
  }

  const traceQuake = (quake) => {
    if (detection?.quake.id === quake.id) {
      setDetection(null)
      return
    }
    setDetection({ quake, status: 'loading' })
    // Ignore the answer if another quake was picked in the meantime.
    const settle = (next) =>
      setDetection((current) => (current?.quake.id === quake.id ? { quake, ...next } : current))
    fetchDetectingStations(quake)
      .then(({ stations: found, picked }) => settle({ status: 'ready', stations: found, picked }))
      .catch((err) => settle({ status: 'error', error: err.message }))
  }

  const visibleEarthquakes = useMemo(
    () => filterByDays(allEarthquakes, selectedDays),
    [allEarthquakes, selectedDays],
  )
  const basemap = BASEMAPS.find((b) => b.id === basemapId)

  return (
    <main className="app">
      <MapView
        basemap={basemap}
        faults={faults}
        earthquakes={visibleEarthquakes}
        stations={showStations ? stations.list : []}
        detection={detection}
        onTrace={traceQuake}
      />

      <HeaderCard
        status={status}
        error={error}
        onRetry={load}
        count={visibleEarthquakes.length}
        selectedDays={selectedDays}
        onSelectDays={setSelectedDays}
        detection={detection}
        onClearDetection={() => setDetection(null)}
      />
      <Legend
        basemapId={basemapId}
        onSelectBasemap={setBasemapId}
        showStations={showStations}
        stations={stations}
        onToggleStations={toggleStations}
      />
    </main>
  )
}
