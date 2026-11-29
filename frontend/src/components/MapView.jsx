import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { MapContainer, TileLayer, GeoJSON, CircleMarker, Popup, ZoomControl, useMap } from 'react-leaflet'
import { magnitudeColor, magnitudeLevel, magnitudeRadius } from '../lib/usgs'
import { NETWORK_NAMES, hasPhasePicks } from '../lib/stations'

const US_CENTER = [39.5, -98.35]
const INK = '#1e2235'

// One shared canvas for every vector layer. Thousands of quakes and stations
// draw much faster on canvas than as SVG, and `tolerance` widens the click
// target around the tiny dots. It has to be a single canvas, because stacked
// canvases block clicks from reaching the layers underneath.
const canvasRenderer = L.canvas({ padding: 0.5, tolerance: 4 })

const faultStyle = { color: '#3b3f4c', weight: 1, opacity: 0.35 }
const stationStyle = { radius: 4, color: INK, weight: 1, opacity: 0.7, fillColor: '#ffffff', fillOpacity: 0.95 }
const detectedStyle = { radius: 6, color: '#ffffff', weight: 1.5, opacity: 1, fillColor: INK, fillOpacity: 1 }
const rayStyle = { color: INK, weight: 1, opacity: 0.3, interactive: false }

// Seismic stations are drawn as triangles, as on seismology maps.
// Leaflet has no triangle marker, so this draws one onto the shared canvas.
const TriangleMarker = L.CircleMarker.extend({
  _updatePath() {
    const renderer = this._renderer
    if (!renderer._drawing || this._empty()) return
    const { x, y } = this._point
    const r = this._radius
    const ctx = renderer._ctx
    ctx.beginPath()
    ctx.moveTo(x, y - r)
    ctx.lineTo(x + r * 0.866, y + r * 0.5)
    ctx.lineTo(x - r * 0.866, y + r * 0.5)
    ctx.closePath()
    renderer._fillStroke(ctx, this)
  },
})

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const chipsHtml = (chips) =>
  chips
    .filter(Boolean)
    .map((c) => `<span class="chip">${escapeHtml(c)}</span>`)
    .join('')

function faultPopup(feature) {
  const p = feature.properties || {}
  const chips = chipsHtml([p.class && `Class ${p.class}`, p.age, p.slip_rate && `Slip ${p.slip_rate}`])
  return `
    <div class="popup">
      <span class="popup-kicker">Fault line</span>
      <strong class="popup-place">${escapeHtml(p.fault_name || 'Unnamed fault')}</strong>
      ${chips ? `<div class="popup-chips">${chips}</div>` : ''}
      ${p.fault_url ? `<a class="popup-link" href="${escapeHtml(p.fault_url)}" target="_blank" rel="noreferrer">USGS report →</a>` : ''}
    </div>
  `
}

function stationPopup(s) {
  const recorded = s.delay != null
  const chips = chipsHtml([
    recorded && `+${s.delay.toFixed(1)} s after the quake`,
    NETWORK_NAMES[s.network] ?? `Network ${s.network}`,
    s.startTime && `Since ${s.startTime.slice(0, 4)}`,
    Number.isFinite(s.elevation) && `${Math.round(s.elevation)} m elevation`,
  ])
  const net = encodeURIComponent(s.network)
  const sta = encodeURIComponent(s.station)
  return `
    <div class="popup">
      <span class="popup-kicker">${recorded ? 'Recorded this quake' : 'Seismic station'}</span>
      <strong class="popup-place"><span class="station-code">${escapeHtml(s.id)}</span> ${escapeHtml(s.siteName || '')}</strong>
      <div class="popup-chips">${chips}</div>
      <a class="popup-link" href="https://ds.iris.edu/mda/${net}/${sta}" target="_blank" rel="noreferrer">Station details →</a>
    </div>
  `
}

const stationMarker = (s, style) =>
  new TriangleMarker([s.lat, s.lon], style).bindPopup(() => stationPopup(s), { className: 'quake-popup' })

