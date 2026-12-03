import { getObject } from '../paperObjects.js';
import { useContentId } from './ContentScope.jsx';
import { ResultContents } from './Results.jsx';

// MDX uses its normal display unless an occurrence supplies the same formula
// with operands resolved in the local notation scope.
const omitExpression = { ReadingExpression: () => null };

export function ObjectContents({ object, operandPreview }) {
  const { part, meta, label, Body } = object;
  if (part !== 'body') return <>{operandPreview?.expression}<ResultContents object={object} /></>;
  return <>
    {meta.kind !== 'Figure' && <strong className="note-def-title">{label}</strong>}
    {operandPreview?.expression}
    <Body components={operandPreview?.replacesExpression ? omitExpression : undefined} />
    {object.Reading && <object.Reading />}
  </>;
}

export function PaperObject({ id }) {
  const { Body } = getObject(id);
  return <div id={useContentId(id)}><Body /></div>;
}
