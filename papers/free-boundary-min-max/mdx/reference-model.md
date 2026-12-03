# Mathematical references in the web reader

## What a reference identifies

A result has one stable identity and one authoritative statement for each manuscript revision. Theorem, lemma, proposition and corollary are editorial roles of a result. Its proof can live in another chapter, contain another result, or be supplied by a cited source. Definitions, equations, figures and external works can also be targets without acquiring a proof field.

An address consists of a document key, an object label and an optional named part. For example, the address `free-boundary-min-max:lem-metric-width-gap#statement.width-bounds` identifies the two-sided estimate in Lemma 7.8. The document key can be omitted inside this paper. A part name is chosen for its mathematical meaning. Section numbers, display numbers, chapter paths and DOM IDs are generated or resolved separately. Published labels and old chapter URLs should continue to resolve after a move or renumbering.

A part belongs to one object. A numbered equation that already has its own identity, such as `eq-fixed-class-width`, can be referenced directly by several results. Reusing it reads the same source. A preview embedded in a second place gets its own instance-specific accessibility IDs and links back to the canonical occurrence.

## What the author supplies

| Element | Meaning |
| --- | --- |
| Statement | The exact mathematical assertion. Its named parts may include a hypothesis, a conclusion or an estimate. |
| Context | The definitions, parameter choices and standing hypotheses needed to read the statement away from its chapter. Several results can share one labelled context. |
| Proof | A local argument, a reference to an external proof when supplied, or an explicit record that this manuscript supplies none. |
| Summary | An optional, author-written reading of the assertion. It links to the exact statement and preserves the scope of any mathematical assertion it makes. |
| Relationships | A key formula points to a part or an equation. A proof dependency identifies a result actually used. A reading link or bibliographic citation can be recorded separately. |

A summary and the full statement are views of the same result. A change in hypotheses, quantifiers or conclusion creates a separately addressable mathematical variant. For example, meeting $\overline U$ and meeting a prescribed neighborhood of $U$ must remain distinguishable when cited. A later correction to a published statement can retain its label with a pinned manuscript revision. An old citation can then recover the wording it used.

## How a reader uses it

The reader implements result and proof references with `Ref`. An available summary appears first, followed by the exact statement and proof on request. For a numbered result, write `<Ref to="prop-compact-detection" />`. The reader puts the kind and number in one link. When naming a subclause, put the whole label inside the link, as in `<Ref to="lem-extension">Lemma 4.1(I)</Ref>`. Numbered equations use `EquationRef`. Named estimates use the same reference component.

```mdx
<Ref to="lem-metric-width-gap" />
<Ref to="lem-metric-width-gap#statement.width-bounds" />
<Ref to="lem-metric-width-gap#proof" />
<EquationRef id="eq-fixed-class-width" />
```

The target selects the material. The view selects how much to show. A link written in prose can therefore preview a summary or one estimate without changing the scroll position. An explicit visit to the source opens the corresponding chapter and any enclosing proof. Keyboard focus and touch should reach the same content. When a summary is absent, a preview can show the exact statement with its context. When a specifically requested part is absent, the author gets an error naming the source and target.

Rendering a reference does not recursively expand the references it contains. A reader can follow them one at a time. Ordinary links may point in both directions. Automatic inclusions must terminate. A cycle in declared proof dependencies is a separate editorial question, since a prose link alone says nothing about logical dependence.

## Link appearance

`appearance` selects the resting style of an individual link in prose, proofs, formulas and previews. `plain` (the default) inherits the text color and has no underline. `color` uses the link color with no underline. `dotted` inherits the text color and adds a dotted underline. All three give feedback on hover and keyboard focus.

```mdx
<Ref to="local-varifold-convergence">converge locally weakly</Ref>
<Ref to="def-varifold" appearance="color">varifold</Ref>
<EquationRef id="eq-fixed-class-width" appearance="dotted" />
```

`Citation`, `FormulaLink`, `MathOperand` and ordinary MDX links written as `<Link href="…" appearance="color">…</Link>` accept the same values. Native anchors can use `data-link-appearance`.

## Worked example from this chapter

Lemma 7.8 is a useful first implementation case because its statement relies on notation introduced just before it. The width estimate is the first separately addressable part of a statement in this reader.

