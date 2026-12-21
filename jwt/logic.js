const fromBase64Url = part => {
  if (!/^[A-Za-z0-9_-]*$/.test(part)) throw new Error('jwt');
  const binary = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0)));
};

/** Decodes only. The signature is NOT verified. */
export function decodeJwt(token, now = Date.now()) {
  const parts = token.trim().replace(/^Bearer\s+/i, '').split('.');
  if (parts.length !== 3) throw new Error('jwt');
  const [header, payload] = parts.slice(0, 2).map(p => JSON.parse(fromBase64Url(p)));
  const times = {};
  for (const claim of ['iat', 'nbf', 'exp']) {
    const date = new Date(payload?.[claim] * 1000);
    if (typeof payload?.[claim] === 'number' && !Number.isNaN(date.getTime())) times[claim] = date.toISOString();
  }
  return {
    header,
    payload,
    times,
    expired: typeof payload?.exp === 'number' && payload.exp * 1000 <= now,
    unsigned: String(header?.alg).toLowerCase() === 'none'
  };
}
