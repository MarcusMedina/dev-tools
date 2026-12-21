const FIELDS = [
  { name: 'minute', min: 0, max: 59 },
  { name: 'hour', min: 0, max: 23 },
  { name: 'day', min: 1, max: 31 },
  { name: 'month', min: 1, max: 12, names: ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] },
  { name: 'weekday', min: 0, max: 7, names: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] }
];

function value(text, field) {
  const named = field.names?.indexOf(text.toLowerCase()) ?? -1;
  const n = named >= 0 ? named + field.min : /^\d+$/.test(text) ? Number(text) : NaN;
  if (!(n >= field.min && n <= field.max)) throw new RangeError(field.name);
  return n;
}

function parseField(text, field) {
  const values = new Set();
  for (const item of text.split(',')) {
    const [range, step, extra] = item.split('/');
    if (extra !== undefined || (step !== undefined && !/^[1-9]\d*$/.test(step))) throw new RangeError(field.name);
    let from = field.min, to = field.max;
    if (range !== '*') {
      const [a, b, more] = range.split('-');
      if (more !== undefined) throw new RangeError(field.name);
      from = value(a, field);
      to = b !== undefined ? value(b, field) : step !== undefined ? field.max : from;
      if (to < from) throw new RangeError(field.name);
    }
    for (let v = from; v <= to; v += Number(step ?? 1)) values.add(field.name === 'weekday' ? v % 7 : v);
  }
  return [...values].sort((a, b) => a - b);
}

export function parseCron(expression) {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) throw new RangeError('fields');
  const cron = Object.fromEntries(FIELDS.map((f, i) => [f.name, parseField(parts[i], f)]));
  // Classic cron: if both day fields are restricted, either one is enough.
  cron.eitherDay = !parts[2].startsWith('*') && !parts[4].startsWith('*');
  cron.parts = parts;
  return cron;
}

export function nextRuns(expression, from = new Date(), count = 5, utc = false) {
  const cron = parseCron(expression);
  const p = utc ? 'UTC' : '';
  const runs = [];
  const day = new Date(from.getTime());
  day[`set${p}Hours`](12, 0, 0, 0);
  // At most eight years ahead, enough for 29 February.
  for (let i = 0; i < 366 * 8 && runs.length < count; i++, day[`set${p}Date`](day[`get${p}Date`]() + 1)) {
    if (!cron.month.includes(day[`get${p}Month`]() + 1)) continue;
    const dom = cron.day.includes(day[`get${p}Date`]());
    const dow = cron.weekday.includes(day[`get${p}Day`]());
    if (cron.eitherDay ? !(dom || dow) : !(dom && dow)) continue;
    for (const h of cron.hour) {
      for (const m of cron.minute) {
        const run = new Date(day.getTime());
        run[`set${p}Hours`](h, m, 0, 0);
        const exists = run[`get${p}Hours`]() === h; // skips the spring-forward gap
        if (exists && run > from && runs.length < count) runs.push(run);
      }
    }
  }
  return runs;
}
