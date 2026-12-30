import { useEffect, useState } from 'react';

export default function Header({ onAdd }) {
  const [solid, setSolid] = useState(false);

  // The header gets a background when it is over the white cards.
  useEffect(() => {
    function handleScroll() {
      const collection = document.getElementById('collection');
      setSolid(window.scrollY > collection.offsetTop - 70);
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={solid ? 'header solid' : 'header'}>
      <strong className="logo">FixLog</strong>
      <a href="#open-bugs">Open bugs</a>
      <a href="#collection">Fixed bugs</a>
      <button className="button" type="button" onClick={onAdd}>
        Add a bug
      </button>
    </header>
  );
}
