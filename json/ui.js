import { initPage, $, copyButton } from '../shared/app.js';
import { format, losesPrecision } from './logic.js';

const strings = {
  en: { title: 'JSON formatter', lead: 'Validate, format and minify JSON locally.', input: 'JSON', format: 'Format', minify: 'Minify', sort: 'Sort keys', valid: 'Valid JSON.', precision: 'Warning: very large integers lose precision here.' },
  sv: { title: 'JSON-formaterare', lead: 'Validera, formatera och minifiera JSON lokalt.', input: 'JSON', format: 'Formatera', minify: 'Minifiera', sort: 'Sortera nycklar', valid: 'Giltig JSON.', precision: 'Varning: mycket stora heltal tappar precision här.' }
};
const { t } = initPage(strings);

function run(indent) {
  $('error').textContent = '';
  $('status').textContent = '';
  try {
    $('output').textContent = format($('input').value, { indent, sort: $('sort').checked });
    $('status').textContent = losesPrecision($('input').value) ? t('precision') : t('valid');
  } catch (e) {
    $('output').textContent = '';
    $('error').textContent = e.message;
  }
}

$('format').addEventListener('click', () => run(2));
$('minify').addEventListener('click', () => run(0));
copyButton($('copy'), () => $('output').textContent, t);
