export function revealPlace(id, behavior = 'auto') {
  const target = document.getElementById(id);
  if (!target) return;
  for (let fold = target.closest('details'); fold; fold = fold.parentElement.closest('details')) {
    fold.open = true;
  }
  target.scrollIntoView({ behavior });
}
