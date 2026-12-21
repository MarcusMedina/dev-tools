import { initPage, $, copyButton } from '../shared/app.js';
import { generate } from './logic.js';

const strings = {
  en: { title: 'GUID / UUID generator', lead: 'Version 4 (random) and version 7 (time-ordered).', version: 'Version', count: 'How many (max 1000)', upper: 'Uppercase', hyphens: 'Hyphens', new: 'Generate new' },
  sv: { title: 'GUID-/UUID-generator', lead: 'Version 4 (slumpad) och version 7 (tidsordnad).', version: 'Version', count: 'Antal (max 1000)', upper: 'Versaler', hyphens: 'Bindestreck', new: 'Generera nya' }
};
const { t } = initPage(strings);

function run() {
  $('output').textContent = generate({ version: Number($('version').value), count: Number($('count').value), upper: $('upper').checked, hyphens: $('hyphens').checked }).join('\n');
}

for (const id of ['version', 'count', 'upper', 'hyphens']) $(id).addEventListener('input', run);
$('new').addEventListener('click', run);
copyButton($('copy'), () => $('output').textContent, t);
run();
