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
