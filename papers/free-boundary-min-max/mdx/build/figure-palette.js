// The palette is keyed by the rounded xcolor percentages in the TikZ export.
// Keep distinct the two faces, hatching, highlighted cuts and filled regions.
export const figureInk = '#dcd5d1';
const inks = {
  '0,0,0': figureInk, '50,50,50': '#9e9095',
  '70,0,0': '#da8696', '0,0,70': '#95acc6', '60,60,88': '#c4d2e1',
  '5,53,83': '#a9cbbc', '50,50,100': '#837f9c',
  '100,85,85': '#58333e', '85,85,100': '#344052',
  '100,90,80': '#574233', '70,63,56': '#d9ad89',
  // In Fig. 5.1 the white underpaint erases hatching under the rose region.
  '100,100,100': '#58333e',
};

// Use the print colors on light canvases and a lighter ink on dark canvases.
const bottleInks = {
  '777b82': 'light-dark(#777b82, #c1bec1)',
  '41434b': 'light-dark(#41434b, #d4cfd0)',
  '416a8b': 'light-dark(#416a8b, #a3c1df)',
  '994761': 'light-dark(#994761, #e19ba9)',
};

export function forScreen(source) {
  // dvisvgm writes hexadecimal ink; the PDF-derived exports use percentages.
  source = source.replace(/((?:fill|stroke|stop-color)=["'])(#(?:[0-9a-f]{6}|[0-9a-f]{3}))(?=["'])/gi, (match, attr, hex) => {
    let digits = hex.slice(1);
    if (digits.length === 3) digits = [...digits].map(d => d + d).join('');
    const key = digits.match(/../g).map(d => Math.round(parseInt(d, 16) * 100 / 255)).join(',');
    return attr + (bottleInks[digits.toLowerCase()] ?? inks[key] ?? hex);
  });
  return source.replace(/rgb\(([\d.]+)%,\s*([\d.]+)%,\s*([\d.]+)%\)/g, (original, r, g, b) => {
    if (r === g && +b === 100 && +r > 90 && +r < 99) {
      // The bottle shading follows the page or card underneath it.
      return `rgba(149,172,198,${((100 - r) / 40).toFixed(3)})`;
    }
    return inks[[r, g, b].map(Math.round).join(',')] ?? original;
  });
}
