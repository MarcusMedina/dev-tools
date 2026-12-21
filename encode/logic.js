const utf8 = text => new TextEncoder().encode(text);

export const toBase64 = text => btoa(Array.from(utf8(text), b => String.fromCharCode(b)).join(''));
export const toBase64Url = text => toBase64(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Accepts both standard and URL-safe Base64. Throws if the result is not UTF-8 text. */
export function fromBase64(text) {
  const binary = atob(text.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0)));
}

export async function hash(text, algorithm) {
  const digest = await crypto.subtle.digest(algorithm, utf8(text));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

export const operations = {
  base64enc: toBase64,
  base64urlenc: toBase64Url,
  base64dec: fromBase64,
  urlenc: encodeURIComponent,
  urldec: decodeURIComponent,
  'SHA-256': t => hash(t, 'SHA-256'),
  'SHA-384': t => hash(t, 'SHA-384'),
  'SHA-512': t => hash(t, 'SHA-512'),
  'SHA-1': t => hash(t, 'SHA-1')
};
