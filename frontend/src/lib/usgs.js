// Helpers for fetching live earthquake data from the USGS FDSN event API
// and filtering it by time range on the client.

const MIN_MAGNITUDE = 2.5

// Covers the contiguous US, Alaska, and Hawaii.
const US_BBOX = {
  minlatitude: 24,
  maxlatitude: 72,
  minlongitude: -170,
  maxlongitude: -65,
}

export const TIME_RANGES = [
  { label: '30 Days', days: 30 },
  { label: '3 Months', days: 90 },
  { label: '6 Months', days: 180 },
  { label: '1 Year', days: 365 },
]

// Broadest range we ever need is 1 year, so we fetch that once and filter
// client-side when the user switches ranges instead of refetching.
const FETCH_DAYS = 365

export async function fetchRecentEarthquakes() {
  const startTime = new Date(Date.now() - FETCH_DAYS * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)

  const params = new URLSearchParams({
    format: 'geojson',
    starttime: startTime,
    minmagnitude: String(MIN_MAGNITUDE),
    minlatitude: String(US_BBOX.minlatitude),
    maxlatitude: String(US_BBOX.maxlatitude),
    minlongitude: String(US_BBOX.minlongitude),
    maxlongitude: String(US_BBOX.maxlongitude),
  })

  const res = await fetch(
    `https://earthquake.usgs.gov/fdsnws/event/1/query?${params}`
  )
  if (!res.ok) {
    throw new Error(`USGS request failed: ${res.status}`)
  }
  const data = await res.json()
  return data.features
}

export function filterByDays(earthquakes, days) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  return earthquakes.filter((eq) => eq.properties.time >= cutoff)
}

export function magnitudeColor(mag) {
  if (mag >= 6) return '#7f1d1d'
  if (mag >= 5) return '#dc2626'
  if (mag >= 4) return '#f97316'
  if (mag >= 3) return '#f59e0b'
  return '#facc15'
}

export function magnitudeRadius(mag) {
  return Math.max(4, mag * 3)
}
