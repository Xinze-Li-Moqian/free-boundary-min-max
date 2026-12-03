# Free boundary min-max papers

| Paper | PDF | LaTeX | Web chapters |
| --- | --- | --- | --- |
| Free Boundary Min-Max Theory in Complete Riemannian Manifolds | [PDF](papers/free-boundary-min-max/tex/main.pdf) | [Source](papers/free-boundary-min-max/main.tex) | [MDX](papers/free-boundary-min-max/mdx/src/notes) |
| A Sharp Localized Min-Max Theorem for Free Boundary Minimal Hypersurfaces | [PDF](papers/sharp-localization/tex/main.pdf) | [Source](papers/sharp-localization/tex/main.tex) | [MDX](papers/sharp-localization/mdx/src/notes) |

Run `npm ci` once at the repository root. Use `npm start` for the first paper or `npm run start:sharp` for the second. You can also run `npm start` or `latexmk -pdf main.tex` in either paper directory. `npm run build` at the root builds both offline readers, each at `papers/<paper>/mdx/dist/index.html`.

The [shared reader](reader/src) supplies the navigation, fonts, styles, equation rendering, object lookup, hover cards and proof disclosures. Each paper has its own chapter order, TeX macros and catalog of statements, equations and proofs. Labels resolve within the active paper.

In VS Code, open `papers/<paper>/main.tex` for the manuscript or `papers/<paper>/mdx/src/notes/` for its web chapters. The Explorer hides the first paper’s root compatibility links and generated output. Those paths remain available to scripts. See its [reference model](papers/free-boundary-min-max/mdx/reference-model.md) for its additional mathematical annotations.
