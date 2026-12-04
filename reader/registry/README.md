# Objects

Every mathematical object of the readers lives in one registry. A card in the text, a row of
the notation appendix, a linked symbol in a formula, a Lean block and a "Used in" list are views
of the same object.

## Ids

- A notation package object has a bare id: `path-interval`.
- A paper object is `paper:id`: `sharp-localization:prop-monotone-filling-paths`.
- A reference without a paper names a package object if one has that id, and otherwise an
  object of the paper it is written in. `resolve.js` holds this rule; the registry and the
  reader both use it.

## Writing an object into the text

There is one way to write each thing. The text names an object and how to show it; what it looks
like comes from the object.

| Written | Shown |
|---|---|
| `<Ref to="lem-lattice" />` | its label, linked to its card |
| `<Ref to="nested-sweepout-class" view="name" />` | its name inside a sentence (`meta.term`, else the label) |
| `<Ref to="eq-submodular" view="number" />` | its number; an equation's in parentheses |
| `<Ref to="nested-sweepout-class" view="symbol" />` | its symbol |
| `<Ref to="nested-sweepout-class">this class</Ref>` | the text written |
| `$\Omega\in\card{nested-sweepout-class}$` | its symbol inside a formula |
| `$\card{def-sweepout}{\mathcal S_I(U)}$` | the TeX written, linked; for an object without a symbol |
| `<Embed id="lem-lattice" />` | the object itself, in place |
| `<Link href="#/s/chapter/place">…</Link>` | a link to a place in the text |

`<Embed>` shows what its id names: a statement (numbered unless its `meta` gives a `label`), an
object or equation, a setup, a part `id#statement.name`, or a proof placed apart `id#proof`.

A `<Ref>` may sit inside another link. When both name the same object it is that link's text, as
in a statement's own title; otherwise it is a link of its own, and the innermost reference under
the pointer is the one that opens. `\card` becomes the build's internal `\objref` before the
formula is typeset; formula readings are keyed by the formula as written.

## Icons

Every interface icon of both readers is drawn by `reader/src/components/Icon.jsx` and named by
its use: `lean`, `used-in`, `expand`, `close`, `disclosure`, `card`, `formal`, `arrow-left`,
`arrow-right`, `github`, `hexagon`. `<IconButton icon label count>` is an icon-only button whose
label is both its accessible name and its tip. Line width, size and states live in
`components/icons.css`; a disclosure's arrow turns with its state. The Lean wordmark is the one
icon kept as a file, `reader/src/icons/lean-wordmark.svg`: replace it there and every Lean entry
changes. An MDX `<summary>` gets the disclosure arrow at build time (`markup.mjs`). The check
refuses an `<svg>` or an icon character written in any other component.

A card's title row holds, in order: the object's
`<Title>` (written once in its MDX; it moves into the row and leads back to the passage), then
Lean, Used in with its number of entries, and close.

## One source per fact

| Fact | Source |
|---|---|
| Prose: definition, conventions, remarks | the object's MDX file |
| Label, category, order, one-line summary | the MDX `meta` |
| Formal definition, symbol, rule statements | Lean, through `@[tex]`, `card_symbol` and `Card:` tags |
| Status: proved, abstract, realized, statement only | computed from Lean by `lean/scripts/Export.lean` |
| Rules under a card, and the cards a rule is about | the cards a Lean rule's statement mentions; `meta.rules` only where Lean has no statement |
| Which cards a paper borrows from the other | the references it makes (`borrowedBy`) |
| Where an object is used | the references to it (`usesOf`) |
| Numbers and chapter positions | the papers' chapter files |

`npm run check` fails, and so does every build, when a reference does not resolve, an id is
defined twice, a symbol or a rule is written both by hand and in Lean, a notation row has no
symbol, `\card{id}` or `view="symbol"` names an object without one, `\card{id}{tex}` writes out
the card's symbol, or a retired form (`PaperObject`, `Statement`, `Part`, `ObjectLabel`,
`EquationRef`, a written `\objref`, `[text](@id)`, `<a href="#/…">`, …) appears.

## Adding an object

1. Write `notation/<category>/<id>.mdx` with its `meta` (`label`, `entry`, `order`, `summary`)
   and its prose. A rule card has `"entry": "rule"`.
2. If it has a Lean counterpart, tag the declaration with ``Card: `<id>`.`` in its docstring,
   give it a `@[tex]` template, and add a `card_symbol` for its row. Otherwise write
   `meta.symbol`.
3. After changing Lean, run `lake build` and `lake env lean scripts/Export.lean` in `lean/`.
4. Run `npm run check`, then build the readers.

A paper's own object is an MDX file in its `statements/`, `objects/` or `equations/`; nothing
else needs to list it.

An object a paper defines is not copied into the package to appear in the appendix. Its `meta`
names its row instead, `"notation": {"category", "order", "name", "summary"}`, and the row is a
view of that object: Definition 2.24 is the row "Good sweepouts". What is built on it gets a card
of its own that refers to it, as the good width does.

## Files

- `resolve.js`: how a reference names an object.
- `registry.mjs`: the registry, `borrowedBy` and `usesOf`.
- `check.mjs`: the offline check.
- `card-math.mjs`: replaces `\card{id}` in formulas by the object's linked symbol.
- `plugin.mjs`: `virtual:objects` (what a reader knows about each object) and
  `virtual:catalog` (the package cards and the borrowed modules).
