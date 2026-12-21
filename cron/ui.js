import { initPage, $, rows } from '../shared/app.js';
import { parseCron, nextRuns } from './logic.js';

const strings = {
  en: { title: 'Cron explainer', lead: 'See what a five-field cron expression matches and when it runs next.', input: 'Cron expression', utc: 'UTC (as in GitHub Actions)', minute: 'Minutes', hour: 'Hours', day: 'Days of month', month: 'Months', weekday: 'Weekdays', every: 'every', next: 'Next runs', either: 'Both day fields are restricted: it runs when either one matches.', invalid: 'Invalid expression. Use five fields: minute hour day month weekday.', note: 'Azure Functions uses six fields (seconds first). Remove the seconds field to test here.' },
  sv: { title: 'Cron-förklarare', lead: 'Se vad ett cron-uttryck med fem fält matchar och när det körs härnäst.', input: 'Cron-uttryck', utc: 'UTC (som i GitHub Actions)', minute: 'Minuter', hour: 'Timmar', day: 'Dagar i månaden', month: 'Månader', weekday: 'Veckodagar', every: 'alla', next: 'Nästa körningar', either: 'Båda dagfälten är begränsade: det körs när något av dem matchar.', invalid: 'Ogiltigt uttryck. Ange fem fält: minut timme dag månad veckodag.', note: 'Azure Functions använder sex fält (sekunder först). Ta bort sekundfältet för att testa här.' }
};
const { t, lang } = initPage(strings, render);

function render() {
  const locale = lang() === 'sv' ? 'sv-SE' : 'en-GB';
  const zone = $('utc').checked ? { timeZone: 'UTC' } : {};
  const nameOf = (field, v) => field === 'month' ? new Date(Date.UTC(2026, v - 1, 1)).toLocaleString(locale, { month: 'short', timeZone: 'UTC' })
    : field === 'weekday' ? new Date(Date.UTC(2026, 1, 1 + v)).toLocaleString(locale, { weekday: 'short', timeZone: 'UTC' }) : v;
  $('error').textContent = '';
  try {
    const cron = parseCron($('cron').value);
    rows($('fields'), ['minute', 'hour', 'day', 'month', 'weekday'].map((f, i) =>
      [t(f), cron.parts[i] === '*' ? t('every') : cron[f].map(v => nameOf(f, v)).join(', ')]));
    $('either').textContent = cron.eitherDay ? t('either') : '';
    $('runs').textContent = nextRuns($('cron').value, new Date(), 5, $('utc').checked)
      .map(d => d.toLocaleString(locale, { dateStyle: 'full', timeStyle: 'short', ...zone })).join('\n');
    $('result').hidden = false;
  } catch {
    $('result').hidden = true;
    $('error').textContent = t('invalid');
  }
}

$('cron').addEventListener('input', render);
$('utc').addEventListener('input', render);
