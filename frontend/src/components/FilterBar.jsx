import { TIME_RANGES } from '../lib/usgs'

export default function FilterBar({ selectedDays, onSelect }) {
  return (
    <div className="segmented" role="group" aria-label="Time range">
      {TIME_RANGES.map((range) => (
        <button
          key={range.days}
          type="button"
          className="segmented-option"
          aria-pressed={range.days === selectedDays}
          onClick={() => onSelect(range.days)}
        >
          {range.label}
        </button>
      ))}
    </div>
  )
}
