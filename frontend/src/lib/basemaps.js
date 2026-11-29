// Key-free basemaps. Terrain is the default: green lowlands and shaded
// mountains show where the fault-bounded ranges are.
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services'
const DATA_CREDIT = 'Quakes: USGS · Stations: EarthScope'

export const BASEMAPS = [
  {
    id: 'terrain',
    label: 'Terrain',
    layers: [`${ESRI}/World_Topo_Map/MapServer/tile/{z}/{y}/{x}`],
    attribution: `Tiles &copy; Esri, HERE, Garmin, FAO, NOAA, USGS, &copy; OpenStreetMap contributors · ${DATA_CREDIT}`,
    maxZoom: 18,
  },
  {
    id: 'streets',
    label: 'Streets',
    layers: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
    attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · ${DATA_CREDIT}`,
    maxZoom: 19,
  },
  {
    id: 'light',
    label: 'Light',
    layers: [
      `${ESRI}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
      `${ESRI}/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
    ],
    attribution: `Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors · ${DATA_CREDIT}`,
    maxZoom: 16,
  },
]
