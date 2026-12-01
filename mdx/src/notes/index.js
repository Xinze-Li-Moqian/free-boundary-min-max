const files = import.meta.glob('./*.mdx', { eager: true, import: 'default' });

export const SECTIONS = [
  {
    "id": "abstract",
    "title": "Free Boundary Min-Max Theory in Complete Riemannian Manifolds",
    "number": "",
    "nav": "Abstract"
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
    "id": "morse-foliations",
    "title": "Morse Foliations with Controlled Area of Fibers",
    "number": "3"
  },
  {
    "id": "splitting-and-extension",
    "title": "Splitting and Extension Lemmas",
    "number": "4"
  },
  {
    "id": "nested-sweepouts",
    "title": "Nested Sweepouts",
    "number": "5"
  },
  {
    "id": "no-escape-to-infinity",
    "title": "No Escape to Infinity",
    "number": "6"
  },
  {
    "id": "localization",
    "title": "Localization and Passage to the Complete Manifold",
    "number": "7"
  },
  {
    "id": "appendix",
    "title": "Compact realization for prescribed endpoint fillings",
    "number": "A"
  },
  {
    "id": "references",
    "title": "References",
    "number": ""
  }
].map(section => ({ ...section, Body: files['./' + section.id + '.mdx'] }));