| Target | Material to display |
| --- | --- |
| `lem-metric-width-gap` with the summary view | For the prescribed filling class, its width stays above both endpoint perimeters throughout the metric deformation, and its value at the final metric exceeds its initial value. |
| `lem-metric-width-gap#statement` | The exact statement, with access to the shared setup in §7.2. That setup fixes the good set, its width, the cutoff and metric deformation, the tolerance and the filling class. |
| `lem-metric-width-gap#statement.width-bounds` | The existing two-sided estimate, including its range of parameters. Display it from the statement's source. |
| `eq-fixed-class-width` | Equation (7.14), defining the width of the fixed class. The label stays valid when the printed number changes. |
| `lem-metric-width-gap#proof` | The existing argument. It invokes Lemma 5.3 to connect endpoints and Proposition 7.1 to find the slice used for the lower bound. |

In particular, the summary makes no assertion of strict increase between every pair of parameter values. The upper and lower bounds use the fixed setup, including $0<\eta<a\varepsilon(U)/4$. Merely copying the displayed lemma into another chapter would leave the meaning of $\mathcal S[\Omega^{\mathrm{ref}}]$, $h_s$ and $\eta$ implicit.

## Acceptance checks

1. Resolve every object and requested part uniquely. Reject duplicate labels, dangling references, and an equation supplied where a proof is requested.
2. Equation (7.1) and Proposition 7.1 resolve to distinct objects, `eq-width-chain` and `prop-non-escape`. Renumber a result and move it to another chapter. The same semantic address must still select the same material. Follow both the old and the new public links.
3. Open a result in a chapter that does not introduce its notation. The exact view must provide its declared context. Review the mathematical sufficiency of that context and the fidelity of the summary by hand.
4. Render the same statement twice on one page. Both copies must refer to one source, have distinct local control IDs, and link to the same canonical location. Editing the source must update both copies.
5. Follow a reference into a folded proof, including a result inside that proof. Open just the necessary ancestors. Verify that dismissing a hover preview preserves reading position.
6. Allow mutual reading links, reject recursive automatic inclusions, and check declared proof dependencies independently. A dependency checker cannot establish the validity of a proof.

The canonical occurrence owns the DOM anchors. A reading card renders the same source without those anchors. A reference inside a card can open a child card on hover or activation. Each parent stays mounted with its disclosures and scroll position intact. Back or Escape dismisses the current layer. On a narrow screen the top card occupies the reading surface. A reference back to an ancestor reuses that card on activation.

The current manuscript provides concrete regression cases. Theorem 1.1 has its proof reached from §7.3. Lemma 7.4 occurs inside the proof of Proposition 7.1. Lemma 7.8 and Proposition 7.10 share chapter-level hypotheses. These cases exercise three different relationships: canonical location, containment and mathematical context.

## Concept cards

Use `kind: "Concept"` for a definition a reader may need in place. Put the explanation in one MDX file under `src/objects/` and give it a descriptive label. Link the author's chosen words with `<Ref to="free-boundary-morse-index">index</Ref>` or an individual mathematical symbol with `\objref{object-id}{symbol}`. A concept can refer to another concept. Set its canonical anchor with `place` on a prose reference or with `<Place />` next to the formula.

An unnumbered definition lives in `src/objects/`. The paper uses one Riemannian metric card. Its terms are declared in `math-terms.js`. For example, `const perturbed = metric(compactSpace, 'b')` declares a particular metric on $X$. The shared type supplies its definition card. The `deformation` scope includes this term, the background metric $h$, and the smooth limit from the former to the latter.

Select the scope once at the top of any chapter, statement, proof, equation, or card that uses it. Then write ordinary TeX.

```mdx
export const notation = "deformation";

For $b\to h$ the error tends to zero.
```

The full formula opens the smooth-convergence card. In its expansion, $b$ opens the Riemannian metric definition and $h$ opens the background metric of §7.2. A scope declares each such comparison, including the identification when the domains differ. A scalar limit such as $s\to0$ keeps its usual meaning. In a Morse-function proof the author can use the same letters with their local meanings. Reference previews use the scope of their source. Inline and displayed mathematics share this mechanism, and an explicit `\objref{object-id}{symbol}` can give a chosen expression its own reference.

