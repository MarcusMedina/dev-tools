const randomBytes = () => crypto.getRandomValues(new Uint8Array(16));

function toText(bytes) {
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function uuid4(bytes = randomBytes()) {
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return toText(bytes);
}

/** Time-ordered UUID (RFC 9562). Order within the same millisecond is random. */
export function uuid7(now = Date.now(), bytes = randomBytes()) {
  for (let i = 0; i < 6; i++) bytes[i] = Math.floor(now / 2 ** (8 * (5 - i))) % 256;
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return toText(bytes);
}

export function generate({ version = 4, count = 1, upper = false, hyphens = true }) {
  const n = Math.min(Math.max(Math.trunc(count) || 1, 1), 1000);
  return Array.from({ length: n }, () => {
    let id = version === 7 ? uuid7() : uuid4();
    if (!hyphens) id = id.replaceAll('-', '');
    return upper ? id.toUpperCase() : id;
  });
}
