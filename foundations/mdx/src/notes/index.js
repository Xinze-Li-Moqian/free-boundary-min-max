const files = import.meta.glob('./*.mdx', { eager: true, import: 'default' });

export const SECTIONS = [
  {
    "id": "geometric-measure-theory",
    "title": "Geometric measure theory"
  },
  {
    "id": "free-boundary-conventions",
    "title": "Free boundary conventions"
  },
  {
    "id": "sweepouts",
    "title": "Fillings, paths and sweepouts"
  }
].map((section, i) => ({...section, number: String(i + 1), Body: files['./' + section.id + '.mdx']}));
