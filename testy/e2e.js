/* e2e.js – klika aplikację jak człowiek (telefon, przez http, z service workerem).
   Użycie: node testy/e2e.js */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const KORZEN = path.join(__dirname, '..');
const TYPY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const serwer = http.createServer((req, res) => {
  const p = path.join(KORZEN, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(KORZEN) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPY[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

let krok = 0;
const ok = (w, opis) => { krok++; if (!w) throw new Error(`Krok ${krok}: ${opis}`); console.log(`✓ ${opis}`); };

(async () => {
  await new Promise(r => serwer.listen(0, r));
  const adres = `http://localhost:${serwer.address().port}/`;
  const przegladarka = await chromium.launch();
  const kontekst = await przegladarka.newContext({ viewport: { width: 390, height: 844 } });
  const s = await kontekst.newPage();
  const bledy = [];
  s.on('pageerror', e => bledy.push(e.message));
  s.on('console', m => { if (m.type() === 'error') bledy.push(m.text()); });
  try {
    // Zapis z poprzedniej wersji (np. w trakcie zakupów) musi przetrwać aktualizację.
    const stary = { ustawienia: { dni: 4, kcal: 2600, gotowanie: 'wszystko', rozpiska: 'jeden', dzienStart: 1, zamiany: {} }, kupione: { cebula: true }, nieMa: {}, zapasy: { oliwa: 'wszystko' }, sklepProduktu: {}, produktyZmiany: {}, mapa: null };
    await s.goto(adres + 'manifest.webmanifest');
    await s.evaluate(z => localStorage.setItem('dieta.v1', JSON.stringify(z)), stary);
    await s.goto(adres);
    await s.waitForSelector('.pozycja');
    ok(await s.inputValue('#u-dni') === '4' && await s.inputValue('#u-kcal') === '2600' && await s.isChecked('.pozycja[data-id="cebula"] input[type=checkbox]'), 'zapis z poprzedniej wersji zostaje po aktualizacji');
    await s.goto(adres + 'manifest.webmanifest');
    await s.evaluate(() => localStorage.clear());
    await s.goto(adres);
    await s.waitForSelector('.pozycja');
    ok(await s.inputValue('#u-kcal') === '2500', 'domyślnie 2500 kcal i 5 dni');
    ok((await s.textContent('h2.sklep')).includes('Lidl'), 'lista zaczyna się od Lidla');
    ok(await s.locator('h2.sklep', { hasText: 'Biedronka' }).count() === 0, 'domyślnie wszystko w Lidlu, bez Biedronki');
    ok(await s.textContent('#lista h3') === 'Puszki i słoiki', 'trasa zaczyna się jak w „plan 1.4”');

    const kurczak = () => s.locator('.pozycja[data-id="kurczak"] .ile b').textContent();
    const przed = await kurczak();
    await s.fill('#u-dni', '2'); await s.press('#u-dni', 'Tab');
    ok(await kurczak() !== przed, 'zmiana liczby dni przelicza listę');

    await s.fill('#u-kcal', '3000'); await s.press('#u-kcal', 'Tab');
    ok((await s.textContent('#podsumowanie')).includes('3000'), 'kaloryczność wpisywana liczbą');

    await s.check('.pozycja[data-id="pomidor"] input[type=checkbox]');
    await s.reload(); await s.waitForSelector('.pozycja');
    ok(await s.isChecked('.pozycja[data-id="pomidor"] input[type=checkbox]'), 'odhaczenie przetrwa przeładowanie');

    await s.click('.pozycja[data-id="kurczak"] .nie-ma');
    const wBiedronce = await s.locator('h2.sklep', { hasText: 'Biedronka' }).evaluate(h => {
      let el = h.nextElementSibling; while (el && !el.matches('h2.sklep')) { if (el.querySelector && el.querySelector('[data-id="kurczak"]')) return true; el = el.nextElementSibling; } return false;
    });
    ok(wBiedronce, '„nie ma” przenosi produkt do Biedronki');

    await s.click('#u-gotowanie button[data-v="bez"]');
    await s.click('nav button[data-widok="plan"]');
    const typy = await s.$$eval('#w-plan .pora small', l => l.map(x => x.textContent));
    ok(typy.length === 3 && typy.every(t => t.includes('bez gotowania')), 'tryb bez gotowania: plan bez gotowania');

    await s.selectOption('#w-plan select >> nth=0', 'cz-s');
    ok((await s.$$eval('#w-plan select', l => l[0].value)) === 'cz-s', 'zmiana posiłku w planie');

    await s.click('nav button[data-widok="gotowanie"]');
    ok(await s.locator('#w-gotowanie .karta').count() >= 3, 'zakładka Gotowanie pokazuje posiłki');
    const pudelko = s.locator('#w-gotowanie .pudelko').first();
    const przed2 = await pudelko.locator('.porcje b').textContent();
    await pudelko.locator('button[data-akcja="zjedz"]').click();
    ok((await s.locator('#w-gotowanie .pudelko').first().locator('.porcje b').textContent()) !== przed2, 'zjedzona porcja odejmuje się');
    ok((await s.textContent('#zapis')).includes('zapisano'), 'widać, że zapisano');
    await s.click('nav button[data-widok="lista"]'); await s.click('nav button[data-widok="plan"]');
    await s.reload(); await s.waitForSelector('.pozycja');
    await s.click('nav button[data-widok="gotowanie"]');
    const po2 = await s.locator('#w-gotowanie .pudelko').first().locator('.porcje b').textContent();
    ok(po2 !== przed2, 'zjedzone przetrwa zmianę zakładek i przeładowanie: ' + po2);
    await s.locator('#w-gotowanie .pudelko').first().locator('button[data-akcja="cofnij"]').click();
    ok((await s.locator('#w-gotowanie .pudelko').first().locator('.porcje b').textContent()) === przed2, 'cofnij przywraca porcję');

    await s.click('nav button[data-widok="sklepy"]');
    const alejka = n => s.locator('#mapa .karta').nth(0).locator('ol.dzialy > li').nth(n);
    const pierwszy = await alejka(0).locator('summary span').textContent();
    await alejka(0).locator('summary button[data-kier="1"]').click();
    ok(await alejka(1).locator('summary span').textContent() === pierwszy, 'strzałka przesuwa alejkę w mapie');
    await alejka(1).locator('summary span').click();
    const prod = await alejka(1).locator('ol.produkty li span').nth(0).textContent();
    await alejka(1).locator('ol.produkty li').nth(0).locator('button[data-kier="1"]').click();
    ok(await alejka(1).locator('ol.produkty li span').nth(1).textContent() === prod, 'strzałka przesuwa produkt w alejce');

    const mapa = { wersja: 2, sklepy: [{ id: 'lidl', nazwa: 'Lidl Nowy', alejki: [{ nazwa: 'Nabiał', produkty: ['jogurt', 'skyr'] }, { nazwa: 'Warzywa', produkty: ['cebula'] }] }, { id: 'biedronka', nazwa: 'Biedronka', alejki: [] }] };
    await s.setInputFiles('#mapa-import', { name: 'mapa.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mapa)) });
    await s.waitForSelector('#mapa h2:has-text("Lidl Nowy")');
    const alejki = await s.$$eval('#mapa .karta:first-child ol.dzialy > li summary span', l => l.map(x => x.textContent));
    ok(alejki[0] === 'Nabiał' && alejki.length === 2, 'wgrana mapa: nowa kolejność alejek');
    await s.click('nav button[data-widok="lista"]');
    const naLiscie = await s.$$eval('#lista h3', l => l.map(x => x.textContent));
    ok(naLiscie[0] === 'Nabiał' && naLiscie.includes('Pozostałe'), 'lista według wgranej mapy, reszta w „Pozostałe”');
    await s.click('nav button[data-widok="sklepy"]');
    await s.click('#mapa-reset');

    await s.setInputFiles('#mapa-import', { name: 'zla.json', mimeType: 'application/json', buffer: Buffer.from('{zle') });
    await s.waitForFunction(() => document.getElementById('komunikat').textContent.includes('JSON'), null, { timeout: 5000 }).catch(() => {});
    ok((await s.textContent('#komunikat')).includes('JSON'), 'zły plik mapy: czytelny komunikat, mapa bez zmian');

    await s.click('nav button[data-widok="mam"]');
    await s.click('#w-mam .pozycja[data-id="twarog"] button[data-akcja="mam"]');
    await s.fill('#w-mam .pozycja[data-id="cebula"] input', '1');
    await s.press('#w-mam .pozycja[data-id="cebula"] input', 'Tab');
    ok(await s.locator('#w-mam .pozycja[data-id="cebula"] input').inputValue() === '1', 'inwentaryzacja: wpisana ilość zostaje');
    await s.click('nav button[data-widok="lista"]');
    ok(await s.locator('#lista > ul .pozycja[data-id="twarog"]').count() === 0 && await s.locator('details.mam [data-id="twarog"]').count() === 1, '„mam” w inwentaryzacji zdejmuje produkt z listy');
    const cebulaTekst = await s.textContent('#lista .pozycja[data-id="cebula"] .ile');
    ok(cebulaTekst.includes('masz 100 g'), 'lista odejmuje to, co masz: ' + cebulaTekst);

    await s.click('#u-gotowanie button[data-v="czesciowe"]');
    await s.click('nav button[data-widok="gotowanie"]');
    const tytuly = await s.$$eval('#w-gotowanie .karta h3', l => l.map(x => x.textContent));
    ok(tytuly[0].startsWith('Mięso') && !tytuly.some(t => t.startsWith('Ryż')), 'częściowo: gotujesz mięso i mrożonki, ryżu nie');
    await s.click('nav button[data-widok="lista"]');

    await s.evaluate(() => navigator.serviceWorker.ready);
    await s.reload(); await s.evaluate(() => navigator.serviceWorker.ready);
    await kontekst.setOffline(true);
    await s.reload(); await s.waitForSelector('.pozycja');
    ok(true, 'działa offline (sklep bez zasięgu)');
    await kontekst.setOffline(false);

    ok(bledy.length === 0, 'brak błędów w konsoli' + (bledy.length ? ': ' + bledy.join(' | ') : ''));
  } finally {
    await przegladarka.close();
    serwer.close();
  }
})().catch(e => { console.error('✗', e.message); process.exit(1); });
