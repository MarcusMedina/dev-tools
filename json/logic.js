const sortKeys = value => Array.isArray(value) ? value.map(sortKeys)
  : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(k => [k, sortKeys(value[k])]))
  : value;

export function format(text, { indent = 2, sort = false } = {}) {
  const value = JSON.parse(text);
  return JSON.stringify(sort ? sortKeys(value) : value, null, indent);
}

/** True if an integer literal outside strings is too large to survive JavaScript numbers. */
export function losesPrecision(text) {
  const bare = text.replace(/"(?:\\.|[^"\\])*"/g, '""');
  return (bare.match(/-?\d+(\.\d+)?([eE][+-]?\d+)?/g) ?? []).some(n => /^-?\d+$/.test(n) && !Number.isSafeInteger(Number(n)));
}
