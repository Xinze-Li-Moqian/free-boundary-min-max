import {components as shared} from '../../../../free-boundary-min-max/mdx/src/components/mdx.jsx';
import {useContentId} from '@reader/components/ContentScope.jsx';

import {placements} from 'virtual:sharp-numbering';
import {chapters} from '../notes/chapters.js';

function Subsection({id, children}) {
  return <h2 id={useContentId(id)}>{placements[id].number}. {children}</h2>;
}

function ChapterRef({id}) {
  const chapter = chapters.find(entry => entry.id === id);
  return <a href={'#/s/' + id}>Section {chapter.number}</a>;
}

export const components = {...shared, Subsection, ChapterRef};
