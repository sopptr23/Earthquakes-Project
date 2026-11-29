// Seismic stations from the EarthScope (formerly IRIS) FDSN station service,
// plus the per-quake list of stations that actually recorded an event,
// taken from the phase picks USGS publishes with each quake.

import { US_BBOX } from './usgs'

const FDSN_STATION = 'https://service.earthscope.org/fdsnws/station/1/query'

// Seismometer channels: broadband (BH), high-gain (HH) and short-period (EH).
const SEISMOMETER_CHANNELS = 'HH?,BH?,EH?'

// FDSN reserves network codes that start with a digit or X/Y/Z for
// temporary deployments; we only map the permanent networks.
const isPermanentNetwork = (code) => !/^[0-9XYZ]/.test(code)

export const NETWORK_NAMES = {
  AK: 'Alaska Earthquake Center',
  AV: 'Alaska Volcano Observatory',
  AZ: 'ANZA Regional Network',
  BK: 'Berkeley Digital Seismic Network',
  CC: 'Cascade Chain Volcano Monitoring',
  CI: 'Southern California Seismic Network',
  CN: 'Canadian National Seismograph Network',
  HV: 'Hawaiian Volcano Observatory',
  IU: 'Global Seismograph Network',
  N4: 'Central and Eastern US Network',
  NC: 'Northern California Seismic Network',
  NN: 'Nevada Seismological Laboratory',
  OK: 'Oklahoma Seismic Network',
  TX: 'Texas Seismological Network',
  US: 'USGS National Seismic Network',
  UU: 'University of Utah Seismograph Stations',
  UW: 'Pacific Northwest Seismic Network',
}

const stationKey = (network, station) => `${network}.${station}`

// FDSN "text" format: one pipe-separated row per station epoch, header starts with '#'.
// An empty body (HTTP 204) means nothing matched.
function parseStationText(text) {
  const stations = new Map()
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue
    const [network, station, lat, lon, elevation, siteName, startTime] = line.split('|')
    // Several epochs can share a code; the latest one wins.
    stations.set(stationKey(network, station), {
      id: stationKey(network, station),
      network,
      station,
      lat: Number(lat),
      lon: Number(lon),
      elevation: Number(elevation),
      siteName,
      startTime,
    })
  }
  return [...stations.values()]
}

async function request(url, init, what) {
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`Failed to load ${what}: ${res.status}`)
  return res
}

export async function fetchStations() {
  const params = new URLSearchParams({
    level: 'station',
    format: 'text',
    channel: SEISMOMETER_CHANNELS,
    endafter: new Date().toISOString().slice(0, 19),
    minlatitude: String(US_BBOX.minlatitude),
    maxlatitude: String(US_BBOX.maxlatitude),
    minlongitude: String(US_BBOX.minlongitude),
    maxlongitude: String(US_BBOX.maxlongitude),
  })
  const res = await request(`${FDSN_STATION}?${params}`, undefined, 'seismic stations')
  return parseStationText(await res.text()).filter((s) => isPermanentNetwork(s.network))
}

// QuakeML times are UTC but don't always carry the trailing Z.
const parseUtc = (value) => Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`)

function firstPickPerStation(quakemlText) {
  const xml = new DOMParser().parseFromString(quakemlText, 'application/xml')
  const firstPick = new Map()
  for (const pick of xml.getElementsByTagNameNS('*', 'pick')) {
    const waveform = pick.getElementsByTagNameNS('*', 'waveformID')[0]
    const time = pick.getElementsByTagNameNS('*', 'time')[0]?.getElementsByTagNameNS('*', 'value')[0]
    if (!waveform || !time) continue
    const key = stationKey(waveform.getAttribute('networkCode'), waveform.getAttribute('stationCode'))
    const ms = parseUtc(time.textContent.trim())
    if (Number.isNaN(ms)) continue
    if (!firstPick.has(key) || ms < firstPick.get(key)) firstPick.set(key, ms)
  }
  return firstPick
}

// Looks up coordinates for the given station keys, as they were at `time`.
// Uses the FDSN POST form so big quakes with 1000+ picks don't overflow the URL.
async function lookupStations(keys, time) {
  const start = new Date(time).toISOString().slice(0, 19)
  const end = new Date(time + 1000).toISOString().slice(0, 19)
  const body = [
    'level=station',
    'format=text',
    ...keys.map((key) => `${key.replace('.', ' ')} * * ${start} ${end}`),
  ].join('\n')
  const res = await request(
    FDSN_STATION,
    { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body },
    'station locations',
  )
  return parseStationText(await res.text())
}

export const hasPhasePicks = (quake) => quake.properties.types?.includes(',phase-data,') ?? false

// Returns the stations that picked up this quake, earliest first, each with
// `delay`: seconds between the quake and that station's first recorded arrival.
export async function fetchDetectingStations(quake) {
  const detail = await (await request(quake.properties.detail, undefined, 'quake details')).json()
  const quakemlUrl = detail.properties.products?.['phase-data']?.[0]?.contents?.['quakeml.xml']?.url
  if (!quakemlUrl) throw new Error('USGS hasn’t published station picks for this quake.')

  const quakeml = await (await request(quakemlUrl, undefined, 'station picks')).text()
  const firstPick = firstPickPerStation(quakeml)
  if (firstPick.size === 0) throw new Error('No stations recorded picks for this quake.')

  const origin = quake.properties.time
  const located = await lookupStations([...firstPick.keys()], origin)
  const stations = located
    .filter((s) => firstPick.has(s.id))
    .map((s) => ({ ...s, delay: (firstPick.get(s.id) - origin) / 1000 }))
    .sort((a, b) => a.delay - b.delay)

  return { stations, picked: firstPick.size }
}
