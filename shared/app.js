const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage is optional */ } }
};

const common = {
  en: { home: 'All tools', theme: 'Theme', lang: 'Svenska', copy: 'Copy', copied: 'Copied', failed: 'Could not copy', source: 'Source code (MIT)' },
  sv: { home: 'Alla verktyg', theme: 'Tema', lang: 'English', copy: 'Kopiera', copied: 'Kopierat', failed: 'Kunde inte kopiera', source: 'Källkod (MIT)' }
};

export function initPage(strings, onChange = () => {}) {
  let lang = store.get('lang') === 'sv' ? 'sv' : 'en';
  const t = key => strings[lang]?.[key] ?? common[lang][key] ?? key;
  const apply = () => {
    document.documentElement.lang = lang;
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
    for (const el of document.querySelectorAll('[data-i18n-ph]')) el.placeholder = t(el.dataset.i18nPh);
    document.title = `${t('title')} | ${document.body.dataset.site}`;
    onChange();
  };
  const theme = store.get('theme');
  if (theme) document.documentElement.dataset.theme = theme;
  document.getElementById('theme').addEventListener('click', () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    store.set('theme', root.dataset.theme);
  });
  document.getElementById('lang').addEventListener('click', () => {
    lang = lang === 'en' ? 'sv' : 'en';
    store.set('lang', lang);
    apply();
  });
  queueMicrotask(apply);
  return { t, lang: () => lang };
}

export const $ = id => document.getElementById(id);

export function copyButton(button, getText, t) {
  button.addEventListener('click', async () => {
    let key = 'copied';
    try { await navigator.clipboard.writeText(getText()); } catch { key = 'failed'; }
    button.textContent = t(key);
    setTimeout(() => { button.textContent = t('copy'); }, 1500);
  });
}

export function rows(table, pairs) {
  table.replaceChildren(...pairs.map(([k, v]) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    const td = document.createElement('td');
    th.textContent = k;
    td.textContent = v;
    tr.append(th, td);
    return tr;
  }));
}
