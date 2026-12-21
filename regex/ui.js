import { initPage, $ } from '../shared/app.js';

const strings = {
  en: { title: 'Regex tester', lead: 'Test JavaScript regular expressions with live matches.', pattern: 'Pattern', flags: 'Flags', text: 'Test text', matches: 'matches', timeout: 'Stopped after 1 second: the pattern probably backtracks catastrophically.', note: 'JavaScript syntax. .NET differs: for example RegexOptions replaces some flags, and balancing groups and \\A, \\z are not available here.' },
  sv: { title: 'Regex-testare', lead: 'Testa reguljära uttryck i JavaScript med träffar direkt.', pattern: 'Mönster', flags: 'Flaggor', text: 'Testtext', matches: 'träffar', timeout: 'Avbrutet efter 1 sekund: mönstret fastnar troligen i katastrofal backtracking.', note: 'JavaScript-syntax. .NET skiljer sig: till exempel ersätter RegexOptions vissa flaggor, och balancing groups samt \\A och \\z finns inte här.' }
};
const { t } = initPage(strings, run);
let worker = null, timer = 0;

function show(status, output = '', error = '') {
  $('status').textContent = status;
  $('output').textContent = output;
  $('error').textContent = error;
}

// Runs in a worker so a runaway pattern can be killed without freezing the page.
function run() {
  clearTimeout(timer);
  worker?.terminate();
  if (!$('pattern').value) return show('');
  worker = new Worker('worker.js', { type: 'module' });
  worker.onmessage = ({ data }) => {
    clearTimeout(timer);
    if (data.error) return show('', '', data.error);
    show(`${data.matches.length} ${t('matches')}`, data.matches.map(m =>
      [`@${m.index}: ${m.match}`, ...m.groups.map((g, i) => `  $${i + 1}: ${g ?? ''}`), ...Object.entries(m.named).map(([k, v]) => `  ${k}: ${v ?? ''}`)].join('\n')).join('\n'));
  };
  timer = setTimeout(() => { worker.terminate(); show('', '', t('timeout')); }, 1000);
  worker.postMessage({ pattern: $('pattern').value, flags: $('flags').value, text: $('text').value });
}

for (const id of ['pattern', 'flags', 'text']) $(id).addEventListener('input', run);
