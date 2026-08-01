# Earthquakes Project

Interactive map of US earthquakes and Quaternary fault lines, built on USGS data.

- Fault lines: pre-processed once by a Python script into a static GeoJSON file (they don't change often).
- Earthquakes: fetched live from the USGS API in the browser, magnitude 2.5+, filterable by 30 days / 3 months / 6 months / 1 year.
- Click any fault line or earthquake marker for details.

## 1. Generate the fault line data

Only needs to be re-run occasionally (fault data rarely changes).

```
cd scripts
pip install -r requirements.txt
python fetch_faults.py
```

This writes `frontend/public/data/faults.geojson`.

## 2. Run the app

```
cd frontend
npm install
npm run dev
```

Open the printed local URL in a browser.
