export function findMatches(pattern, flags, text, max = 500) {
  const regex = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
  const found = [];
  for (const m of text.matchAll(regex)) {
    found.push({ index: m.index, match: m[0], groups: m.slice(1), named: { ...m.groups } });
    if (found.length >= max || !flags.includes('g')) break;
  }
  return found;
}
