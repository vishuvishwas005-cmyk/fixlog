import BugCard from './BugCard.jsx';

export default function FixedBugs({ bugs, loaded, pictures, pinnedId, onPick }) {
  return (
    <main className="collection" id="collection">
      <div className="collection-top">
        <h2>
          Fixed and{' '}
          <br />
          pinned
        </h2>
      </div>

      {loaded && bugs.length === 0 && (
        <p className="empty">No fixed bugs yet. When a bug is resolved, its answer is kept here.</p>
      )}

      {bugs.length > 0 && (
        <div className="cards">
          {bugs.map((bug) => (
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
