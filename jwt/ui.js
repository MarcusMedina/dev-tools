import { initPage, $, rows } from '../shared/app.js';
import { decodeJwt } from './logic.js';

const strings = {
  en: { title: 'JWT decoder', lead: 'Read the header and claims of a token. The token is never sent anywhere.', input: 'Token', header: 'Header', payload: 'Payload', invalid: 'This is not a readable JWT (encrypted tokens cannot be decoded).', expired: 'The token has expired.', unsigned: 'Warning: alg is "none", the token is unsigned.', note: 'The signature is not verified. Never trust claims on the basis of this page. Avoid pasting production tokens into any website.', iat: 'Issued at', nbf: 'Not before', exp: 'Expires' },
  sv: { title: 'JWT-avkodare', lead: 'Läs header och claims i en token. Den skickas aldrig någonstans.', input: 'Token', header: 'Header', payload: 'Payload', invalid: 'Det här är ingen läsbar JWT (krypterade tokens kan inte avkodas).', expired: 'Token har gått ut.', unsigned: 'Varning: alg är ”none”, token är osignerad.', note: 'Signaturen verifieras inte. Lita aldrig på claims utifrån den här sidan. Undvik att klistra in produktionstokens på webbsidor.', iat: 'Utfärdad', nbf: 'Gäller från', exp: 'Går ut' }
};
const { t } = initPage(strings, render);

function render() {
  const token = $('token').value.trim();
  $('error').textContent = '';
  $('result').hidden = true;
  if (!token) return;
  try {
    const jwt = decodeJwt(token);
    $('header').textContent = JSON.stringify(jwt.header, null, 2);
    $('payload').textContent = JSON.stringify(jwt.payload, null, 2);
    rows($('times'), Object.entries(jwt.times).map(([k, v]) => [t(k), v]));
    $('error').textContent = [jwt.expired && t('expired'), jwt.unsigned && t('unsigned')].filter(Boolean).join(' ');
    $('result').hidden = false;
  } catch { $('error').textContent = t('invalid'); }
}

$('token').addEventListener('input', render);
