const KEYWORDS = new Set('abstract base bool boolean byte case catch char class decimal default double else extends final float for foreach if implements import int interface is long namespace new null object override package private protected public return short static string super this throw try using var void'.split(' '));
const TOKEN = /(\/\/[^\n]*)|(\$?"(?:\\.|[^"\\\n])*")|(^[ \t]*(?:@[\w.]+|\[\w[^\]\n]*\]))|(\b\d+\b)|([A-Za-z_]\w*)/gm;

/** Splits code into [text, kind] pairs. Joining the texts gives back the input. */
export function tokenize(code) {
  const out = [];
  let at = 0;
  for (const match of code.matchAll(TOKEN)) {
    const [text, comment, string, annotation, number, word] = match;
    const kind = comment ? 'comment' : string ? 'string' : annotation ? 'annotation' : number ? 'number'
      : KEYWORDS.has(word) ? 'keyword' : /^[A-Z]/.test(word) ? (code[match.index + text.length] === '(' ? 'method' : 'type') : null;
    if (!kind) continue;
    if (match.index > at) out.push([code.slice(at, match.index), null]);
    out.push([text, kind]);
    at = match.index + text.length;
  }
  if (at < code.length) out.push([code.slice(at), null]);
  return out;
}
