// How a reference names an object. The build-time registry and the reader share this rule.
//
// A package object has a bare id; a paper object is `paper:id`. An unqualified reference names a
// package object when one has that id, and otherwise an object of the paper the reference was
// written in: the owner's paper for a card borrowed from another paper, else the paper being
// read. Each paper's aliases map retired ids to current ones.

export const PACKAGE = 'notation';

export function resolveReference(to, { owner, paper, packageIds, aliases }) {
  const hash = to.indexOf('#');
  const base = hash < 0 ? to : to.slice(0, hash);
  const part = hash < 0 ? undefined : to.slice(hash + 1);
  const colon = base.indexOf(':');
  const bare = colon < 0 ? base : base.slice(colon + 1);
  if (packageIds.has(bare)) return { home: PACKAGE, id: bare, part };
  const ownerColon = owner?.indexOf(':') ?? -1;
  const home = colon >= 0 ? base.slice(0, colon) : ownerColon >= 0 ? owner.slice(0, ownerColon) : paper;
  const id = aliases[home]?.[bare] ?? bare;
  return packageIds.has(id) ? { home: PACKAGE, id, part } : { home, id, part };
}

// The global id of an object, and the key under which the reader of `paper` holds it.
export const globalId = ({ home, id }) => home === PACKAGE ? id : home + ':' + id;
export const localKey = ({ home, id }, paper) => home === PACKAGE || home === paper ? id : home + ':' + id;
