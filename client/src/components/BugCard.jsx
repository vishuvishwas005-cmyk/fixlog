export default function BugCard({ bug, picture, isNew, onPick }) {
  return (
    <button type="button" className={isNew ? 'card landing' : 'card'} onClick={onPick}>
      {picture && (
        <span className="specimen">
          <img src={picture} alt="" />
        </span>
      )}
      <strong>{bug.title}</strong>
      <span>
        <b>Cause:</b> {bug.cause || 'Not written'}
      </span>
      <span>
        <b>Fix:</b> {bug.fix || 'Not written'}
      </span>
      <span>
        {bug.project}, {bug.severity}, fixed by {bug.owner}
      </span>
    </button>
  );
}
