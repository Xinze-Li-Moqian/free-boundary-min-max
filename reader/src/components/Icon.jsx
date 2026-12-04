// Every interface icon of both readers, by use. A use draws the same figure everywhere; its line
// width, size and states are set once, in icons.css. The Lean wordmark is the one icon kept as a
// file, icons/lean-wordmark.svg, so replacing that file updates every Lean entry.
import leanWordmark from '../icons/lean-wordmark.svg?raw';
import './icons.css';

const STROKES = {
  close: <path d="m6.5 6.5 11 11m0-11-11 11" />,
  // A page, and an arrow leaving it backwards: the places that point here.
  'used-in': <>
    <path d="M9 3.5h6.5l4 4V20a.5.5 0 0 1-.5.5H9.5A.5.5 0 0 1 9 20Z" />
    <path d="M15.5 3.5v4h4" />
    <path d="M13 14H3.5m3-3-3 3 3 3" />
  </>,
  // Points right when closed and down when open; the state turns it (icons.css).
  disclosure: <path d="m9.5 6.5 5.5 5.5-5.5 5.5" />,
  // Open the object as a card.
  card: <>
    <rect x="4" y="9" width="11" height="11" rx="1.5" />
    <path d="M9 9V5.5A1.5 1.5 0 0 1 10.5 4h8A1.5 1.5 0 0 1 20 5.5v8a1.5 1.5 0 0 1-1.5 1.5H15" />
  </>,
  // The Lean status of a notation row: a turnstile.
  formal: <path d="M7 5v14m0-7h11" />,
  // A preview opens into its page.
  expand: <path d="M14 4h6v6m0-6-6.5 6.5M10 20H4v-6m0 6 6.5-6.5" />,
  'arrow-left': <path d="M19 12H5m6-6-6 6 6 6" />,
  'arrow-right': <path d="M5 12h14m-6-6 6 6-6 6" />,
};

const FILLS = {
  github: { viewBox: '0 0 24 24', d: 'M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z' },
  hexagon: { viewBox: '0 0 64 64', d: 'M32 3 57.1 17.5v29L32 61 6.9 46.5v-29Z' },
};

export const ICONS = [...Object.keys(STROKES), ...Object.keys(FILLS), 'lean'];

/** An icon, drawn for its use. It is decoration: the control around it carries the name. */
export function Icon({ name }) {
  const common = { className: 'icon icon-' + name, 'aria-hidden': true, focusable: false };
  if (name === 'lean') return <span {...common} dangerouslySetInnerHTML={{ __html: leanWordmark }} />;
  if (FILLS[name]) return <svg {...common} viewBox={FILLS[name].viewBox} data-fill=""><path d={FILLS[name].d} /></svg>;
  if (!STROKES[name]) throw Error('Unknown icon: ' + name);
  return <svg {...common} viewBox="0 0 24 24">{STROKES[name]}</svg>;
}

/** A button that is only an icon: its accessible name is also its tip on hover and focus. */
export function IconButton({ icon, label, count, expanded, className = '', ...props }) {
  return <button type="button" {...props} className={'icon-button ' + className} aria-label={label}
    data-tip={label} aria-expanded={expanded}>
    <Icon name={icon} />{count !== undefined && <span className="icon-count" aria-hidden="true">{count}</span>}
  </button>;
}
