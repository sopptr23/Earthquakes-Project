"""
Fetches the USGS Quaternary Fault and Fold Database (nationwide "National
Database" layer) and writes a simplified, lightweight GeoJSON file for the
frontend map to load statically.

This is a one-off/occasional data prep step -- the source service returns
~113k features paginated at 2000 records/request with more precision and
fields than a simple overview map needs, so we page through it once here,
trim it down, and commit the result instead of hitting the slow ArcGIS
endpoint at runtime.

Usage:
    pip install -r requirements.txt
    python fetch_faults.py
"""

import json
import os

import requests

SERVICE_URL = (
    "https://earthquake.usgs.gov/arcgis/rest/services/haz/Qfaults/MapServer/21/query"
)
PAGE_SIZE = 2000
OUT_FIELDS = "fault_name,fault_id,class,slip_rate,age,fault_url"
GEOMETRY_PRECISION = 4  # ~11m, plenty for a country-wide overview map
SIMPLIFY_TOLERANCE_DEG = 0.01  # ~1km, trims vertices from long fault traces

OUTPUT_PATH = os.path.join(
    os.path.dirname(__file__), "..", "frontend", "public", "data", "faults.geojson"
)


def fetch_all_features():
    features = []
    offset = 0
    while True:
        params = {
            "where": "1=1",
            "outFields": OUT_FIELDS,
            "geometryPrecision": GEOMETRY_PRECISION,
            "f": "geojson",
            "resultRecordCount": PAGE_SIZE,
            "resultOffset": offset,
        }
        resp = requests.get(SERVICE_URL, params=params, timeout=60)
        resp.raise_for_status()
        page = resp.json().get("features", [])
        if not page:
            break
        features.extend(page)
        print(f"  fetched {len(features)} features so far...")
        if len(page) < PAGE_SIZE:
            break
        offset += PAGE_SIZE
    return features


def perpendicular_distance(point, start, end):
    (px, py), (sx, sy), (ex, ey) = point, start, end
    if (sx, sy) == (ex, ey):
        return ((px - sx) ** 2 + (py - sy) ** 2) ** 0.5
    num = abs((ey - sy) * px - (ex - sx) * py + ex * sy - ey * sx)
    den = ((ey - sy) ** 2 + (ex - sx) ** 2) ** 0.5
    return num / den


def douglas_peucker(points, tolerance):
    if len(points) < 3:
        return points
    start, end = points[0], points[-1]
    max_dist = 0.0
    max_idx = 0
    for i in range(1, len(points) - 1):
        dist = perpendicular_distance(points[i], start, end)
        if dist > max_dist:
            max_dist = dist
            max_idx = i
    if max_dist <= tolerance:
        return [start, end]
    left = douglas_peucker(points[: max_idx + 1], tolerance)
    right = douglas_peucker(points[max_idx:], tolerance)
    return left[:-1] + right


def simplify_geometry(geometry):
    gtype = geometry.get("type")
    if gtype == "LineString":
        geometry["coordinates"] = douglas_peucker(
            geometry["coordinates"], SIMPLIFY_TOLERANCE_DEG
        )
    elif gtype == "MultiLineString":
        geometry["coordinates"] = [
            douglas_peucker(line, SIMPLIFY_TOLERANCE_DEG)
            for line in geometry["coordinates"]
        ]
    return geometry


def merge_by_fault(features):
    """The source data splits each fault into many small section segments
    (112k features for only ~2100 distinct faults). Group segments sharing a
    fault_id into a single MultiLineString feature so the output isn't
    dominated by repeated property blocks."""
    by_id = {}
    order = []
    for feature in features:
        props = feature.get("properties", {})
        fault_id = props.get("fault_id") or props.get("fault_name")
        geometry = feature.get("geometry")
        if not geometry:
            continue
        if fault_id not in by_id:
            by_id[fault_id] = {
                "type": "Feature",
                "properties": {
                    "fault_name": props.get("fault_name"),
                    "fault_id": props.get("fault_id"),
                    "class": props.get("class"),
                    "slip_rate": props.get("slip_rate"),
                    "age": props.get("age"),
                    "fault_url": props.get("fault_url"),
                },
                "geometry": {"type": "MultiLineString", "coordinates": []},
            }
            order.append(fault_id)
        lines = by_id[fault_id]["geometry"]["coordinates"]
        if geometry["type"] == "LineString":
            lines.append(geometry["coordinates"])
        elif geometry["type"] == "MultiLineString":
            lines.extend(geometry["coordinates"])
    return [by_id[fid] for fid in order]


def main():
    print("Fetching Quaternary fault data from USGS...")
    features = fetch_all_features()
    print(f"Fetched {len(features)} raw features. Merging by fault and simplifying geometry...")

    merged = merge_by_fault(features)
    for feature in merged:
        feature["geometry"] = simplify_geometry(feature["geometry"])

    collection = {"type": "FeatureCollection", "features": merged}
    print(f"Merged into {len(merged)} fault features.")

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    with open(OUTPUT_PATH, "w") as f:
        json.dump(collection, f, separators=(",", ":"))

    size_mb = os.path.getsize(OUTPUT_PATH) / (1024 * 1024)
    print(f"Wrote {len(merged)} features to {OUTPUT_PATH} ({size_mb:.1f} MB)")


if __name__ == "__main__":
    main()
