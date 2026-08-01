import { magnitudeColor } from '../lib/usgs'

const BUCKETS = [2.5, 3, 4, 5, 6]

export default function Legend() {
  return (
    <div className="legend">
      <div className="legend-title">Magnitude</div>
      {BUCKETS.map((mag, i) => (
        <div className="legend-row" key={mag}>
          <span
            className="legend-swatch"
            style={{ backgroundColor: magnitudeColor(mag) }}
          />
          <span>
            {mag}
            {i === BUCKETS.length - 1 ? '+' : `–${BUCKETS[i + 1]}`}
          </span>
        </div>
      ))}
      <div className="legend-row legend-fault">
        <span className="legend-swatch legend-line" />
        <span>Fault line</span>
      </div>
    </div>
  )
}
