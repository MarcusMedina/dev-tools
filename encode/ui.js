import { initPage, $, copyButton } from '../shared/app.js';
import { operations } from './logic.js';

const strings = {
  en: { title: 'Encode and hash', lead: 'Base64, URL encoding and SHA hashes, all in your browser.', operation: 'Operation', input: 'Input', base64enc: 'Base64 encode', base64urlenc: 'Base64URL encode', base64dec: 'Base64 / Base64URL decode', urlenc: 'URL encode', urldec: 'URL decode', invalid: 'The input cannot be decoded as text.', note: 'Base64 is not encryption. SHA-1 is broken for security use, and a plain SHA hash is not suitable for storing passwords.' },
  sv: { title: 'Koda och hasha', lead: 'Base64, URL-kodning och SHA-hashar, helt i din webbläsare.', operation: 'Operation', input: 'Indata', base64enc: 'Koda till Base64', base64urlenc: 'Koda till Base64URL', base64dec: 'Avkoda Base64 / Base64URL', urlenc: 'URL-koda', urldec: 'URL-avkoda', invalid: 'Indata kan inte avkodas till text.', note: 'Base64 är inte kryptering. SHA-1 är knäckt för säkerhetsändamål, och en vanlig SHA-hash duger inte för att lagra lösenord.' }
};
const { t } = initPage(strings, run);
let latest = 0;

async function run() {
  const ticket = ++latest;
  let out = '', error = '';
  try { if ($('input').value) out = await operations[$('operation').value]($('input').value); }
  catch { error = t('invalid'); }
  if (ticket !== latest) return;
  $('output').textContent = out;
  $('error').textContent = error;
}

$('input').addEventListener('input', run);
$('operation').addEventListener('input', run);
copyButton($('copy'), () => $('output').textContent, t);
