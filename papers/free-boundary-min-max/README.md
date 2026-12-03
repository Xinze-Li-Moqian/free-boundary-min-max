# Free Boundary Min-Max Theory in Complete Riemannian Manifolds

Xinze Li

[Read the paper (PDF)](tex/main.pdf) · [LaTeX source](main.tex) · [Web reader source](mdx/src/notes)

To open the web reader locally, run:

```sh
cd ../..
npm ci
npm start
```

The [reference sources](references/) used for the compact-realization audit are kept with this paper. The chapters, macros and bibliography are in [`tex/`](tex/). To compile the paper, run `latexmk -pdf main.tex`. The PDF is written to `tex/main.pdf`.

## Editing the reader

| To edit | Source |
| --- | --- |
| Chapter prose and order | [Chapters](mdx/src/notes) and [contents](mdx/src/notes/index.js) |
| A statement and its proof | [Statements](mdx/src/statements) and [proofs](mdx/src/proofs), using the same filename |
| A numbered formula | [Equations](mdx/src/equations) |
| An interactive figure | [Figure 1.1 and its annotation cards](mdx/src/objects), [SVG artwork](mdx/src/figures), and [screen colors](mdx/build/figure-palette.js) |
| What opens when following a label | [Object lookup](mdx/src/paperObjects.js) and [card interactions](../../reader/src/components/ReadingCard.jsx) |

The [reference guide](mdx/reference-model.md) includes the TikZ template and the syntax for linking words, formula tokens and curves. Run `npm run build` to regenerate the [offline reader](mdx/dist/index.html).
