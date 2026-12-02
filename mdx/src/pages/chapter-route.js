// Published links used the old chapter of an object. Resolve the place before
// mounting the chapter, so bookmarks can also open a proof inside a disclosure.
const previousHeadings = {
  '6-1-constants-attached-to-a-good-set': '7-1-1-constants-attached-to-a-good-set',
  '6-2-regularization-of-a-good-sweepout': '7-1-2-regularization-of-a-good-sweepout',
  '6-3-proof-of-proposition-6-1': 'proof-prop-non-escape',
};

export function canonicalChapter(section, place, objectSection) {
  if (section === 'appendix') {
    const id = place ?? 'app-realization';
    return [objectSection(id.replace(/^proof-/, '')) ?? 'localization', id];
  }

  if (section === 'no-escape-to-infinity') {
    return ['localization', previousHeadings[place] ?? place ?? 'ch-no-escape-to-infinity'];
  }
  if (section === 'localization' && place) {
    if (place === '7-1-pull-tight-with-possible-loss-of-mass-at-infinity') return ['tightening','sec-pull-tight'];
    if (place === 'sec-pull-tight' || objectSection(place.replace(/^proof-/, '')) === 'tightening') {
      return ['tightening', place];
    }
  }
  return [section, place];
}
