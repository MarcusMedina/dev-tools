import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeJwt } from '../jwt/logic.js';
import { format, losesPrecision } from '../json/logic.js';
import { toBase64, toBase64Url, fromBase64, hash } from '../encode/logic.js';
import { uuid4, uuid7, generate } from '../guid/logic.js';
import { findMatches } from '../regex/logic.js';
import { parseCron, nextRuns } from '../cron/logic.js';
import { parseTimestamp, toTicks } from '../timestamp/logic.js';

const part = o => toBase64Url(JSON.stringify(o));

test('JWT: UTF-8 claims, expiry and alg none', () => {
  const r = decodeJwt(`Bearer ${part({ alg: 'none' })}.${part({ name: 'Åsa', exp: 100 })}.`);
  assert.deepEqual([r.payload.name, r.expired, r.unsigned, r.times.exp], ['Åsa', true, true, '1970-01-01T00:01:40.000Z']);
  assert.throws(() => decodeJwt('a.b'));
});

test('JSON: sorting and precision warning', () => {
  assert.equal(format('{"b":1,"a":[{"d":1,"c":2}]}', { indent: 0, sort: true }), '{"a":[{"c":2,"d":1}],"b":1}');
  assert.equal(losesPrecision('{"id":12345678901234567890}'), true);
  assert.equal(losesPrecision('{"id":"12345678901234567890","x":1.5}'), false);
});

test('Base64 round trip and SHA-256', async () => {
  assert.equal(fromBase64(toBase64('räksmörgås 🦐')), 'räksmörgås 🦐');
  assert.equal(await hash('abc', 'SHA-256'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('UUID versions, ordering and limits', () => {
  assert.match(uuid4(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.match(uuid7(), /^.{14}7/);
  assert.ok(uuid7(1000) < uuid7(2000));
  assert.equal(generate({ count: 5000 }).length, 1000);
});

test('regex: groups, single match without g, empty matches end', () => {
  assert.deepEqual(findMatches('(?<y>\\d{4})', '', '2026 2027')[0].named, { y: '2026' });
  assert.equal(findMatches('a', '', 'aaa').length, 1);
  assert.equal(findMatches('x*', 'g', 'ab').length, 3);
});

test('cron: ranges, steps, names and either-day rule', () => {
  const c = parseCron('*/15 8-10 * jan sun,7');
  assert.deepEqual([c.minute, c.hour, c.month, c.weekday], [[0, 15, 30, 45], [8, 9, 10], [1], [0]]);
  const from = new Date('2026-12-22T00:00:00Z');
  assert.equal(nextRuns('30 6 * * mon', from, 1, true)[0].toISOString(), '2026-12-28T06:30:00.000Z');
  assert.equal(nextRuns('0 0 1 * fri', from, 1, true)[0].toISOString(), '2026-12-25T00:00:00.000Z');
  assert.equal(nextRuns('0 0 29 2 *', from, 1, true)[0].toISOString(), '2028-02-29T00:00:00.000Z');
  for (const bad of ['* * * *', '60 * * * *', '*/0 * * * *', '5-1 * * * *']) assert.throws(() => parseCron(bad), RangeError, bad);
});

test('timestamps: units and .NET ticks', () => {
  for (const s of ['1700000000', '1700000000000', '1700000000000000', '638355968000000000']) assert.equal(parseTimestamp(s).getTime(), 1700000000000, s);
  assert.equal(toTicks(new Date(0)), '621355968000000000');
  assert.throws(() => parseTimestamp('nope'), RangeError);
});
