import { getObject } from '../paperObjects.js';
import { useContentId } from './ContentScope.jsx';
import { ResultContents } from './Results.jsx';

export function ObjectContents({ object }) {
  const { part, meta, label, Body } = object;
  if (part !== 'body') return <ResultContents object={object} />;
  return <>
    {meta.kind !== 'Figure' && <strong className="note-def-title">{label}</strong>}
    <Body />
  </>;
}

export function PaperObject({ id }) {
  const { Body } = getObject(id);
  return <div id={useContentId(id)}><Body /></div>;
}
