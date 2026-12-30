export default function BugCard({ bug, picture, isNew, onPick }) {
  return (
    <button type="button" className={isNew ? 'card landing' : 'card'} onClick={onPick}>
      {picture && (
        <span className={bug.status === 'Resolved' ? 'specimen pinned' : 'specimen'}>
          <img src={picture} alt="" />
        </span>
      )}
      <strong>{bug.title}</strong>
      <span>
        <b>Cause:</b> {bug.cause || 'Not written yet'}
      </span>
      <span>
        <b>Fix:</b> {bug.fix || 'Not written yet'}
      </span>
      <span>
        {bug.project}, {bug.severity},{' '}
        {bug.status === 'Resolved' ? `fixed by ${bug.owner}` : `${bug.status} (${bug.owner})`}
      </span>
    </button>
  );
}
