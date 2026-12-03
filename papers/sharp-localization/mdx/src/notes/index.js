const files = import.meta.glob('./*.mdx', { eager: true, import: 'default' });

export const SECTIONS = [
  {
    "id": "abstract",
    "title": "A Sharp Localized Min-Max Theorem for Free Boundary Minimal Hypersurfaces",
    "nav": "Abstract",
    "number": ""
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
    "id": "interpolation",
    "title": "Interpolation and monotonization",
    "number": "3"
  },
  {
    "id": "sharp-non-escape",
    "title": "Sharp non-escape",
    "number": "4"
  },
  {
    "id": "min-max",
    "title": "Min-max in the good class",
    "number": "5"
  },
  {
    "id": "index",
    "title": "The index bound",
    "number": "6"
  },
  {
    "id": "regularity",
    "title": "Regularity",
    "number": "7"
  },
  {
    "id": "proof-of-main-theorem",
    "title": "Proof of the main theorem",
    "number": "8"
  },
  {
    "id": "appendix-mass-continuous",
    "title": "Mass-continuous paths",
    "number": "A"
  },
  {
    "id": "appendix-norm-bridge",
    "title": "From almost minimizing sets to almost minimizing cycles",
    "number": "B"
  },
  {
    "id": "references",
    "title": "References",
    "number": ""
  }
].map(section => ({...section, Body: files['./' + section.id + '.mdx']}));
