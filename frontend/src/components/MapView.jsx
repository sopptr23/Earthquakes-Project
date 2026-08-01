import { MapContainer, TileLayer, GeoJSON, CircleMarker, Popup } from 'react-leaflet'
import { magnitudeColor, magnitudeRadius } from '../lib/usgs'

const US_CENTER = [39.5, -98.35]

const faultStyle = {
  color: '#8b5cf6',
  weight: 1.5,
  opacity: 0.7,
}

function faultPopup(feature) {
  const p = feature.properties || {}
  return `
    <strong>${p.fault_name || 'Unnamed fault'}</strong><br/>
    ${p.class ? `Class: ${p.class}<br/>` : ''}
    ${p.age ? `Age: ${p.age}<br/>` : ''}
    ${p.slip_rate ? `Slip rate: ${p.slip_rate}<br/>` : ''}
    ${p.fault_url ? `<a href="${p.fault_url}" target="_blank" rel="noreferrer">USGS report</a>` : ''}
  `
}

export default function MapView({ faults, earthquakes }) {
  return (
    <MapContainer center={US_CENTER} zoom={4} className="map-container">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {faults && (
        <GeoJSON
          data={faults}
          style={faultStyle}
          onEachFeature={(feature, layer) => {
            layer.bindPopup(faultPopup(feature))
          }}
        />
      )}

      {earthquakes.map((eq) => {
        const [lon, lat, depth] = eq.geometry.coordinates
        const { mag, place, time } = eq.properties
        return (
          <CircleMarker
            key={eq.id}
            center={[lat, lon]}
            radius={magnitudeRadius(mag)}
            pathOptions={{
              color: magnitudeColor(mag),
              fillColor: magnitudeColor(mag),
              fillOpacity: 0.7,
              weight: 1,
            }}
          >
            <Popup>
              <strong>M{mag?.toFixed(1)}</strong> — {place}
              <br />
              {new Date(time).toLocaleString()}
              <br />
              Depth: {depth?.toFixed(1)} km
              <br />
              <a
                href={eq.properties.url}
                target="_blank"
                rel="noreferrer"
              >
                USGS event page
              </a>
            </Popup>
          </CircleMarker>
        )
      })}
    </MapContainer>
  )
}
