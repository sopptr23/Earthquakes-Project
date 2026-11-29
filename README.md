# Earthquakes & Fault Lines

Earthquakes & Fault Lines is an interactive map of recent US earthquakes, Quaternary fault lines, and the seismic stations that record them. It runs on live USGS and EarthScope data, built with React and Leaflet.

![App screenshot](frontend/image-1.png)

## Overview

Most earthquake maps show where quakes happened. This one also shows the faults behind them and the stations that detected them. Pick any quake to see every station that recorded it and which one picked it up first.

## Features

- **Live earthquakes:** M2.5+ quakes across the contiguous US, Alaska, and Hawaii from the USGS FDSN Event API, colored with the USGS ShakeMap palette.
- **Time filter:** Switch between 30 days, 3 months, 6 months, or 1 year instantly.
- **Fault lines:** USGS Quaternary faults with name, class, age, and slip rate.
- **Seismic stations:** About 3,800 active stations from EarthScope, toggled on from the legend.
- **Recording stations:** Lines from the epicenter to every station that detected a quake, with the first station to detect it.
- **Base maps:** Terrain, Streets, or Light.

![Earthquake popup detail](frontend/image.png)

![Stations that recorded a quake](frontend/recording-stations.png)

## Tech Stack

- **Frontend:** React 19, Vite
- **Mapping:** Leaflet, `react-leaflet`
- **Data prep:** Python, `requests`, custom Douglas-Peucker simplification
- **Data sources:** USGS Earthquake Catalog API, USGS Quaternary Fault and Fold Database, EarthScope FDSN Station service
- **Base maps:** Esri World Topo, OpenStreetMap, Esri Light Gray Canvas

## Project Structure

```
Earthquakes-Project/
├── scripts/
│   ├── fetch_faults.py          # Fetches and simplifies USGS fault data into GeoJSON
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── App.jsx              # App state: data, filters, layers, selected quake
    │   ├── components/
    │   │   ├── MapView.jsx      # Map layers: faults, stations, quakes, recording stations
    │   │   ├── HeaderCard.jsx   # Title, quake count, time filter
    │   │   ├── FilterBar.jsx    # Time range selector
    │   │   └── Legend.jsx       # Magnitude key and layer controls
    │   └── lib/
    │       ├── usgs.js          # Quake fetching, filtering, magnitude colors
    │       ├── stations.js      # Station list and recording stations
    │       └── basemaps.js      # Base map tile sources
    └── public/data/
        └── faults.geojson       # Generated fault data
```

## How It Works

1. The app fetches one year of M2.5+ quakes from USGS once, then filters by time range in the browser.
2. Fault lines load from a static GeoJSON file. `fetch_faults.py` builds it by merging about 113k USGS fault segments by fault and simplifying the geometry.
3. Turning on stations fetches all active seismometers in the region from EarthScope.
4. Clicking **Show stations that recorded it** loads that quake's phase picks from USGS, looks up each station's location on EarthScope, and draws a line to each one.

## Technical Details

### Fault data pipeline (`scripts/fetch_faults.py`)

The USGS fault service returns 113k line segments, 2,000 per request, at high precision. Querying it at runtime would be slow, so a Python script processes it once and commits the result.

- **Pagination:** Requests pages with `resultOffset` until a short page signals the end.
- **Precision:** Coordinates are rounded to 4 decimals (about 11 m) at the source, enough for a national map.
- **Merging:** Segments are grouped by `fault_id` into one `MultiLineString` per fault, turning 113k features into 2,134. Each fault's properties are stored once instead of repeated on every segment.
- **Douglas-Peucker simplification:** A custom recursive implementation drops points that barely change a line's shape. It draws a straight line between a segment's endpoints and finds the point farthest from it. If that point is within 0.01° (about 1 km), every point in between is removed. Otherwise the point is kept and both halves are simplified the same way. At country zoom the change is less than a pixel, and the output file drops to 5.4 MB.

### Client-side data handling

- **Fetch once, filter locally:** One year of quakes is fetched on load. The 30 day, 3 month, and 6 month views filter that array in memory (`useMemo`), so switching ranges needs no network request.
- **Lazy loading:** The 3,800-station list is only fetched the first time the layer is turned on.
- **Station filtering:** Stations are limited to seismometer channels (`HH?`, `BH?`, `EH?`). Temporary deployments are excluded using the FDSN convention that their network codes start with a digit or X, Y, or Z.

### Recording stations pipeline (`frontend/src/lib/stations.js`)

USGS doesn't publish a list of stations per quake, so the app rebuilds one from raw seismology data:

1. Read the quake's detail record to find its phase-data product (QuakeML XML).
2. Parse the XML with `DOMParser` and keep each station's earliest arrival pick.
3. Look up station coordinates from the EarthScope FDSN Station service at the time of the quake. Large quakes can have 1,000+ stations, which would overflow a GET URL, so this uses the FDSN batch `POST` format.
4. Compute each station's delay (pick time minus origin time) and sort to find the first detector.

If the user picks a different quake while a request is in flight, the stale response is ignored.

### Rendering

- **Single canvas renderer:** Thousands of quakes, stations, and fault lines draw on one Leaflet canvas instead of as SVG elements, which keeps the 1-year view responsive. One shared canvas also avoids a Leaflet issue where stacked canvases block clicks to layers below.
- **Custom triangle marker:** Leaflet has no triangle shape, so `TriangleMarker` extends `CircleMarker` and draws a triangle on the canvas, the standard symbol for seismic stations.
- **Draw order:** Small quakes draw first so large ones stay on top and clickable. Fault lines are kept under stations, and stations under quakes.
- **Click tolerance:** The canvas widens the click area around small markers, making M2.5 dots easier to hit.

### Design and accessibility

- **Magnitude colors** use the USGS ShakeMap intensity palette, the scale seismologists already know.
- **UI decisions** follow the [Laws of UX](https://lawsofux.com/), such as larger click targets (Fitts's Law), familiar map conventions (Jakob's Law), and making big quakes stand out (Von Restorff Effect).
- **Accessibility:** The stations toggle uses `role="switch"`, segmented controls use `aria-pressed`, status updates use `aria-live`, controls have visible focus outlines, and animations respect `prefers-reduced-motion`.

## Getting Started

### Prerequisites

- Node.js 20.19+ or 22.12+
- Python 3 (only to regenerate fault data)

### Installation

```bash
git clone https://github.com/sopptr23/Earthquakes-Project.git
cd Earthquakes-Project/frontend
npm install
```

No API keys are needed. All data sources are public.

### Running the App

```bash
npm run dev
```

Open the printed local URL.

### Regenerating Fault Data

`faults.geojson` is already committed. To rebuild it from the latest USGS data:

```bash
cd scripts
pip install -r requirements.txt
python fetch_faults.py
```

## Project Status

A portfolio project. All quake and station data is live, so the map always shows the latest activity.

## Future Improvements

- Highlight the strongest quake in the selected time range
- Animate seismic waves reaching each recording station in order
- Filter quakes by magnitude and depth
- Dark mode

## Contributors

Built by Sophie Truong.

## License

This is a private/portfolio project and is not licensed for public or commercial use.
