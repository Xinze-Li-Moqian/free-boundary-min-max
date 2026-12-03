// On the personal site, follow the current deployment. Standalone readers link to the published copy.
export function paperHref(paper, chapter, place) {
  const base = globalThis.location?.pathname.startsWith('/papers/') && globalThis.location.protocol !== 'file:'
    ? '/papers/' : 'https://lixinze.xyz/papers/';
  return base + paper + (chapter ? '#/s/' + chapter : '') + (place ? '/' + place : '');
}
