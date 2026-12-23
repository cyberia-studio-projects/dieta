/* testy.js – testy logiki (dane, generator, magazyn). Działają w przeglądarce
   (testy.html) i w Node (node testy/testy.js). */
(function () {
  const wNode = typeof module !== 'undefined' && typeof window === 'undefined';
  const D = wNode ? require('../js/dane.js') : window.DANE;
  const G = wNode ? require('../js/generator.js') : window.Generator;
  const M = wNode ? require('../js/magazyn.js') : window.Magazyn;
  const wyniki = [];
  const test = (nazwa, fn) => { try { fn(); wyniki.push({ nazwa, ok: true }); } catch (e) { wyniki.push({ nazwa, ok: false, blad: e.message }); } };
  const ok = (w, opis) => { if (!w) throw new Error(opis || 'oczekiwano prawdy'); };
  const blisko = (a, b, tol, opis) => ok(Math.abs(a - b) <= tol, `${opis}: ${Math.round(a)} zamiast ~${b}`);
  const U = o => Object.assign({ dni: 7, kcal: 2259, gotowanie: 'wszystko', rozpiska: 'kolejne', dzienStart: 0, zamiany: {} }, o);
  const poz = (w, id) => w.pozycje.find(p => p.id === id);

  test('każdy składnik jest w katalogu produktów, każdy dział w mapie', () => {
    for (const p of D.POSILKI) for (const s of p.skladniki) ok(D.PRODUKTY[s.produkt], `${p.id}: brak ${s.produkt}`);
    for (const [id, p] of Object.entries(D.PRODUKTY)) {
      ok(D.DZIALY[p.dzial], `${id}: nieznany dział`);
      ok(p.sklep === 'lidl', `${id}: domyślnie Lidl`);
      for (const s of D.MAPA.sklepy) ok(s.alejki.filter(a => a.produkty.includes(id)).length === 1, `${s.id}: ${id} w mapie dokładnie raz`);
    }
  });

  test('każdy dzień ma śniadanie, obiad i kolację; kcal dnia jak w PDF', () => {
    const pdf = [2259, 2248, 2311, 2292, 2234, 2232, 2317];
    for (let d = 0; d < 7; d++) {
      const p = D.POSILKI.filter(x => x.dzien === d);
      ok(p.length === 3 && G.PORY.every(pora => p.some(x => x.pora === pora)), `dzień ${d}`);
      blisko(p.reduce((a, x) => a + x.kcal, 0), pdf[d], 2, `kcal dnia ${d}`);
    }
  });

  test('tydzień bez skalowania odtwarza listę zakupów z jadłospisu', () => {
    // Skala ≈ 1 dla każdego dnia: kcal = kcal tego dnia. Średnia ok. 2270 → tolerancja ok. 3%.
    const w = G.generuj(D, U({ kcal: 2270 }));
    const oczekiwane = { kurczak: 950, pomidor: 780, oliwa: 185, banan: 600, cebula: 600, skyr: 600, ryz: 275, mixSalat: 270, indykMiel: 350, jogurt: 475 };
    for (const [id, g] of Object.entries(oczekiwane)) blisko(poz(w, id).gramy, g, g * 0.04, id);
  });

  test('zaokrąglanie: mała nadwyżka nie wymusza kolejnego opakowania', () => {
    ok(G.zaokraglij(1.1) === 1); ok(G.zaokraglij(1.2) === 2); ok(G.zaokraglij(0.3) === 1); ok(G.zaokraglij(2) === 2); ok(G.zaokraglij(0) === 0);
  });

  test('ekonomia: pół opakowania przez 2 dni = 1 opakowanie', () => {
    const w = G.generuj(D, U({ dni: 2, rozpiska: 'jeden', dzienStart: 3, kcal: 2292 }));
    ok(poz(w, 'maliny').ilosc === 1, 'maliny');
    ok(poz(w, 'banan').ilosc === 2, 'banany');
  });

  test('zioła: zawsze jeden pęczek / doniczka', () => {
    const w = G.generuj(D, U({ dni: 7, rozpiska: 'jeden', dzienStart: 0, kcal: 3000 }));
    ok(poz(w, 'kolendra').ilosc === 1);
  });

  test('tryby gotowania: bez → nic do gotowania; częściowo → tylko mięso/ryby i mrożonki', () => {
    for (const [tryb, wolno] of [['bez', []], ['czesciowe', ['mieso', 'warzywa']]]) {
      for (let d = 0; d < 7; d++) {
        const w = G.generuj(D, U({ gotowanie: tryb, rozpiska: 'jeden', dzienStart: d, dni: 3 }));
        for (const p of w.pozycje) {
          const t = D.PRODUKTY[p.id].gotuj;
          ok(!t || wolno.includes(t), `${tryb}, dzień ${d}: ${p.id} wymaga gotowania (${t})`);
        }
        for (const dz of w.dni) ok(new Set(dz.posilki.map(x => x.posilek.id)).size === 3, `${tryb}, dzień ${d}: powtórzony posiłek`);
      }
    }
  });

  test('częściowo: posiłek z kurczakiem zostaje, ziemniaki → pieczywo chrupkie wg wymienników', () => {
    const w = G.generuj(D, U({ gotowanie: 'czesciowe', rozpiska: 'jeden', dzienStart: 0, dni: 1, kcal: 2259 }));
    ok(w.dni[0].posilki[1].posilek.id === 'pn-o' && !w.dni[0].posilki[1].zastapiony, 'obiad zostaje');
    ok(w.dni[0].posilki[1].zamiany.some(z => z.z === 'ziemniaki' && z.na === 'chrupkie'), 'ziemniaki zamienione');
    ok(!poz(w, 'ziemniaki') && poz(w, 'kurczak') && poz(w, 'trio'), 'kurczak i mrożonki zostają');
    // 300 g ziemniaków = 60 g chrupkiego, 100 g komosy = 80 g, 75 g ryżu = 60 g → 200 g
    blisko(poz(w, 'chrupkie').gramy, 200, 1, 'chrupkie');
  });

  test('gotowanie raz na wszystkie dni: kolejność mięso → warzywa → reszta, sumy na N dni', () => {
    const w = G.generuj(D, U({ rozpiska: 'jeden', dzienStart: 0, dni: 5, kcal: 2259 }));
    ok(w.doGotowania.map(g => g.typ).join() === 'mieso,warzywa,inne', 'kolejność');
    blisko(w.doGotowania[0].produkty.find(p => p.id === 'kurczak').gramy, 1750, 1, 'kurczak na 5 dni');
    ok(G.generuj(D, U({ gotowanie: 'bez' })).doGotowania.length === 0, 'bez gotowania – pusto');
  });

  test('inwentaryzacja: to, co masz, odejmuje się od zakupów', () => {
    const u = U({ rozpiska: 'jeden', dzienStart: 0, dni: 5, kcal: 2259 });
    const bez = G.generuj(D, u);
    const z = G.generuj(D, u, null, { cebula: 300, oliwa: 'wszystko', kurczak: 1750, sol: 0 });
    ok(poz(z, 'cebula').ilosc === poz(bez, 'cebula').ilosc - 3, 'cebula');
    ok(poz(z, 'oliwa').wDomu && poz(z, 'kurczak').wDomu, 'mam wszystko');
    ok(poz(bez, 'kumin') ? poz(bez, 'kumin').wDomu : true, 'przyprawy domyślnie w domu');
    const sklepy = G.naSklepy(z.pozycje, D.MAPA);
    ok(!sklepy.sklepy.some(s => s.alejki.some(a => a.poz.some(p => p.id === 'oliwa'))), 'oliwy nie ma na liście');
  });

  test('kaloryczność skaluje porcje', () => {
    const a = G.generuj(D, U({ dni: 1, rozpiska: 'jeden', kcal: 2259 }));
    const b = G.generuj(D, U({ dni: 1, rozpiska: 'jeden', kcal: 2500 }));
    blisko(poz(b, 'kurczak').gramy / poz(a, 'kurczak').gramy, 2500 / 2259, 0.01, 'skala');
  });

  test('limit: max 2 skyry dziennie także po skalowaniu', () => {
    const w = G.generuj(D, U({ dni: 5, rozpiska: 'jeden', dzienStart: 5, kcal: 2800 }));
    blisko(poz(w, 'skyr').gramy, 1500, 0.5, 'skyr');
    ok(poz(w, 'skyr').ilosc === 10);
  });

  test('limit: max 50 g płatków owsianych na posiłek', () => {
    const w = G.generuj(D, U({ dni: 1, rozpiska: 'jeden', dzienStart: 3, kcal: 2500 }));
    blisko(poz(w, 'platkiOws').gramy, 50, 0.01, 'płatki');
  });

  test('ręczna zamiana posiłku działa, a niedozwolona w trybie jest zastępowana', () => {
    const w = G.generuj(D, U({ dni: 1, rozpiska: 'jeden', zamiany: { '0-kolacja': 'wt-k' } }));
    ok(w.dni[0].posilki[2].posilek.id === 'wt-k' && w.dni[0].posilki[2].recznie);
    const w2 = G.generuj(D, U({ dni: 1, rozpiska: 'jeden', gotowanie: 'bez', zamiany: { '0-kolacja': 'cz-o' } }));
    ok(G.wymaga(D, w2.dni[0].posilki[2].posilek).every(t => t === 'inne') && w2.dni[0].posilki[2].zastapiony);
  });

  test('bolognese z 2 porcji: wtorek + środa = cały przepis', () => {
    const w = G.generuj(D, U({ dni: 2, dzienStart: 1, kcal: 2280 }));
    blisko(poz(w, 'passata').gramy, 700, 20, 'passata');
    ok(poz(w, 'passata').ilosc === 1);
  });

  test('sklepy: wszystko w Lidlu w kolejności z „plan 1.4”, Biedronka tylko przez „nie ma” albo na stałe', () => {
    const w = G.generuj(D, U({ dni: 7, rozpiska: 'kolejne' }));
    const r = G.naSklepy(w.pozycje, D.MAPA);
    ok(r.sklepy[1].alejki.length === 0, 'Biedronka pusta bez „nie ma”');
    const lidl = r.sklepy[0].alejki;
    ok(lidl[0].nazwa === 'Puszki i słoiki' && lidl[1].nazwa === 'Warzywa i owoce', 'kolejność alejek');
    const warzywa = lidl[1].poz.map(p => p.id);
    ok(warzywa.indexOf('banan') < warzywa.indexOf('pomidor') && warzywa.indexOf('pomidor') < warzywa.indexOf('cebula') && warzywa.indexOf('cebula') < warzywa.indexOf('ziemniaki'), 'kolejność produktów w alejce: ' + warzywa.join());
    ok(lidl[lidl.length - 1].poz.some(p => p.id === 'oliwa'), 'oliwa (dawna „Biedra”) na końcu trasy po Lidlu');
    const r2 = G.naSklepy(w.pozycje, D.MAPA, { pomidor: 'biedronka' }, { kurczak: true });
    const wB = id => r2.sklepy[1].alejki.some(a => a.poz.some(p => p.id === id));
    ok(wB('kurczak') && wB('pomidor') && !wB('oliwa'), 'w Biedronce tylko „nie ma” i stałe przypisanie');
    ok(r2.sklepy[1].alejki.flatMap(a => a.poz).find(p => p.id === 'kurczak').przeniesiony, 'oznaczony jako przeniesiony');
  });

  test('mapa bez jakiegoś produktu: produkt ląduje w „Pozostałe” na końcu', () => {
    const w = G.generuj(D, U({ dni: 1, rozpiska: 'jeden' }));
    const mapa = { wersja: 2, sklepy: [{ id: 'lidl', nazwa: 'Lidl', alejki: [{ nazwa: 'Nabiał', produkty: ['jogurt'] }] }] };
    const r = G.naSklepy(w.pozycje, mapa);
    ok(r.sklepy[0].alejki[0].nazwa === 'Nabiał' && r.sklepy[0].alejki[1].nazwa === 'Pozostałe', 'Pozostałe');
    ok(r.sklepy[0].alejki.flatMap(a => a.poz).length === w.pozycje.filter(p => !p.wDomu).length, 'nic nie zginęło');
  });

  test('magazyn: śmieci → ustawienia domyślne, wartości przycięte', () => {
    ok(M.napraw(null).ustawienia.kcal === 2500);
    const s = M.napraw({ ustawienia: { dni: 99, kcal: 'x', gotowanie: 'hm' }, kupione: [1], mapa: { sklepy: 'nie' } });
    ok(s.ustawienia.dni === 14 && s.ustawienia.kcal === 2500 && s.ustawienia.gotowanie === 'wszystko');
    ok(!Array.isArray(s.kupione) && s.mapa === null);
    const st = M.napraw({ mam: { oliwa: true, sol: false }, zapasy: { cebula: '200', zle: -5, x: 'abc' } });
    ok(st.zapasy.oliwa === 'wszystko' && st.zapasy.sol === 0 && st.zapasy.cebula === 200 && !('zle' in st.zapasy) && !('x' in st.zapasy), 'zapasy');
    ok(M.poprawnaMapa(D.MAPA));
    const zj = M.napraw({ zjedzone: { 'wt-s': 1, zle: -1, x: 'a', y: 1.5 } }).zjedzone;
    ok(zj['wt-s'] === 1 && Object.keys(zj).length === 1, 'zjedzone');
    // Zapis z wersji sprzed „zjedzonych” – nic nie ginie.
    const stary = { ustawienia: { dni: 4, kcal: 2600, gotowanie: 'czesciowe', rozpiska: 'jeden', dzienStart: 1, zamiany: { '1-kolacja': 'sr-k' } }, kupione: { pomidor: true }, nieMa: { dorsz: true }, zapasy: { cebula: 200, oliwa: 'wszystko' }, sklepProduktu: {}, produktyZmiany: { skyr: { opak: 140 } }, mapa: null };
    const po = M.napraw(JSON.parse(JSON.stringify(stary)));
    for (const k of Object.keys(stary)) ok(JSON.stringify(po[k]) === JSON.stringify(stary[k]), `stary zapis: ${k} zachowane`);
    ok(!M.poprawnaMapa({ wersja: 1, sklepy: [{ id: 'lidl', nazwa: 'Lidl', dzialy: ['nabial'] }] }), 'stara mapa odrzucona');
  });

  const zle = wyniki.filter(w => !w.ok);
  const podsumowanie = { ok: wyniki.length - zle.length, zle: zle.length };
  if (wNode) {
    console.log(`Testy: ${podsumowanie.ok} OK, ${podsumowanie.zle} błędów`);
    zle.forEach(z => console.log('✗', z.nazwa, '–', z.blad));
    process.exitCode = zle.length ? 1 : 0;
  } else {
    document.getElementById('wyniki').innerHTML = wyniki.map(w => `<li class="${w.ok ? 'ok' : 'zle'}">${w.ok ? '✓' : '✗'} ${w.nazwa}${w.ok ? '' : ' – ' + w.blad}</li>`).join('');
    window.WYNIK_TESTOW = podsumowanie;
  }
})();
