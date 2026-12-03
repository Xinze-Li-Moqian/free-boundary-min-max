import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MDXProvider } from '@mdx-js/react';
import 'katex/dist/katex.min.css';
import './site/base.css';
import './site/site.css';
import './site/notes.css';
import { revealPlace } from './pages/places.js';
import { canonicalChapter } from '@paper/pages/chapter-route.js';
import { getObject, objectSection } from './paperObjects.js';
import { Docs } from './pages/Docs.jsx';
import { SECTIONS } from '@paper/notes/index.js';
import { components } from '@paper/components/mdx.jsx';

// The pages:
//   #/s/id          one section (src/notes/id.mdx), with the sections on its left and its contents on its right
//   #/s/id/place    a place in it: a heading or a statement
//   anything else   the first section that is written

function segments() {
  const [kind,section,place] = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (kind === 'o' && section) {
    try {
      const path = getObject(decodeURIComponent(section)).href;
      if (!path.startsWith('#/s/')) return [];
      const [, chapter, anchor] = path.slice(2).split('/');
      return ['s', chapter, anchor];
    } catch {
      return [];
    }
  }
  return kind === 's' ? [kind, ...canonicalChapter(section, place, objectSection)] : [kind];
}

function App() {
  const [route, setRoute] = useState(segments);
  useEffect(() => {
    const onHash = () => {
      const route = segments();
      const canonical = '#/' + route.filter(Boolean).join('/');
      if (route[0] === 's' && canonical !== window.location.hash) {
        window.history.replaceState(null, '', canonical);
        // A legacy link can resolve to the current chapter and place after the reader has scrolled away.
        if (route[2]) revealPlace(route[2]);
      }
      setRoute(route);
    };
    onHash();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const [kind, id, place] = route;
  let at = kind === 's' ? SECTIONS.findIndex((s) => s.id === id && s.Body) : -1;
  const found = at >= 0;
  if (!found) at = SECTIONS.findIndex((s) => s.Body);
  return <Docs key={SECTIONS[at].id} section={SECTIONS[at]} n={at} place={found ? place : undefined} />;
}

createRoot(document.getElementById('root')).render(
  <MDXProvider components={components}>
    <App />
  </MDXProvider>,
);
