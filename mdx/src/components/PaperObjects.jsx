import { getObject } from '../paperObjects.js';
import { useContentId } from './ContentScope.jsx';
import { ResultContents } from './Results.jsx';

export function ObjectContents({ object, operandPreview }) {
  const { part, meta, label, Body } = object;
  if (part !== 'body') return <>{operandPreview}<ResultContents object={object} /></>;
  return <>
    {meta.kind !== 'Figure' && <strong className="note-def-title">{label}</strong>}
    {operandPreview}
    <Body />
    {object.Reading && <object.Reading />}
  </>;
}

export function PaperObject({ id }) {
  const { Body } = getObject(id);
  return <div id={useContentId(id)}><Body /></div>;
}
