import { revealPlace } from './places.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { EquationPreviewProvider } from '../components/Equation.jsx';
import { ReadingProvider } from '../components/ReadingCard.jsx';
import { SECTIONS } from '../notes/index.js';
import fontSource from '../fonts/cm-super-source.zip?url&inline';

/*
 * The notes, laid out as documentation: on the left the sections, in the middle the section being read
 * (src/notes/<id>.mdx), on the right what is in it: its headings (## and ###) and, under each, its statements.
 * The list on the right is read from the page itself, so a section needs to do nothing for it.
 *
 * #/s/<id> is a section and #/s/<id>/<place> a place in it (a heading or a statement); a click on the right goes
 * there and puts the place in the address, so that it can be copied.
 */

const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');

function Sidebar({ current }) {
  const onPersonalSite = window.location.pathname.startsWith('/papers/');
  return (
    <nav className="docs-side" aria-label="Paper contents">
      {onPersonalSite && <a className="docs-home" href="/" aria-label="Home">← Home</a>}
      <span className="nav-label">Contents</span>
      <ol>
        {SECTIONS.map(section => (
          <li key={section.id}>
            <a href={`#/s/${section.id}`} aria-current={section.id === current ? 'page' : undefined}>
              <span>{section.number}</span>{section.nav ?? section.title}
            </a>
          </li>
        ))}
      </ol>
      <select aria-label="Choose a chapter" value={current} onChange={e => { window.location.hash = '/s/' + e.target.value; }}>
        {SECTIONS.map(section => (
          <option key={section.id} value={section.id}>
            {section.number && section.number + '. '}{section.nav ?? section.title}
          </option>
        ))}
      </select>
    </nav>
  );
}

/** What is in the section, on the right: read from its headings and statements once it is drawn. */
function useContents(body, id) {
  const [items, setItems] = useState([]);
  useLayoutEffect(() => {
    const used = new Set();
    const found = [...body.current.querySelectorAll('h2, h3, .note-def[id]')].map((el) => {
      if (el.matches('.note-def')) {
        return { id: el.id, text: el.querySelector('.note-def-title').textContent, kind: el.closest('details') ? 'st nested' : 'st' };
      }
      let name = slug(el.textContent) || 'part';
      while (used.has(name)) name += '-';
      used.add(name);
      el.id = name;
      return { id: name, text: el.textContent, kind: el.tagName.toLowerCase() };
    });
    setItems(found);
  }, [body, id]);
  return items;
}

const TOP = 110; // a place counts as reached when it is this close to the top of the window

const previousPlaces = {
  'no-escape-to-infinity': { '6-3-proof-of-proposition-6-1': 'proof-prop-non-escape' },
  'nested-sweepouts': {
    '5-2-local-monotonization': 'proof-prop-nested-sweepout',
    'sec-local-monotonization': 'proof-prop-nested-sweepout',
  },
};

export function Docs({ section, n, place }) {
  place = previousPlaces[section.id]?.[place] ?? place;
  const body = useRef(null);
  const items = useContents(body, section.id);
  const [at, setAt] = useState(null);

  // which place the reader is at
  useEffect(() => {
    const onScroll = () => {
      let now = null;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el && !el.closest('details:not([open])') && el.getBoundingClientRect().top <= TOP) now = item.id;
      }
      setAt(now);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const container = body.current;
    container.addEventListener('toggle', onScroll, true);
    return () => {
      window.removeEventListener('scroll', onScroll);
      container.removeEventListener('toggle', onScroll, true);
    };
  }, [items]);

  // a section opens at its top, or at the place the address names
  useEffect(() => {
    const el = place && document.getElementById(place);
    if (el) revealPlace(place);
    else window.scrollTo(0, 0);
  }, [section.id, place, items.length]);

  // A repeated link to the current hash should reopen a manually collapsed proof.
  const followPlace = event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a');
    const href = link?.getAttribute('href');
    const prefix = `#/s/${section.id}/`;
    if (!href?.startsWith(prefix)) return;
    const id = href.slice(prefix.length);
    if (link.closest('.docs-toc')) {
      event.preventDefault();
      revealPlace(id, 'smooth');
      window.history.replaceState(null, '', href);
    } else if (href === window.location.hash || id === place) {
      if (href === window.location.hash) event.preventDefault();
      revealPlace(id);
    }
  };

  const written = (i) => (SECTIONS[i]?.Body ? SECTIONS[i] : null);
  const before = written(n - 1);
  const after = written(n + 1);

  return (
    <div className="docs" onClick={followPlace}>
      <Sidebar current={section.id} />
      <main className="note-page">
          <article className="note" data-section={section.id}>
            <h1>
              {section.number === 'A' ? 'Appendix A. ' : section.number && section.number + '. '}
              {section.title.split(/(Min-Max)/).map((part, i) =>
                part === 'Min-Max' ? <span className="title-term" key={i}>{part}</span> : part
              )}
            </h1>
            <div className="note-body" ref={body}>
              <EquationPreviewProvider><ReadingProvider><section.Body /></ReadingProvider></EquationPreviewProvider>
            </div>
            <nav className="note-nav" aria-label="Adjacent chapters">
              {before ? <a href={`#/s/${before.id}`}>← {before.title}</a> : <span />}
              {after ? <a href={`#/s/${after.id}`}>{after.title} →</a> : <span />}
            </nav>
            <a className="font-source" href={fontSource} download="CM-Super-font-sources.zip">CM-Super font sources &amp; license</a>
          </article>
      </main>
      <nav className="docs-toc" aria-label="On this page">
        {items.length > 0 && <span className="nav-label">On this page</span>}
        {items.map((item) => (
          <a key={item.id} href={`#/s/${section.id}/${item.id}`} className={`${item.kind}${item.id === at ? ' on' : ''}`}>
            {item.text}
          </a>
        ))}
      </nav>
    </div>
  );
}
