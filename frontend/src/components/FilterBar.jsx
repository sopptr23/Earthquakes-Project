import { TIME_RANGES } from '../lib/usgs'

export default function FilterBar({ selectedDays, onSelect, earthquakeCount }) {
  return (
    <div className="filter-bar">
      <span className="filter-bar-title">Earthquakes in the last:</span>
      {TIME_RANGES.map((range) => (
        <button
          key={range.days}
          className={range.days === selectedDays ? 'active' : ''}
          onClick={() => onSelect(range.days)}
        >
          {range.label}
        </button>
      ))}
      <span className="filter-bar-count">{earthquakeCount} shown</span>
    </div>
  )
}
