import { initPage, $, rows } from '../shared/app.js';
import { parseTimestamp, toTicks } from './logic.js';

const strings = {
  en: { title: 'Timestamp converter', lead: 'Unix time, ISO 8601 and .NET ticks.', input: 'Timestamp or date', now: 'Now', iso: 'ISO 8601 (UTC)', local: 'Your local time', unix: 'Unix seconds', ms: 'Unix milliseconds', ticks: '.NET ticks (UTC)', invalid: 'Could not read that value.', note: 'The number of digits decides the unit. A date without time zone, such as 2026-12-22T10:00, is read as local time.' },
  sv: { title: 'Tidsstämpelkonverterare', lead: 'Unix-tid, ISO 8601 och .NET-ticks.', input: 'Tidsstämpel eller datum', now: 'Nu', iso: 'ISO 8601 (UTC)', local: 'Din lokala tid', unix: 'Unix-sekunder', ms: 'Unix-millisekunder', ticks: '.NET-ticks (UTC)', invalid: 'Värdet kunde inte tolkas.', note: 'Antalet siffror avgör enheten. Ett datum utan tidszon, till exempel 2026-12-22T10:00, tolkas som lokal tid.' }
};
const { t, lang } = initPage(strings, render);

function render() {
  $('error').textContent = '';
  try {
    const d = parseTimestamp($('value').value);
    rows($('result'), [
      [t('iso'), d.toISOString()],
      [t('local'), d.toLocaleString(lang() === 'sv' ? 'sv-SE' : 'en-GB', { dateStyle: 'full', timeStyle: 'long' })],
      [t('unix'), Math.floor(d.getTime() / 1000)],
      [t('ms'), d.getTime()],
      [t('ticks'), toTicks(d)]
    ]);
  } catch {
    rows($('result'), []);
    if ($('value').value) $('error').textContent = t('invalid');
  }
}

const now = () => { $('value').value = Math.floor(Date.now() / 1000); render(); };
$('value').addEventListener('input', render);
$('now').addEventListener('click', now);
now();