The expression `(X,h)` is a term in the localization scope. `withMetric(compactSpace, background, 'compact-background-model')` constructs it from the manifold and a metric declared on that very manifold. In the chapter, the full pair opens the model card. Inside the card the two components are separate references, alongside a link to the general definition of a Riemannian manifold.

A term can supply its own definition card and inherit a type. In §7.2, `deformMetric(base, family, factor)` constructs a Riemannian metric on the domain of its base. Its `expansion` stores the factor and base as terms. Thus `$h_t$` opens the expansion for $h$ at $t$. The multiplier, cutoff, parameter, and parent metric type have their own references. The factor and metric cards are compiled from these declarations by `build/term-cards.js`. To use another parameter in this family, declare it in the parameter list in `math-terms.js`. Other notation scopes retain their own meanings for subscripts.

## Reading composite notation

Use the [chapter annotation workflow and coverage checks](../../../tools/reader-coverage/README.md#annotating-a-chapter) when applying these conventions across the manuscript.

Authors build a term from its declared components. Readers encounter those components in the reverse order.

1. Resolve notation in the scope where the formula was written. For example, the same letter can denote a metric in one proof and a function in another.
2. Give each full inline or displayed formula one hover target, including its equation number. Open its local definition first. In that card, link its components independently and offer the general type as a separate reference. If the object has only a type declaration, open the type definition directly.
3. Inside the expanded formula, give meaningful operands and relations their own targets. The arrow in $b\to h$ describes convergence in a specified topology. Each operand still has its own meaning.
4. Repeat inside a card when a component has a definition worth consulting. A change of parentheses, by itself, creates no mathematical object. For example, the parentheses in $F(X,h)$ can delimit two arguments to $F$.

## Figures and notation

Figure 1.1 is the working template. Its caption and drawing live together in
`src/objects/fig-good-set-intro.mdx`. The chapter includes it with
`<PaperObject id="fig-good-set-intro" />`. A reference from any other object
can show the same drawing. Each copy receives private SVG IDs for glyphs,
gradients and clipping paths.

A word, a curve and a formula token can refer to the same mathematical object.
Give that object a descriptive ID and an MDX body under `src/objects/`. Its
`meta` supplies a `kind`, a label (or number), a section and, when needed, the
canonical `place` in that section. Use a local ID such as
`good-set-interior-face` when the meaning of a symbol depends on the context.
On the single canonical SVG occurrence, add `data-place="object-id"` to the group to make the curve itself a link destination. An annotation may itself contain drawings, equations or references. For example,
the card for the illustrated surface links to the theorem that describes its
boundary behavior. Its identity is separate from the theorem's.

| Occurrence | Author markup |
| --- | --- |
| A phrase in prose or a caption | `<Ref to="good-set-interior-face">the interior face</Ref>` |
| A token inside a single TeX formula | `$\mathbf M_g(\objref{good-set-interior-face}{\partial_I U})$` |
| Several paths or labels in one SVG | Surround them with `<g data-object="good-set-interior-face">…</g>`. |
| A numbered equation or a statement | Use its existing label, e.g. `<Ref to="eq-gap-on-I" />` or `<Ref to="thm-main" />`. |

For a new TikZ drawing, mark the curves or labels in its TeX source before
exporting. With the native SVG driver selected before loading TikZ, this
minimal web-export document preserves the group in the vector output.

```tex
\documentclass{article}
\def\pgfsysdriver{pgfsys-dvisvgm.def}
\usepackage{tikz}
\pagestyle{empty}
\newcommand{\DiagramObject}[2]{%
  \special{dvisvgm:raw <g data-object="#1">}#2%
  \special{dvisvgm:raw </g>}}
\begin{document}
\begin{tikzpicture}
  \DiagramObject{good-set-interior-face}{%
    \draw (0,0) arc (0:180:1 and .2);}
\end{tikzpicture}
\end{document}
```

Run `latex figure.tex` and `dvisvgm --no-fonts --exact figure.dvi`.
For a shared TikZ source the print wrapper defines
`\newcommand{\DiagramObject}[2]{#2}`.
Import the resulting SVG as `Drawing` with the suffix `?paper-diagram`, then
use `<Drawing label="…"/>` in MDX. The reader supplies pointer targets,
keyboard links, and the same nested cards used in the text. Ordinary unmarked
artwork stays inert. Static figures use `?paper-image` with the same screen
palette. The canvas stays transparent on both chapter and card backgrounds.
