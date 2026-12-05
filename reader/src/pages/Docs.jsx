import { revealPlace } from './places.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ReadingProvider } from '../components/ReadingCard.jsx';
import { Icon } from '../components/Icon.jsx';
import { notation } from '../paperObjects.js';
import { READERS, paperHref, workspaceHref } from '../paperHref.js';
import { SECTIONS } from '@paper/notes/index.js';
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
  const contents = SECTIONS.filter(section => section.inContents !== false);
  return (
    <nav className="docs-side" aria-label="Paper contents">
      <Workspace />
      <span className="nav-label">Contents</span>
      <ol>
        {contents.map(section => (
          <li key={section.id}>
            <a href={`#/s/${section.id}`} aria-current={section.id === current ? 'page' : undefined}>
              <span>{section.number}</span>{section.nav ?? section.title}
            </a>
          </li>
        ))}
      </ol>
      <select aria-label="Choose a chapter" value={current} onChange={e => { window.location.hash = '/s/' + e.target.value; }}>
        {!contents.some(section => section.id === current) && <option value={current} hidden>{SECTIONS.find(section => section.id === current)?.nav}</option>}
        {contents.map(section => (
          <option key={section.id} value={section.id}>
            {section.number && section.number + '. '}{section.nav ?? section.title}
          </option>
        ))}
      </select>
    </nav>
  );
}

// The other readers of the workspace, so that a reader can move between them.
function Workspace() {
  return (
    <div className="docs-workspace">
      <a className="docs-home" href={workspaceHref()}><Icon name="arrow-left" /> Workspace</a>
      <ul>
        {READERS.map(reader => (
          <li key={reader.id}>
            <a href={paperHref(reader.id)} aria-current={reader.id === notation.paper ? 'page' : undefined}>{reader.title}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

// KaTeX supplies both a visual rendering and MathML; read each title symbol once.
function contentsTitle(node) {
  const copy = node.cloneNode(true);
  for (const math of copy.querySelectorAll('.katex')) {
    math.replaceWith(math.querySelector('.katex-html')?.textContent ?? '');
  }
  return copy.textContent.trim();
}

/** What is in the section, on the right: read from its headings and statements once it is drawn. */
function useContents(body, id, grouped) {
  const [items, setItems] = useState([]);
  useLayoutEffect(() => {
    const used = new Set();
    const entries = body.current.querySelectorAll('h2, h3, .note-def[id]:not([data-kind="Claim"])');
    const found = [];
    let heading = null;
    for (const el of entries) {
      const folded = el.closest('details');
      if (el.matches('.note-def')) {
        if (grouped && !['Definition', 'Lemma', 'Proposition', 'Theorem'].includes(el.dataset.kind)) continue;
        const titleNode = el.querySelector(':scope > .statement-body .note-def-title');
        if (!titleNode) continue;
        const title = grouped ? contentsTitle(titleNode) : titleNode.textContent;
        const text = grouped ? title.replace(/\.$/, '').replace(/^([\w ]+ [\w.]+) \((.*)\)$/, '$1 — $2') : title;
        found.push({id: el.id, text, heading, kind: folded ? 'st nested' : 'st'});
      } else {
        if (grouped && folded) continue;
        let name = el.id || slug(el.textContent) || 'part';
        while (used.has(name)) name += '-';
        used.add(name);
        el.id = name;
        heading = name;
        found.push({id: name, text: el.textContent, heading, kind: el.tagName.toLowerCase()});
      }
    }
    setItems(found);
  }, [body, id, grouped]);
  return items;
}

// Statements preceding the first subsection are collected at the top of the list.
function ChapterLinks({ items, section, at }) {
  const groups = [];
  const activeHeading = items.find(item => item.id === at)?.heading;
  for (const item of items) {
    if (item.heading === item.id) groups.push({ heading: item, entries: [] });
    else {
      if (!groups.length) groups.push({ entries: [] });
      groups[groups.length - 1].entries.push(item);
    }
  }
  const link = item => (
    <a href={`#/s/${section}/${item.id}`}
      className={`${item.kind}${item.id === at || item.id === activeHeading ? ' on' : ''}`}
      aria-current={item.id === at ? 'location' : undefined}>{item.text}</a>
  );
  return <ul>{groups.map(({ heading, entries }) => (
    <li key={heading?.id ?? 'opening'}>
      {heading && link(heading)}
      {entries.length > 0 && <ul>{entries.map(item => <li key={item.id}>{link(item)}</li>)}</ul>}
    </li>
  ))}</ul>;
}

const TOP = 110; // a place counts as reached when it is this close to the top of the window


export function Docs({ section, n, place }) {
  const body = useRef(null);
  const items = useContents(body, section.id, section.groupedContents);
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
    const menu = link.closest('.chapter-menu');
    if (menu) {
      menu.open = false;
      const target = document.getElementById(id);
      if (target) {
        target.tabIndex = -1;
        target.focus({preventScroll: true});
      }
    }
    if (link.closest('.docs-toc') && !section.groupedContents) {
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
              {section.number && section.number + '. '}
              {section.title.split(/(Min-Max)/).map((part, i) =>
                part === 'Min-Max' ? <span className="title-term" key={i}>{part}</span> : part
              )}
            </h1>
            {section.groupedContents && items.length > 0 && (
              <details className="chapter-menu">
                <summary><Icon name="disclosure" />On this page</summary>
                <nav className="chapter-links" aria-label="On this page">
                  <ChapterLinks items={items} section={section.id} at={at} />
                </nav>
              </details>
            )}
            <div className="note-body" ref={body}>
              <ReadingProvider><section.Body /></ReadingProvider>
            </div>
            <nav className="note-nav" aria-label="Adjacent chapters">
              {before ? <a href={`#/s/${before.id}`}><Icon name="arrow-left" /> {before.title}</a> : <span />}
              {after ? <a href={`#/s/${after.id}`}>{after.title} <Icon name="arrow-right" /></a> : <span />}
            </nav>
            <a className="font-source" href={fontSource} download="CM-Super-font-sources.zip">CM-Super font sources &amp; license</a>
          </article>
      </main>
      {section.groupedContents ? items.length > 0 && (
        <nav className="docs-toc chapter-links" aria-label="On this page">
          <span className="nav-label">On this page</span>
          <ChapterLinks items={items} section={section.id} at={at} />
        </nav>
      ) : <nav className="docs-toc" aria-label="On this page">
        {items.length > 0 && <span className="nav-label">On this page</span>}
        {items.map((item) => (
          <a key={item.id} href={`#/s/${section.id}/${item.id}`} className={`${item.kind}${item.id === at ? ' on' : ''}`}>
            {item.text}
          </a>
        ))}
      </nav>}
    </div>
  );
}
