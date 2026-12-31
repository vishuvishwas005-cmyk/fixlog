import Dashboard from './Dashboard.jsx';

function getHeadline(bugs, loading, error) {
  if (loading) return 'Looking for bugs';
  if (error) return 'Bugs did not load';
  if (bugs.length === 0) return 'No open bugs';

  const loose = bugs.filter((bug) => bug.status === 'Open').length;
  if (loose === 0) return 'All bugs are caught';
  return loose === 1 ? '1 bug on the loose' : `${loose} bugs on the loose`;
}

export default function OpenBugs({
  allBugs,
  bugs,
  loading,
  error,
  highlightedId,
  onAdd,
  onHover,
  onPick,
  onRetry,
}) {
  return (
    <section className="open-bugs" id="open-bugs">
      <div className="hold">
        <h2>{getHeadline(bugs, loading, error)}</h2>
      </div>

      {/* A second layer, so the beetles walk over the heading but under the text and buttons. */}
      <div className="hold front">
        {!loading && !error && <Dashboard bugs={allBugs} />}

        <div className="floor-info">
          {error && (
            <div className="notice" role="alert">
              <p>{error}</p>
              <button className="button" type="button" onClick={onRetry}>
                Try again
              </button>
            </div>
          )}

          {!loading && !error && bugs.length === 0 && (
            <div className="notice">
              <p>When something breaks, add it here.</p>
              <button className="button" type="button" onClick={onAdd}>
                Add a bug
              </button>
            </div>
          )}

          {bugs.length > 0 && (
            <>
              <p className="legend">
                <b>Walking:</b> not started yet
                <br />
                <b>Under glass:</b> being fixed
              </p>
              <ul className="pills" onMouseLeave={() => onHover(null)}>
                {bugs.map((bug) => (
                  <li key={bug._id}>
                    <button
                      type="button"
                      className={bug._id === highlightedId ? 'active' : ''}
                      onClick={() => onPick(bug)}
                      onMouseEnter={() => onHover(bug._id)}
                      onFocus={() => onHover(bug._id)}
                      onBlur={() => onHover(null)}
                    >
                      <i className={`dot ${bug.severity.toLowerCase()}`} />
                      {bug.title} ({bug.owner})
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
