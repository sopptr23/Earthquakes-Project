// Helpers for fetching live earthquake data from the USGS FDSN event API
// and filtering it by time range on the client.

const MIN_MAGNITUDE = 2.5

// Covers the contiguous US, Alaska, and Hawaii.
export const US_BBOX = {
  minlatitude: 24,
  maxlatitude: 72,
  minlongitude: -170,
  maxlongitude: -65,
}

export const TIME_RANGES = [
  { label: '30 days', days: 30 },
  { label: '3 months', days: 90 },
  { label: '6 months', days: 180 },
  { label: '1 year', days: 365 },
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

// Magnitude scale: one source of truth for the map dots and the legend.
// Colors come from the USGS ShakeMap intensity palette (cool blue → hot red),
// the same ramp seismologists use, so bigger quakes read as "hotter".
// `ink` is the readable text color on top of each fill.
export const MAGNITUDE_LEVELS = [
  { min: 7, label: '7+', nickname: 'a major one', color: '#c80000', ink: '#ffffff' },
  { min: 6, label: '6 – 7', nickname: 'a big one', color: '#ff0000', ink: '#1e2235' },
  { min: 5, label: '5 – 6', nickname: 'a jolt', color: '#ff9100', ink: '#1e2235' },
  { min: 4, label: '4 – 5', nickname: 'a shake', color: '#ffff00', ink: '#1e2235' },
  { min: 3, label: '3 – 4', nickname: 'a jiggle', color: '#7aff93', ink: '#1e2235' },
  { min: 2.5, label: '2.5 – 3', nickname: 'a wiggle', color: '#a0e6ff', ink: '#1e2235' },
]

export function magnitudeLevel(mag) {
  return MAGNITUDE_LEVELS.find((level) => mag >= level.min) ?? MAGNITUDE_LEVELS.at(-1)
}

export function magnitudeColor(mag) {
  return magnitudeLevel(mag).color
}

export function magnitudeRadius(mag) {
  return Math.max(3, (mag - 1.5) * 2.6)
}
