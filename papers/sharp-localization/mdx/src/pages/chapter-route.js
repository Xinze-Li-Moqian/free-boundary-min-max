export const canonicalObjectId = id => id;
// Older links can point to the chapter where a proof appeared in the print edition.
export function canonicalChapter(section, place, objectSection) {
  if (place?.startsWith('proof-')) {
    return [objectSection(place.slice('proof-'.length)) ?? section, place];
  }
  return [section, place];
}
