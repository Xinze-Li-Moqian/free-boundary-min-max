// The foundations have no retired addresses yet: a place stays in the chapter that names it.
export function canonicalChapter(section, place) {
  return place ? [section, place] : [section];
}
