export const canonicalObjectId = id => id === 'not-target' ? 'prop-target' : id;
// Older links can point to the chapter where a proof appeared in the print edition.
export function canonicalChapter(section, place, objectSection) {
  if (place === 'not-target') return ['sharp-non-escape', 'prop-target'];
  if (section === 'introduction' && place === 'contents') return [section];
  if (place === 'proof-lem-hopf-rinow') return ['preliminaries', 'lem-hopf-rinow'];
  if (place?.startsWith('proof-')) {
    return [objectSection(place.slice('proof-'.length)) ?? section, place];
  }
  if (section === 'proof-of-main-theorem') {
    if (!place || place === 'ch-proof') return ['introduction', 'proof-thm-main'];
    return [objectSection(place) ?? 'introduction', place];
  }
  return [section, place];
}
