import { useEffect, useState } from 'react';
import { createBug, deleteBug, getBugs, updateBug } from './api/bugs.js';
import BeetleStage from './components/BeetleStage.jsx';
import BugForm from './components/BugForm.jsx';
import FixedBugs from './components/FixedBugs.jsx';
import Header from './components/Header.jsx';
import Intro from './components/Intro.jsx';
import OpenBugs from './components/OpenBugs.jsx';
import { EMPTY_BUG } from './utils/bugRules.js';

const FLY_TIME = 1500;

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView();
}

function isAboveCollection() {
  const collection = document.getElementById('collection');
  return window.scrollY < collection.offsetTop - window.innerHeight / 2;
}

export default function App() {
  const [bugs, setBugs] = useState(null); // null means "still loading"
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(null); // the bug shown in the form
  const [flyingId, setFlyingId] = useState(null); // just fixed, flying away
  const [pinnedId, setPinnedId] = useState(null); // just landed in the collection
  const [highlightedId, setHighlightedId] = useState(null);
  const [pictures, setPictures] = useState({}); // one beetle picture per severity

  async function loadBugs() {
    setLoadError('');
    try {
      setBugs(await getBugs());
    } catch (error) {
      setLoadError(error.message);
    }
  }

  useEffect(() => {
    loadBugs();
  }, []);

  async function handleSave(form) {
    const isNew = !editing._id;
    const saved = isNew ? await createBug(form) : await updateBug(editing._id, form);
    const justFixed = saved.status === 'Resolved' && editing.status !== 'Resolved';
    const wasAbove = isAboveCollection();

    setBugs((current) =>
      isNew ? [saved, ...current] : current.map((bug) => (bug._id === saved._id ? saved : bug))
    );
    setEditing(null);

    if (justFixed) {
      const canFly = !isNew && wasAbove;
      if (canFly) {
        setFlyingId(saved._id);
        scrollToSection('open-bugs');
      }
      setTimeout(() => {
        setFlyingId(null);
        setPinnedId(saved._id);
        scrollToSection('collection');
      }, canFly ? FLY_TIME : 0);
    } else if (saved.status !== 'Resolved') {
      scrollToSection('open-bugs');
    }
  }

  async function handleDelete() {
    await deleteBug(editing._id);
    setBugs((current) => current.filter((bug) => bug._id !== editing._id));
    setEditing(null);
  }

  const allBugs = bugs ?? [];
  const isReady = bugs !== null || loadError !== '';
  const openBugs = allBugs.filter((bug) => bug.status !== 'Resolved');
  const fixedBugs = allBugs
    .filter((bug) => bug.status === 'Resolved' && bug._id !== flyingId)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  return (
    <>
      <Header onAdd={() => setEditing(EMPTY_BUG)} />

      {isReady && (
        <BeetleStage
          bugs={allBugs}
          flyingId={flyingId}
          highlightedId={highlightedId}
          paused={editing !== null}
          onHover={setHighlightedId}
          onPick={(id) => setEditing(allBugs.find((bug) => bug._id === id) ?? null)}
          onPictures={setPictures}
        />
      )}

      <Intro />
      <OpenBugs
        allBugs={bugs}
        bugs={openBugs}
        loading={!isReady}
        error={loadError}
        highlightedId={highlightedId}
        onAdd={() => setEditing(EMPTY_BUG)}
        onHover={setHighlightedId}
        onPick={setEditing}
        onRetry={loadBugs}
      />
      <FixedBugs
        bugs={fixedBugs}
        loaded={bugs !== null}
        pictures={pictures}
        pinnedId={pinnedId}
        onPick={setEditing}
      />

      {editing && (
        <BugForm
          bug={editing}
          pictures={pictures}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
