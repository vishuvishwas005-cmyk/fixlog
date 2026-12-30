import { useEffect, useState } from 'react';
import { getSimilarBugs } from '../api/bugs.js';

const TYPING_PAUSE = 400; // milliseconds

// Shows old fixes for bugs with a similar title.
export default function SimilarFixes({ title, currentId }) {
  const [bugs, setBugs] = useState([]);

  useEffect(() => {
    if (title.trim().length < 3) {
      setBugs([]);
      return;
    }

    // Wait until the user stops typing, so we do not ask the server for every letter.
    let outdated = false;
    const timer = setTimeout(async () => {
      try {
        const found = await getSimilarBugs(title);
        if (!outdated) setBugs(found.filter((bug) => bug._id !== currentId));
      } catch {
        // This is only a hint. If it fails, the form still works.
        if (!outdated) setBugs([]);
      }
    }, TYPING_PAUSE);

    return () => {
      outdated = true;
      clearTimeout(timer);
    };
  }, [title, currentId]);

  return (
    <div aria-live="polite">
      {bugs.length > 0 && (
        <div className="similar">
          <p>
            <b>Fixed before?</b> These old fixes look similar.
          </p>
          <ul>
            {bugs.map((bug) => (
              <li key={bug._id}>
                <b>{bug.title}</b>
                <span>Cause: {bug.cause || 'Not written'}</span>
                <span>Fix: {bug.fix || 'Not written'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
