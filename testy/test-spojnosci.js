/* test-spojnosci.js – pilnuje, żeby po zmianie plików telefon dostał nową wersję:
   WERSJA w sw.js = WERSJA_APLIKACJI w js/app.js, PLIKI w sw.js = skrypty i style z index.html,
   a publikacja (workflow) kopiuje wszystkie pliki strony. */
const fs = require('fs');
const path = require('path');
const czytaj = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const bledy = [];
const sw = czytaj('sw.js'), app = czytaj('js/app.js'), html = czytaj('index.html'), ci = czytaj('.github/workflows/testy-i-strona.yml');
const wersjaSw = (sw.match(/const WERSJA = '([^']+)'/) || [])[1];
const wersjaApp = (app.match(/WERSJA_APLIKACJI = '([^']+)'/) || [])[1];
if (!wersjaSw || wersjaSw !== wersjaApp) bledy.push(`Wersje różne: sw.js ${wersjaSw}, app.js ${wersjaApp}`);
const pliki = JSON.parse(sw.match(/const PLIKI = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
const zHtml = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(p => !/^https?:/.test(p));
for (const p of zHtml) if (!pliki.includes(p)) bledy.push(`sw.js nie zapamiętuje ${p}`);
for (const p of pliki) if (p !== './' && !fs.existsSync(path.join(__dirname, '..', p))) bledy.push(`sw.js zna nieistniejący plik ${p}`);
for (const p of pliki.filter(p => p !== './' && !p.startsWith('js/'))) if (!ci.includes(p)) bledy.push(`publikacja nie kopiuje ${p}`);
if (!/cp -r js/.test(ci)) bledy.push('publikacja nie kopiuje katalogu js');
console.log(bledy.length ? bledy.join('\n') : 'Spójność: OK');
process.exit(bledy.length ? 1 : 0);
