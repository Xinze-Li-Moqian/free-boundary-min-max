import { useContext } from 'react';
import { getObject, relativeObjectId } from '../paperObjects.js';
import { CurrentObject, useContentId } from './ContentScope.jsx';
import { ResultContents } from './Results.jsx';
import { NotationFooter, NotationHeader } from './NotationIndex.jsx';
import { Title } from './Title.jsx';

// MDX uses its normal display unless an occurrence supplies the same formula
// with operands resolved in the local notation scope.
const omitExpression = { ReadingExpression: () => null };

export function ObjectContents({ object, operandPreview }) {
  const { part, meta, label, Body } = object;
  if (part !== 'body') return <>{operandPreview?.expression}<ResultContents object={object} /></>;
  return <>
    {meta.kind !== 'Figure' && <Title>{label}</Title>}
    <NotationHeader object={object} />
    {operandPreview?.expression}
    <Body components={operandPreview?.replacesExpression ? omitExpression : undefined} />
    {object.Reading && <object.Reading />}
    <NotationFooter object={object} />
  </>;
}

export function PaperObject({ id }) {
  const { Body } = getObject(relativeObjectId(useContext(CurrentObject), id));
  return <div id={useContentId(id)}><Body /></div>;
}

