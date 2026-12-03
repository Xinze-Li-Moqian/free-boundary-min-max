const files = import.meta.glob('./*.mdx', { eager: true, import: 'default' });

export const SECTIONS = [
  {
    "id": "abstract",
    "title": "A Sharp Localized Min-Max Theorem for Free Boundary Minimal Hypersurfaces",
    "nav": "Abstract",
    "number": "",
    "inContents": false
  },
  {
    "id": "introduction",
    "title": "Introduction",
    "number": "1"
  },
  {
    "id": "preliminaries",
    "title": "Preliminaries",
    "number": "2"
  },
  {
    "id": "sweepout-constructions",
    "title": "Sweepout constructions",
    "number": "3"
  },
  {
    "id": "pull-tight",
    "title": "Pull-tight",
    "number": "4"
  },
  {
    "id": "sharp-non-escape",
    "title": "Sharp non-escape",
    "number": "5"
  },
  {
    "id": "regularity",
    "title": "Regularity and proof of the main theorem",
    "number": "6"
  },
  {
    "id": "references",
    "title": "References",
    "number": ""
  }
].map(section => ({...section, chapterOnlyNavigation: true, Body: files['./' + section.id + '.mdx']}));
