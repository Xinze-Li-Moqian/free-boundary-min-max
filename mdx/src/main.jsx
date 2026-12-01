import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MDXProvider } from '@mdx-js/react';
import 'katex/dist/katex.min.css';
import './site/base.css';
import './site/site.css';
import './site/notes.css';
import { Docs } from './pages/Docs.jsx';
import { SECTIONS } from './notes/index.js';
import { components } from './components/mdx.jsx';

// The pages:
//   #/s/id          one section (src/notes/id.mdx), with the sections on its left and its contents on its right
//   #/s/id/place    a place in it: a heading or a statement
//   anything else   the first section that is written

const segments = () => window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);

function App() {
  const [route, setRoute] = useState(segments);
  useEffect(() => {
    const onHash = () => setRoute(segments());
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
