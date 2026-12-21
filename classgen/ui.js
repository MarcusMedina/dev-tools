import { initPage, $, copyButton } from '../shared/app.js';
import { generate } from './logic.js';
import { templates } from './templates.js';
import { tokenize } from './highlight.js';

const strings = {
  en: { template: 'Template', custom: 'Choose…', person: 'Person', customer: 'Customer', address: 'Address', car: 'Car model', document: 'Document', product: 'Product', order: 'Order', invoice: 'Invoice', book: 'Book', student: 'Student', id: 'Id property', none: 'None', mongo: 'MongoDB ObjectId', title: 'C# / Java class generator', lead: 'Properties, empty methods, constructor, comparison and builder.', language: 'Language', className: 'Class name (generics allowed: Box<T>)', namespace: 'Namespace / package', properties: 'Properties, one per line: type name', methods: 'Methods, one per line: type name(type arg, …)', compareBy: 'Compare by property (optional)', constructor: 'Constructor', builder: 'Builder', interface: 'Interface', abstract: 'Abstract base class', equatable: 'Equality (IEquatable / equals)', cloneable: 'Cloneable (shallow copy)', disposable: 'IDisposable / AutoCloseable', tostring: 'ToString', parts: 'Include', download: 'Download', note: 'Java uses Lombok. Types are written as you enter them, and the compared type must be comparable.', err_name: 'Not a valid name:', err_type: 'Not a valid type:', err_line: 'Cannot read the line:', err_duplicate: 'Name collides with another property or the class:', err_compare: 'No property is called:' },
  sv: { template: 'Mall', custom: 'Välj…', person: 'Person', customer: 'Kund', address: 'Adress', car: 'Bilmodell', document: 'Dokument', product: 'Produkt', order: 'Order', invoice: 'Faktura', book: 'Bok', student: 'Student', id: 'Id-property', none: 'Ingen', mongo: 'MongoDB ObjectId', title: 'Klassgenerator för C# och Java', lead: 'Properties, tomma metoder, konstruktor, jämförelse och builder.', language: 'Språk', className: 'Klassnamn (generiska går bra: Box<T>)', namespace: 'Namespace / paket', properties: 'Properties, en per rad: typ namn', methods: 'Metoder, en per rad: typ namn(typ arg, …)', compareBy: 'Jämför på property (valfritt)', constructor: 'Konstruktor', builder: 'Builder', interface: 'Interface', abstract: 'Abstrakt basklass', equatable: 'Likhet (IEquatable / equals)', cloneable: 'Klonbar (grund kopia)', disposable: 'IDisposable / AutoCloseable', tostring: 'ToString', parts: 'Ta med', download: 'Ladda ner', note: 'Java använder Lombok. Typerna skrivs ut som du anger dem, och den jämförda typen måste vara jämförbar.', err_name: 'Ogiltigt namn:', err_type: 'Ogiltig typ:', err_line: 'Kan inte tolka raden:', err_duplicate: 'Namnet krockar med en annan property eller klassen:', err_compare: 'Ingen property heter:' }
};
const { t } = initPage(strings, render);
let current = [];

function render() {
  const options = Object.fromEntries(['className', 'namespace', 'properties', 'methods', 'compareBy', 'id'].map(id => [id, $(id).value]));
  for (const id of ['constructor', 'builder', 'interface', 'abstract', 'equatable', 'cloneable', 'disposable', 'tostring']) options[id] = $(id).checked;
  $('error').textContent = '';
  try { current = generate($('language').value, options); }
  catch (e) { current = []; $('error').textContent = `${t(`err_${e.message}`)} ${e.detail ?? ''}`; }
  $('output').replaceChildren(...current.map(fileCard));
}

function fileCard({ file, code }) {
  const card = document.createElement('div');
  card.className = 'card';
  const title = document.createElement('h2');
  title.textContent = file;
  const pre = document.createElement('pre');
  pre.className = 'code';
  pre.append(...tokenize(code).map(([text, kind]) => {
    if (!kind) return text;
    const span = document.createElement('span');
    span.className = `tok-${kind}`;
    span.textContent = text;
    return span;
  }));
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = t('copy');
  copyButton(copy, () => code, t);
  const save = document.createElement('button');
  save.type = 'button';
  save.textContent = t('download');
  save.addEventListener('click', () => download(file, code));
  const row = document.createElement('div');
  row.className = 'row';
  row.append(copy, save);
  card.append(title, row, pre);
  return card;
}

function download(file, code) {
  const url = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

for (const el of document.querySelectorAll('input, textarea, select:not(#template)')) el.addEventListener('input', render);

$('template').addEventListener('input', () => {
  const template = templates[$('template').value];
  if (!template) return;
  for (const [field, value] of Object.entries(template)) $(field).value = value;
  render();
});
