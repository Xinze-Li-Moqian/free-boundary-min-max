# A Sharp Localized Min-Max Theorem for Free Boundary Minimal Hypersurfaces

Xinze Li. December 2026. Preprint for discussion.

[Read the paper](https://lixinze.xyz/papers/sharp-localization) · [Authoritative MDX chapters](mdx/src/notes)

The [submission files](preprint-files/) include the Hexagon packages. The original LaTeX sources and the compiled paper are in [tex/](tex/). Build the [PDF export](tex/main.pdf) from this paper directory with `latexmk -pdf main.tex`.

Install dependencies once at the collection root (two directories up) with `npm ci`. Run `npm start` in this paper directory to open the MDX reader. To build the standalone reader, run `npm run build` and open `mdx/dist/index.html`.

Chapter text is in `mdx/src/notes`. Numbered statements, proofs and equations are in the adjacent `statements`, `proofs` and `equations` directories. Their filenames correspond to the paper’s LaTeX labels with colons replaced by hyphens.
