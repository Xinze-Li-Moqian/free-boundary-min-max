const appearances = new Set(['plain', 'color', 'dotted']);

export function ManuscriptLink({ appearance = 'plain', ...props }) {
  if (!appearances.has(appearance)) throw new Error('Unknown manuscript link appearance: ' + appearance);
  return <a {...props} data-link-appearance={appearance} />;
}
