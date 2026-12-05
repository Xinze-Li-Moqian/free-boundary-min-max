// The readers of the workspace: the papers, written around their problems, and the foundations they
// share. Each is served at its own path; the papers keep the addresses already cited in print.
export const READERS = [
  { id: 'free-boundary-min-max', path: '/papers/free-boundary-min-max', title: 'Free Boundary Min-Max Theory' },
  { id: 'sharp-localization', path: '/papers/sharp-localization', title: 'Sharp Localized Min-Max' },
  { id: 'foundations', path: '/foundations', title: 'Foundations' },
];
export const WORKSPACE = '/math';

// Inside the workspace (the personal site, or its local server), follow the current deployment.
// A standalone reader links to the published copy.
const inside = (path, page) => path === page || path.startsWith(page + '/');
export const inWorkspace = () => globalThis.location?.protocol !== 'file:'
  && [WORKSPACE, ...READERS.map(r => r.path)].some(page => inside(globalThis.location?.pathname ?? '', page));
const origin = () => inWorkspace() ? '' : 'https://lixinze.xyz';

export const workspaceHref = () => origin() + WORKSPACE;

export function paperHref(paper, chapter, place) {
  const path = READERS.find(r => r.id === paper)?.path ?? '/papers/' + paper;
  return origin() + path + (chapter ? '#/s/' + chapter : '') + (place ? '/' + place : '');
}
