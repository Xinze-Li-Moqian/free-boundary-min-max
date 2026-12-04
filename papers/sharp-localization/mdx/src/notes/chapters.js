let chapterNumber = 0;
export const chapters = [
  {
    "id": "abstract",
    "title": "A Sharp Localized Min-Max Theorem for Free Boundary Minimal Hypersurfaces",
    "nav": "Abstract",
    "inContents": false,
    "unnumbered": true
  },
  {
    "id": "introduction",
    "title": "Introduction"
  },
  {
    "id": "preliminaries",
    "title": "Preliminaries"
  },
  {
    "id": "sweepout-constructions",
    "title": "Sweepout constructions"
  },
  {
    "id": "pull-tight",
    "title": "Pull-tight"
  },
  {
    "id": "sharp-non-escape",
    "title": "Sharp non-escape"
  },
  {
    "id": "regularity",
    "title": "Regularity and proof of the main theorem"
  },
  {
    "id": "gmt-appendix",
    "title": "Appendix. Geometric measure theory",
    "unnumbered": true
  },
  {
    "id": "free-boundary-appendix",
    "title": "Appendix. Free boundary conventions",
    "unnumbered": true
  },
  {
    "id": "sweepout-notation",
    "title": "Appendix. Sweepout notation",
    "unnumbered": true
  },
  {
    "id": "references",
    "title": "References",
    "unnumbered": true
  }
].map(chapter => ({...chapter, number: chapter.unnumbered ? '' : String(++chapterNumber)}));
