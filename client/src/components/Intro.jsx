import { BUG_FACTS } from '../utils/bugFacts.js';

export default function Intro() {
  return (
    <>
      <section className="hero">
        <h1>
          Catch it{' '}
          <br />
          once
        </h1>
        <p>
          FixLog is a bug tracker for small teams. Write down how each bug was fixed, and never
          solve the same one twice.
        </p>
        <a href="#open-bugs">See the open bugs</a>
      </section>

      <section className="facts">
        <div className="hold">
          <h2>
            One bug,{' '}
            <br />
            four facts
          </h2>
          <ul>
            {BUG_FACTS.map((fact) => (
              <li key={fact.part}>
                <b>{fact.name}</b> {fact.text}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
