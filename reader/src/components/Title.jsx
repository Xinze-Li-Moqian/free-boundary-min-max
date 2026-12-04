import { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';

// A statement's title, written once in its MDX file as <Title>…</Title>. In the text it opens the
// statement; in a card it moves into the card's title row, beside the card's actions.
//
// A card provides its title row as `{ node }`; `node` is null until the row is mounted. Everything
// inside a card that is not the card's own object (a proof, a setup, an embedded statement) is
// wrapped in <OwnTitleOnly>, so only the object's own title moves.
export const TitleRow = createContext(null);

export function Title({ children }) {
  const row = useContext(TitleRow);
  if (!row) return <b className="note-def-title">{children}</b>;
  if (!row.node) return null;
  return createPortal(<span className="note-def-title">{children}</span>, row.node);
}

export function OwnTitleOnly({ children }) {
  return <TitleRow.Provider value={null}>{children}</TitleRow.Provider>;
}
