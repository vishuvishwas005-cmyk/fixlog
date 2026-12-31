import { useEffect, useState } from 'react';
import { getStats } from '../api/bugs.js';

// 10.4 becomes "10.4 hours" and 72 becomes "3 days".
function formatFixTime(hours) {
  if (hours === null) return 'No data yet';
  if (hours < 1) return 'Under 1 hour';
  if (hours < 48) return `${hours} hours`;
  return `${Math.round((hours / 24) * 10) / 10} days`;
}

export default function Dashboard({ bugs }) {
  const [stats, setStats] = useState(null);
  const [failed, setFailed] = useState(false);

  // "bugs" is in the list below, so the numbers are asked again after every change.
  useEffect(() => {
    let outdated = false;

    getStats()
      .then((newStats) => {
        if (outdated) return;
        setStats(newStats);
        setFailed(false);
      })
      .catch(() => {
        if (!outdated) setFailed(true);
      });

    return () => {
      outdated = true;
    };
  }, [bugs]);

  if (failed) return <p className="stats-message">The numbers did not load.</p>;
  if (!stats) return <p className="stats-message">Loading the numbers...</p>;

  return (
    <dl className="stats">
      <div>
        <dt>Not fixed yet</dt>
        <dd>{stats.openBugs}</dd>
      </div>
      <div>
        <dt>Critical, not fixed</dt>
        <dd>{stats.criticalOpenBugs}</dd>
      </div>
      <div>
        <dt>Average time to fix</dt>
        <dd>{formatFixTime(stats.averageFixHours)}</dd>
      </div>
    </dl>
  );
}
