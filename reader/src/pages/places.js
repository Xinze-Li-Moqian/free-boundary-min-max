export function revealPlace(id, behavior = 'auto') {
  const target = document.getElementById(id);
  if (!target) return;
  for (let fold = target.closest('details'); fold; fold = fold.parentElement.closest('details')) {
    fold.open = true;
  }
  target.scrollIntoView({ behavior });
}

/** The first place inside `root` that refers to the object `key`, skipping the objects embedded
 *  in it: what they cite belongs to them. The folds around it are opened. */
export function firstReference(root, key) {
  for (const el of root.querySelectorAll('[data-object]')) {
    const to = el.dataset.object;
    if (to !== key && !to.startsWith(key + '#')) continue;
    const embed = el.closest('[data-embed]');
    if (embed && root.contains(embed) && embed !== root) continue;
    // Every fold around it opens, also those outside `root`, such as the proof a claim sits in.
    for (let fold = el.closest('details'); fold; fold = fold.parentElement.closest('details')) fold.open = true;
    return el;
  }
  return null;
}

/** Mark a reference for the reader; in the text the mark fades after a moment. */
export function markReference(el, fade = false) {
  el.classList.add('reference-mark');
  if (fade) window.setTimeout(() => el.classList.remove('reference-mark'), 2400);
}

/** After a navigation, show the first reference to `key` in the passage `anchor` of chapter
 *  `section` (or in the chapter's text when there is no anchor), once that chapter has rendered and
 *  placed itself. With `at`, the reference is put at that height on the screen, where the reader
 *  already sees it; otherwise it is centred. `done` runs once it is in place. */
export function revealReference(section, anchor, key, at, done = () => {}) {
  let frames = 0;
  const look = () => {
    const article = document.querySelector(`main [data-section="${section}"]`);
    const root = article && (anchor ? document.getElementById(anchor) : article.querySelector('.note-body'));
    if (!root) { if (frames++ < 120) requestAnimationFrame(look); else done(); return; }
    // Let the chapter finish opening at its place first.
    window.setTimeout(() => {
      const el = firstReference(root, key) ?? root;
      if (at === undefined) el.scrollIntoView({ block: 'center' });
      else window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - at, behavior: 'instant' });
      if (el !== root) markReference(el, true);
      done();
    }, 60);
  };
  requestAnimationFrame(look);
}