function StationLayer({ stations, faultsRef }) {
  const map = useMap()
  useEffect(() => {
    const group = L.featureGroup(stations.map((s) => stationMarker(s, stationStyle))).addTo(map)
    // Keep stations under the quakes, and fault lines under the stations.
    group.bringToBack()
    faultsRef.current?.bringToBack()
    return () => group.remove()
  }, [map, stations, faultsRef])
  return null
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Rays from the epicenter to every station that picked the quake up.
function DetectionLayer({ detection, earthquakes }) {
  const map = useMap()
  const groupRef = useRef(null)

  useEffect(() => {
    if (detection?.status !== 'ready') return
    const [lon, lat] = detection.quake.geometry.coordinates
    const epicenter = L.latLng(lat, lon)
    const { stations } = detection

    const group = L.featureGroup([
      ...stations.map((s) => L.polyline([epicenter, [s.lat, s.lon]], rayStyle)),
      L.circleMarker(epicenter, {
        radius: magnitudeRadius(detection.quake.properties.mag) + 5,
        color: INK,
        weight: 2,
        fill: false,
        interactive: false,
      }),
      ...stations.map((s) => stationMarker(s, detectedStyle)),
    ]).addTo(map)
    groupRef.current = group

    // Frame the quake and its stations in the space the floating cards leave free.
    const narrow = map.getSize().x < 640
    const bounds = L.latLngBounds([epicenter, ...stations.map((s) => [s.lat, s.lon])])
    map[prefersReducedMotion() ? 'fitBounds' : 'flyToBounds'](bounds, {
      paddingTopLeft: narrow ? [24, 240] : [470, 40],
      paddingBottomRight: narrow ? [24, 60] : [80, 40],
      maxZoom: 10,
      duration: 0.8,
    })

    return () => {
      group.remove()
      groupRef.current = null
    }
  }, [map, detection])

  // Quakes re-added by a filter change land on top; lift the rays back over them.
  useEffect(() => {
    groupRef.current?.bringToFront()
  }, [earthquakes])

  return null
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

function QuakePopup({ quake, isTraced, onTrace }) {
  const map = useMap()
  const [, , depth] = quake.geometry.coordinates
  const { mag, place, time, url } = quake.properties
  const level = magnitudeLevel(mag)

  return (
    <div className="popup">
      <div className="popup-mag">
        <span className="mag-badge" style={{ backgroundColor: level.color, color: level.ink }}>
          M {mag?.toFixed(1)}
        </span>
        <span className="popup-nickname">{level.nickname}</span>
      </div>
      <strong className="popup-place">{place}</strong>
      <div className="popup-chips">
        <span className="chip">{dateFormat.format(new Date(time))}</span>
        <span className="chip">{depth?.toFixed(1)} km deep</span>
      </div>
      {hasPhasePicks(quake) && (
        <button
          type="button"
          className="popup-action"
          onClick={() => {
            map.closePopup()
            onTrace(quake)
          }}
        >
          <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true">
            <path d="M7 1 L13 11 H1 Z" fill="currentColor" />
          </svg>
          {isTraced ? 'Hide recording stations' : 'Show stations that recorded it'}
        </button>
      )}
      <a className="popup-link" href={url} target="_blank" rel="noreferrer">
        View on USGS →
      </a>
    </div>
  )
}

export default function MapView({ basemap, faults, earthquakes, stations, detection, onTrace }) {
  const faultsRef = useRef(null)
  // Draw small quakes first so the big ones sit on top and stay clickable.
  const sorted = [...earthquakes].sort((a, b) => (a.properties.mag ?? 0) - (b.properties.mag ?? 0))
  const tracedId = detection?.quake.id

  return (
    <MapContainer
      center={US_CENTER}
      zoom={4}
      zoomControl={false}
      renderer={canvasRenderer}
      className="map-container"
    >
      {basemap.layers.map((url, i) => (
        <TileLayer
          key={`${basemap.id}-${i}`}
          url={url}
          attribution={i === 0 ? basemap.attribution : undefined}
          maxZoom={basemap.maxZoom}
        />
      ))}
      <ZoomControl position="bottomright" />

      {faults && (
        <GeoJSON
          ref={faultsRef}
          data={faults}
          style={faultStyle}
          onEachFeature={(feature, layer) => {
            layer.bindPopup(faultPopup(feature), { className: 'quake-popup' })
          }}
        />
      )}

      {stations.length > 0 && <StationLayer stations={stations} faultsRef={faultsRef} />}

      {sorted.map((eq) => {
        const [lon, lat] = eq.geometry.coordinates
        return (
          <CircleMarker
            key={eq.id}
            center={[lat, lon]}
            radius={magnitudeRadius(eq.properties.mag)}
            pathOptions={{
              // Dark outline keeps pale fills (light blue, yellow) visible on water and terrain.
              color: INK,
              weight: 1.2,
              opacity: 0.8,
              fillColor: magnitudeColor(eq.properties.mag),
              fillOpacity: 0.9,
            }}
          >
            <Popup className="quake-popup">
              <QuakePopup quake={eq} isTraced={eq.id === tracedId} onTrace={onTrace} />
            </Popup>
          </CircleMarker>
        )
      })}

      <DetectionLayer detection={detection} earthquakes={earthquakes} />
    </MapContainer>
  )
}
