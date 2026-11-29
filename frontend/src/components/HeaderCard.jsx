import FilterBar from './FilterBar'
import { TIME_RANGES } from '../lib/usgs'

function StatLine({ status, error, onRetry, count, rangeLabel }) {
  if (status === 'loading') {
    return (
      <div className="stat" aria-live="polite">
        <span className="stat-count stat-count-loading" aria-hidden="true">···</span>
        <span className="stat-label">Listening to the ground…</span>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="stat stat-error" role="alert">
        <span className="stat-label">
          Couldn’t reach the USGS feed. {error}
        </span>
        <button type="button" className="retry-button" onClick={onRetry}>
          Try again
        </button>
      </div>
    )
  }

  return (
    <div className="stat" aria-live="polite">
      <span className="stat-count">{count.toLocaleString()}</span>
      <span className="stat-label">
        {count === 0
          ? 'All quiet. No rumbles'
          : `little rumble${count === 1 ? '' : 's'} across the U.S.`}
        <br />
        in the last {rangeLabel}
      </span>
    </div>
  )
}

function DetectionLine({ detection, onClear }) {
  const { quake, status } = detection
  const subject = `M ${quake.properties.mag?.toFixed(1)} · ${quake.properties.place}`
  const first = detection.stations?.[0]

  let message
  if (status === 'loading') {
    message = <>Finding the stations that recorded this…</>
  } else if (status === 'error') {
    message = detection.error
  } else {
    const { stations, picked } = detection
    message = (
      <>
        <strong>
          {stations.length.toLocaleString()} station{stations.length === 1 ? '' : 's'}
        </strong>{' '}
        recorded it
        {stations.length < picked && ` (of ${picked.toLocaleString()} with picks)`}
        {first && (
          <>
            . First was <span className="station-code">{first.id}</span>,{' '}
            {first.delay.toFixed(1)} s after.
          </>
        )}
      </>
    )
  }

  return (
    <div className={`detection ${status === 'loading' ? 'is-loading' : ''}`} aria-live="polite">
      <svg className="detection-icon" width="16" height="14" viewBox="0 0 14 12" aria-hidden="true">
        <path d="M7 1 L13 11 H1 Z" fill="currentColor" />
      </svg>
      <div className="detection-text">
        <span className="detection-subject">{subject}</span>
        <span>{message}</span>
      </div>
      <button type="button" className="clear-button" onClick={onClear} aria-label="Hide recording stations">
        ×
      </button>
    </div>
  )
}

export default function HeaderCard({
  status,
  error,
  onRetry,
  count,
  selectedDays,
  onSelectDays,
  detection,
  onClearDetection,
}) {
  const rangeLabel = TIME_RANGES.find((r) => r.days === selectedDays)?.label ?? ''

  return (
    <header className="card header-card">
      <div className="brand">
        <div className="brand-logo" aria-hidden="true">
          <svg width="28" height="16" viewBox="0 0 28 16" fill="none">
            <path
              d="M1 8 H6 L8.5 3 L11.5 13 L14.5 1 L17.5 15 L20 6 L22 8 H27"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div>
          <p className="eyebrow">
            <span className={`live-dot ${status === 'ready' ? 'is-live' : ''}`} />
            Live · USGS feed
          </p>
          <h1 className="title">Earthquakes &amp; Fault Lines</h1>
        </div>
      </div>

      <StatLine
        status={status}
        error={error}
        onRetry={onRetry}
        count={count}
        rangeLabel={rangeLabel}
      />

      <FilterBar selectedDays={selectedDays} onSelect={onSelectDays} />

      {detection && <DetectionLine detection={detection} onClear={onClearDetection} />}
    </header>
  )
}
