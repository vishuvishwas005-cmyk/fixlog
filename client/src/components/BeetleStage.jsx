import { useEffect, useRef, useState } from 'react';
import { BUG_FACTS } from '../utils/bugFacts.js';

// Connects React to the 3D scene. React owns the data;
// the scene in three/stage.js only draws it.
export default function BeetleStage({
  bugs,
  flyingId,
  highlightedId,
  paused,
  onHover,
  onPick,
  onPictures,
}) {
  const canvasRef = useRef(null);
  const labelsRef = useRef(null);
  const tipRef = useRef(null);
  const [stage, setStage] = useState(null);

  // The scene is created once, so it calls the newest functions through this ref.
  const handlers = useRef({});
  useEffect(() => {
    handlers.current = { onHover, onPick };
  });

  useEffect(() => {
    let created = null;
    let cancelled = false;

    // Three.js is big, so it loads after the page text is already visible.
    import('../three/stage.js')
      .then(({ createStage }) => {
        if (cancelled) return;
        created = createStage({
          canvas: canvasRef.current,
          labels: [...labelsRef.current.children],
          tip: tipRef.current,
          onHover: (id) => handlers.current.onHover(id),
          onPick: (id) => handlers.current.onPick(id),
        });
        onPictures(created.pictures);
        setStage(created);
      })
      .catch((error) => {
        // Without 3D the lists and forms still work.
        console.warn('3D view is not available:', error);
      });

    return () => {
      cancelled = true;
      created?.dispose();
      setStage(null);
    };
  }, [onPictures]);

  useEffect(() => {
    stage?.setBugs(bugs, flyingId);
  }, [stage, bugs, flyingId]);

  useEffect(() => {
    stage?.setHighlight(highlightedId);
  }, [stage, highlightedId]);

  useEffect(() => {
    stage?.setPaused(paused);
  }, [stage, paused]);

  return (
    <div aria-hidden="true">
      <canvas ref={canvasRef} className="stage" />
      <div ref={labelsRef}>
        {BUG_FACTS.map((fact) => (
          <div key={fact.part} className="part-label" data-part={fact.part}>
            <b>{fact.name}</b>
            {fact.text}
          </div>
        ))}
      </div>
      <div ref={tipRef} className="tip" />
    </div>
  );
}
