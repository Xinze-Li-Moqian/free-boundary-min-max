# Objects

Every mathematical object of the readers lives in one registry. A card in the text, a row of
the notation appendix, a linked symbol in a formula, a Lean block and a "Used in" list are views
of the same object.

## Ids

- A notation package object has a bare id: `path-interval`.
- A paper object is `paper:id`: `sharp-localization:prop-caps`.
- A reference without a paper names a package object if one has that id, and otherwise an
  object of the paper it is written in. `resolve.js` holds this rule; the registry and the
  reader both use it.

## Writing a reference

The text names an object and how to show it; what it looks like comes from the object.

| Written | Shown |
|---|---|
| `<Ref to="nested-sweepout-class" />` | the card's label |
| `<Ref to="nested-sweepout-class" view="name" />` | its name inside a sentence (`meta.term`, else the label) |
| `<Ref to="nested-sweepout-class" view="symbol" />` | its symbol |
| `<Ref to="nested-sweepout-class">this class</Ref>` | the text written |
| `$\Omega\in\card{nested-sweepout-class}$` | its symbol inside a formula |

`\card{id}` is replaced by the linked symbol before the formula is typeset, so a formula never
repeats a symbol and changes with it. Inside a linked formula, the innermost reference under the
pointer is the one that opens.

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
symbol, or `\card{id}` or `view="symbol"` names an object without one.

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

## Files

- `resolve.js`: how a reference names an object.
- `registry.mjs`: the registry, `borrowedBy` and `usesOf`.
- `check.mjs`: the offline check.
- `card-math.mjs`: replaces `\card{id}` in formulas by the object's linked symbol.
- `plugin.mjs`: `virtual:objects` (what a reader knows about each object) and
  `virtual:catalog` (the package cards and the borrowed modules).
