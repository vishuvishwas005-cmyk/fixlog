import { SEVERITIES, STATUSES } from '../utils/bugRules.js';

export default function BugFilters({ filters, onChange }) {
  function handleChange(event) {
    onChange({ ...filters, [event.target.name]: event.target.value });
  }

  return (
    <div className="filters">
      <input
        type="search"
        name="search"
        value={filters.search}
        onChange={handleChange}
        placeholder="Search title, cause or fix"
        aria-label="Search title, cause or fix"
      />
      <select
        name="status"
        value={filters.status}
        onChange={handleChange}
        aria-label="Filter by status"
      >
        <option value="">All statuses</option>
        {STATUSES.map((status) => (
          <option key={status}>{status}</option>
        ))}
      </select>
      <select
        name="severity"
        value={filters.severity}
        onChange={handleChange}
        aria-label="Filter by severity"
      >
        <option value="">All severities</option>
        {SEVERITIES.map((severity) => (
          <option key={severity}>{severity}</option>
        ))}
      </select>
    </div>
  );
}
