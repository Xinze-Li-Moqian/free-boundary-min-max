# Reader coverage

The inventory and historical comparison in this directory cover *Free Boundary Min-Max Theory in Complete Riemannian Manifolds*. Run the commands from the repository root. The paper’s [reference model](../../papers/free-boundary-min-max/mdx/reference-model.md) describes the card types, notation scopes and interaction rules.

## Annotating a chapter

1. Use the chapter list in `papers/free-boundary-min-max/mdx/src/notes/index.js`. Follow the chapter into its statements, folded proofs, formulas, figure labels and cards. Work from the rendered MDX, including definitions introduced in prose. Use the TeX inventory when checking a PDF export.
2. Select a group of outstanding entries that share a mathematical context. Resolve each symbol in its local scope, reuse the canonical object ID, and record where the occurrence is bound. A composite expression opens its own card first. Its immediate operands and general type can then open separate cards.
3. Explain each formula in English. Preserve the hypotheses, quantifiers, constants and order of operations. For example, in §7.2 the class of paths is fixed while the metric measures perimeter. Take the maximum along each path, then the limit superior along its sequence, then the infimum over sequences. Check a second occurrence where the same symbol has a different meaning.
4. Verify the batch and record the source and evidence. On resuming, recheck entries whose source or dependencies changed. A primitive or punctuation mark can end a branch with a recorded reason. Record ambiguous occurrences with their source passages and continue with other entries. Revisit them when new evidence is available.
5. Finish by enumerating the final sources independently and reconciling them with the inventory. Report verified, terminal and unresolved entries by chapter. Check nested cards with a mouse, keyboard and touch, including return to the original reading position.

## Inventory and baseline

`reports/coverage.jsonl` records an occurrence or card per row. Use `key` to resume, `file` and `line` to find the source, and `canonical` and `scope` to check its meaning. `whole` and `operands` identify formula targets. `pages` and `referencedFrom` record where they appear. `sourceHash`, `dependencyHash` and `evidence` support rechecking.

`reports/tex.jsonl` matches manuscript formulas and figure labels to reader occurrences. Its reconciliation accounts for display line breaks, repeated labels and proofs attached to statements in another chapter. For example, the main proof in §7 opens from the theorem in the introduction.

The local `baseline/` directory holds the original offline reader and its chapter snapshots at commit `3cfaa0331a4c353c7338f5744de95ee85bdd2453`. The original HTML SHA-256 starts with `803fbd9763378666`. Keep these snapshots for comparison. Generated ledgers, chapter anchors, screenshots and interaction results go in `reports/`. The scripts are versioned; both the local baseline and the regenerated reports are excluded from Git.

## Running the checks

Use Node, Python 3, Chrome and Puppeteer Core. Set `PUPPETEER_MODULE` to the installed module path and `CHROME_BIN` to the Chrome executable when needed. Run these commands from the repository root:

```sh
node tools/reader-coverage/inventory.mjs
node --test papers/free-boundary-min-max/mdx/build/*.test.js
npm run build
node tools/reader-coverage/browser.cjs --cards
python3 tools/reader-coverage/verify.py
python3 tools/reader-coverage/tex-inventory.py
python3 tools/reader-coverage/reconcile.py
```

The card check opens the current offline reader. Run `node tools/reader-coverage/browser.cjs` with the frozen baseline to also compare historical text, TeX, numbers and link destinations. On a fresh checkout, the original HTML can be recovered with `git show 3cfaa0331a4c353c7338f5744de95ee85bdd2453:mdx/dist/index.html` and saved as `tools/reader-coverage/baseline/index.html`. In a newly created baseline directory, `node tools/reader-coverage/browser.cjs --baseline` builds its chapter snapshots from that historical HTML. The reconciliation checks the independently scanned MDX against the inventory and the reachable targets.

With both papers served under the same site, run `node tools/reader-coverage/shared-definitions.cjs` to check nested definitions, source links and return navigation on desktop and mobile. Set `PAPERS_URL` to override `http://localhost:3000/papers/`.
