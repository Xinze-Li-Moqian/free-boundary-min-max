# Free boundary min-max papers

The papers and the foundations they share form one workspace: a front page at `/math/`, each paper at the address it has on the personal site, and the foundations at `/foundations/`.

| Web reader | Authoritative MDX source | Run alone |
| --- | --- | --- |
| [Free Boundary Min-Max Theory in Complete Riemannian Manifolds](https://lixinze.xyz/papers/free-boundary-min-max) | [MDX](papers/free-boundary-min-max/mdx/) · [Chapters](papers/free-boundary-min-max/mdx/src/notes/) | `npm run start:free-boundary` |
| [A Sharp Localized Min-Max Theorem for Free Boundary Minimal Hypersurfaces](https://lixinze.xyz/papers/sharp-localization) | [MDX](papers/sharp-localization/mdx/) · [Chapters](papers/sharp-localization/mdx/src/notes/) | `npm run start:sharp` |
| Foundations: geometric measure theory, free boundary conventions, sweepouts | [MDX](foundations/mdx/) · [Chapters](foundations/mdx/src/notes/) · cards in [notation/](notation/) | `npm --prefix foundations start` |

Run `npm ci` once at the repository root. `npm start` serves the whole workspace at http://localhost:5173/math/, so links between the papers and the foundations stay local. `npm run build` builds each reader as a single file in its `mdx/dist/`, to read offline; `npm run build:workspace` lays all of them out in `workspace/dist/` as the site serves them.

## Editing the papers

Each directory in [papers/](papers/) owns one article’s chapters, statements, proofs, formulas and figures. Start at the chapter in `mdx/src/notes/` and follow its references to the cards that readers actually see. These MDX documents are the source for revisions and for comparisons between the papers.

The [shared reader](reader/) renders both articles and handles navigation, notation, expandable proofs and cross-paper definition cards. The [reference model](papers/free-boundary-min-max/mdx/reference-model.md) describes how to link mathematical objects. [Reader checks](tools/reader-coverage/) cover the card graph, figures, cross-paper links and comparisons with earlier versions.

## PDF exports

The typesetting sources and the latest exported PDFs stay with their papers: [Free Boundary PDF](papers/free-boundary-min-max/tex/main.pdf) and [Sharp Localization PDF](papers/sharp-localization/tex/main.pdf). To build an export, run `latexmk -pdf main.tex` from the corresponding paper directory.
