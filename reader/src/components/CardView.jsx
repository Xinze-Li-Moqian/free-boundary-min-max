import { Ref } from './ReadingCard.jsx';
import { Icon } from './Icon.jsx';

// Every card shown in the text opens, from the same corner, in its card view: the same object
// seen as a card, with its rules, its Lean source and its references.
export function CardButton({ id, inline = false }) {
  return <span className={'card-view-button' + (inline ? ' card-view-inline' : '')} title="Open as card">
    <Ref to={id} appearance="plain">
      <Icon name="card" /><span className="visually-hidden">Open as card</span>
    </Ref>
  </span>;
}
