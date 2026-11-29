import { MAGNITUDE_LEVELS, magnitudeRadius } from '../lib/usgs'
import { BASEMAPS } from '../lib/basemaps'

// Smallest first, so the dots visibly grow down the list.
const LEVELS = [...MAGNITUDE_LEVELS].reverse()

function stationsHint({ status, list }) {
  if (status === 'loading') return 'loading…'
  if (status === 'error') return 'couldn’t load, tap to retry'
  if (status === 'ready') return `${list.length.toLocaleString()} active`
  return null
}

export default function Legend({ basemapId, onSelectBasemap, showStations, stations, onToggleStations }) {
  const hint = showStations || stations.status === 'error' ? stationsHint(stations) : null

  return (
    <aside className="card legend" aria-label="Map legend and layers">
      <h2 className="legend-title">Magnitude</h2>
      <p className="legend-caption">Colored on the USGS ShakeMap scale</p>
      <ul className="legend-list">
        {LEVELS.map((level) => {
          // Same diameter as the map marker at this magnitude.
          const size = Math.round(magnitudeRadius(level.min) * 2)
          return (
            <li className="legend-row" key={level.min}>
              <span className="legend-slot">
                <span
                  className="legend-dot"
                  style={{ width: size, height: size, backgroundColor: level.color }}
                />
              </span>
              <span>
                {level.label} <span className="legend-nickname">· {level.nickname}</span>
              </span>
            </li>
          )
        })}
      </ul>

      <div className="legend-section">
        <div className="legend-row">
          <span className="legend-slot">
            <svg width="20" height="10" viewBox="0 0 20 10" fill="none" aria-hidden="true">
              <path
                d="M1 7 C 5 1, 9 9, 13 4 S 18 3, 19 3"
                stroke="var(--fault-line)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span>Fault line</span>
        </div>

        <button
          type="button"
          className="legend-row legend-toggle"
          role="switch"
          aria-checked={showStations}
          onClick={onToggleStations}
        >
          <span className="legend-slot">
            <svg width="12" height="11" viewBox="0 0 14 12" aria-hidden="true">
              <path d="M7 1 L13 11 H1 Z" fill="#fff" stroke="var(--text-ink)" strokeWidth="1.4" />
            </svg>
          </span>
          <span className="legend-toggle-label">
            Seismic stations
            {hint && <span className="legend-hint">{hint}</span>}
          </span>
          <span className="switch" aria-hidden="true" />
        </button>
      </div>

      <div className="legend-section">
        <div className="segmented segmented-small" role="group" aria-label="Base map">
          {BASEMAPS.map((b) => (
            <button
              key={b.id}
              type="button"
              className="segmented-option"
              aria-pressed={b.id === basemapId}
              onClick={() => onSelectBasemap(b.id)}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  )
}
