import {chapters} from './chapters.js';
const files = import.meta.glob('./*.mdx', { eager: true, import: 'default' });

export const SECTIONS = chapters.map(section => ({...section, groupedContents: true, Body: files['./' + section.id + '.mdx']}));
