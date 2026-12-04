import { Ref } from './ReadingCard.jsx';

// Every card shown in the text opens, from the same corner, in its card view: the same object
// seen as a card, with its rules, its Lean source and its references.
export function CardButton({ id, inline = false }) {
  return <span className={'card-view-button' + (inline ? ' card-view-inline' : '')} title="Open as card">
    <Ref to={id} appearance="plain">
      <svg viewBox="0 0 24 24" aria-label="Open as card" role="img" focusable="false">
        <rect x="4" y="9" width="11" height="11" rx="1.5" />
        <path d="M9 9V5.5A1.5 1.5 0 0 1 10.5 4h8A1.5 1.5 0 0 1 20 5.5v8a1.5 1.5 0 0 1-1.5 1.5H15" />
      </svg>
    </Ref>
  </span>;
}
