import { useEffect, useState } from 'react';
import { getBugs } from '../api/bugs.js';
import BugCard from './BugCard.jsx';
import BugFilters from './BugFilters.jsx';

const TYPING_PAUSE = 300; // milliseconds
const NO_FILTERS = { search: '', status: 'Resolved', severity: '' };

const HEADINGS = {
  Resolved: 'Fixed and pinned',
  Open: 'Not started yet',
  'In Progress': 'Being fixed now',
  '': 'Every bug so far',
};

export default function FixedBugs({ bugs, loaded, pictures, pinnedId, onPick }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [results, setResults] = useState(null); // null means "still searching"
  const [error, setError] = useState('');

  const isFiltering =
    filters.search.trim() !== '' || filters.severity !== '' || filters.status !== 'Resolved';

  // The server does the searching. "bugs" is in the list below,
  // so the results are refreshed after a bug is saved or deleted.
  useEffect(() => {
    if (!isFiltering) return;

    let outdated = false;
    const timer = setTimeout(async () => {
      setError('');
      try {
        const found = await getBugs({ ...filters, search: filters.search.trim() });
        if (!outdated) setResults(found);
      } catch (err) {
        if (!outdated) setError(err.message);
      }
    }, TYPING_PAUSE);

    return () => {
      outdated = true;
      clearTimeout(timer);
    };
  }, [filters, isFiltering, bugs]);

  // A newly fixed bug must be visible, so clear the filters when it lands.
  useEffect(() => {
    if (pinnedId) clearFilters();
  }, [pinnedId]);

  function clearFilters() {
    setFilters(NO_FILTERS);
    setResults(null);
    setError('');
  }

  const shownBugs = isFiltering ? (results ?? []) : bugs;
  const isReady = isFiltering ? results !== null : loaded;

  return (
    <main className="collection" id="collection">
      <div className="collection-top">
        <h2>{HEADINGS[filters.status]}</h2>
        <BugFilters filters={filters} onChange={setFilters} />
      </div>

      <div aria-live="polite">
        {isFiltering && error && <p className="empty">{error}</p>}
        {isFiltering && !error && !isReady && <p className="empty">Searching...</p>}
        {!error && isReady && shownBugs.length === 0 && (
          <p className="empty">
            {isFiltering
              ? 'No bug matches. Try a shorter word or fewer filters.'
              : 'No fixed bugs yet. When a bug is resolved, its answer is kept here.'}
          </p>
        )}
        {isFiltering && !error && isReady && (
          <p className="result-count">
            {shownBugs.length} found
            <button className="button outline" type="button" onClick={clearFilters}>
              Clear filters
            </button>
          </p>
        )}
      </div>

      {!(isFiltering && error) && shownBugs.length > 0 && (
        <div className="cards">
          {shownBugs.map((bug) => (
            <BugCard
              key={bug._id}
              bug={bug}
              picture={pictures[bug.severity]}
              isNew={bug._id === pinnedId}
              onPick={() => onPick(bug)}
            />
          ))}
        </div>
      )}
    </main>
  );
}
