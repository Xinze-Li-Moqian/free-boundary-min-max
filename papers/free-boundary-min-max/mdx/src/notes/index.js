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
    "id": "tightening",
    "title": "Tightening Process",
    "number": "6"
  },
  {
    "id": "localization",
    "title": "Localization and No Escape",
    "number": "7"
  },
  {
    "id": "gmt-appendix",
    "title": "Appendix A. Geometric measure theory",
    "nav": "Appendix A. Geometric measure theory",
    "number": "",
    "groupedContents": true
  },
  {
    "id": "free-boundary-appendix",
    "title": "Appendix B. Free boundary conventions",
    "nav": "Appendix B. Free boundary conventions",
    "number": "",
    "groupedContents": true
  },
  {
    "id": "sweepout-notation",
    "title": "Appendix C. Sweepout notation",
    "number": "",
    "groupedContents": true
  },
  {
    "id": "references",
    "title": "References",
    "number": ""
  }
].map(section => ({ ...section, Body: files['./' + section.id + '.mdx'] }));
