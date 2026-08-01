# US Earthquakes & Fault Lines

An interactive map that plots recent US earthquakes alongside Quaternary fault lines, built with React, Leaflet, and live USGS data.

![App screenshot](frontend/image-1.png)

## Overview

The map layers two USGS datasets over an OpenStreetMap base layer:

- **Earthquakes** — fetched live from the [USGS FDSN Event API](https://earthquake.usgs.gov/fdsnws/event/1/) in the browser, magnitude 2.5+, covering the contiguous US, Alaska, and Hawaii. A filter bar lets you switch between the last 30 days, 3 months, 6 months, or 1 year without re-fetching — one year of data is pulled once and filtered client-side.
- **Quaternary fault lines** — the ~113k-feature USGS Qfaults dataset doesn't change often, so it's pre-processed once by a Python script instead of queried at runtime: segments are merged by fault into single features, geometry is simplified with Douglas-Peucker, and the result is committed as a static GeoJSON file the frontend loads directly.

Click any earthquake marker for its magnitude, location, depth, and a link to the USGS event page. Click a fault line for its name, class, age, and slip rate.

![Earthquake popup detail](frontend/image.png)

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, react-leaflet / Leaflet |
| Data prep | Python (requests, custom Douglas-Peucker simplification) |
| Data sources | USGS Earthquake Catalog API, USGS Quaternary Fault and Fold Database |

## Project structure

```
scripts/
  fetch_faults.py       # one-off script: fetches + simplifies fault data into GeoJSON
frontend/
  src/
    App.jsx             # top-level state: earthquakes, faults, selected time range
    components/
      MapView.jsx        # Leaflet map: fault GeoJSON layer + earthquake markers
      FilterBar.jsx       # time range selector
      Legend.jsx          # magnitude color key
    lib/
      usgs.js            # USGS API fetching, time filtering, magnitude → color/radius
  public/data/
    faults.geojson       # pre-processed fault line data (generated, not hand-written)
```

## Running it locally

### 1. Generate the fault line data

Only needs to be run once, or occasionally if the source dataset is updated:

```
cd scripts
pip install -r requirements.txt
python fetch_faults.py
```

This writes `frontend/public/data/faults.geojson`.

### 2. Run the app

```
cd frontend
npm install
npm run dev
```

Open the printed local URL in a browser.
