const TICKS_AT_EPOCH = 621355968000000000n;

/** Unix seconds, milliseconds, microseconds, .NET ticks, or any date string Date understands. */
export function parseTimestamp(text) {
  const s = text.trim();
  let ms;
  if (/^-?\d+$/.test(s)) {
    const digits = s.replace('-', '').length;
    if (digits >= 17) ms = Number((BigInt(s) - TICKS_AT_EPOCH) / 10000n);
    else ms = digits <= 11 ? Number(s) * 1000 : digits <= 14 ? Number(s) : Math.floor(Number(s) / 1000);
  } else ms = Date.parse(s);
  const date = new Date(ms);
  if (!s || Number.isNaN(date.getTime())) throw new RangeError('timestamp');
  return date;
}

export const toTicks = date => (BigInt(date.getTime()) * 10000n + TICKS_AT_EPOCH).toString();
