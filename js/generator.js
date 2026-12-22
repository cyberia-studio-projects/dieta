/* generator.js – z ustawień robi plan posiłków i listę zakupów.
   Czyste funkcje (bez DOM), żeby dało się je testować.

   Ustawienia:
     dni        – na ile dni zakupy (1–14)
     kcal       – ile kcal dziennie (porcje skalowane względem dnia z jadłospisu)
     gotowanie  – 'wszystko' | 'czesciowe' (gotujesz mięso/ryby i mrożonki) | 'bez'
     rozpiska   – 'jeden' (jeden dzień jadłospisu × N, Twój system) | 'kolejne' (kolejne dni)
     dzienStart – 0–6 (poniedziałek–niedziela z jadłospisu)
     zamiany    – { 'dzien-pora': idPosilku } – Twoje ręczne wybory posiłków
   Zapasy (inwentaryzacja): { produkt: gramy | 'wszystko' } – to, co już masz w domu. */
(function () {
  const PORY = ['sniadanie', 'obiad', 'kolacja'];
  // Ułamek sztuki/opakowania, który pomijamy („nie przejmuj się, jeśli produkt nie waży idealnie tyle”).
  const TOLERANCJA = 0.15;

  function zaokraglij(x) {
    if (x <= 0) return 0;
    const cale = Math.floor(x);
    if (cale >= 1 && x - cale <= TOLERANCJA) return cale;
    return Math.ceil(x - 1e-9);
  }

  const gotuje = (dane, u) => (dane.TRYBY[u.gotowanie] || dane.TRYBY.wszystko).gotuje;

  // Czego posiłek wymaga do gotowania (zbiór: mieso / warzywa / inne).
  function wymaga(dane, posilek, produkty) {
    return [...new Set(posilek.skladniki.map(s => (produkty || dane.PRODUKTY)[s.produkt].gotuj).filter(Boolean))];
  }

  /* Posiłek pasuje do trybu, jeśli wszystko, czego wymaga, gotujesz – albo da się to
     zamienić na zamiennik bez gotowania (ryż, kasze, ziemniaki…). Mięsa i mrożonek nie zamieniamy. */
  function pasuje(dane, posilek, u, produkty) {
    const g = gotuje(dane, u);
    return wymaga(dane, posilek, produkty).every(t => g.includes(t) || t === 'inne');
  }

  // Składniki po zamianach tego, czego nie gotujesz.
  function skladnikiPoZamianach(dane, posilek, u, produkty) {
    const g = gotuje(dane, u);
    const P = produkty || dane.PRODUKTY;
    return posilek.skladniki.map(s => {
      const z = dane.ZAMIENNIKI[s.produkt];
      if (P[s.produkt].gotuj && !g.includes(P[s.produkt].gotuj) && z) return { produkt: z.na, g: s.g * z.razy, zamiast: s.produkt };
      return s;
    });
  }

  function gramyPosilku(posilek, produkt) {
    return posilek.skladniki.filter(s => s.produkt === produkt).reduce((a, s) => a + s.g, 0);
  }

  function wybierzPosilki(dane, u, produkty) {
    const ok = p => pasuje(dane, p, u, produkty);
    const zId = id => dane.POSILKI.find(p => p.id === id);
    const dni = [];
    for (let i = 0; i < u.dni; i++) {
      const dzien = u.rozpiska === 'kolejne' ? (u.dzienStart + i) % 7 : u.dzienStart;
      // Najpierw posiłki pasujące do trybu, potem zastępstwa – żeby zastępstwo nie zabrało posiłku, który i tak jest tego dnia.
      const wybrane = PORY.map(pora => {
        const bazowy = dane.POSILKI.find(p => p.dzien === dzien && p.pora === pora);
        const recznie = u.zamiany && u.zamiany[`${dzien}-${pora}`];
        const posilek = (recznie && zId(recznie)) || bazowy;
        return { pora, posilek, zastapiony: false, recznie: !!recznie };
      });
      const pasujace = wybrane.filter(w => ok(w.posilek));
      for (const w of wybrane) {
        if (ok(w.posilek)) continue;
        w.posilek = zastepstwo(w.posilek, w.pora, pasujace, dane.POSILKI.filter(ok));
        w.zastapiony = true; w.recznie = false;
        pasujace.push(w);
      }
      dni.push({ dzien, posilki: wybrane });
    }
    return dni;
  }

  // Najbliższy kaloriami pasujący posiłek: najpierw ta sama pora, bez powtórek w ciągu dnia,
  // bez przekroczenia 2 skyrów dziennie.
  function zastepstwo(oryginal, pora, juzWDniu, dozwolone) {
    const uzyte = new Set(juzWDniu.map(w => w.posilek.jakPosilek || w.posilek.id));
    const skyrDnia = juzWDniu.reduce((a, w) => a + gramyPosilku(w.posilek, 'skyr'), 0);
    const kandydaci = dozwolone.filter(p => !p.jakPosilek && !uzyte.has(p.id));
    const ocena = p => Math.abs(p.kcal - oryginal.kcal)
      + (p.pora === pora ? 0 : 1000)
      + (skyrDnia + gramyPosilku(p, 'skyr') > 300 ? 5000 : 0)
      + (p.dzien === oryginal.dzien ? 0 : 1);
    return kandydaci.sort((a, b) => ocena(a) - ocena(b))[0] || oryginal;
  }

  function generuj(dane, u, produkty, zapasy) {
    produkty = produkty || dane.PRODUKTY;
    zapasy = zapasy || {};
    const dni = wybierzPosilki(dane, u, produkty);
    const suma = {};      // produkt → gramy
    const uzycie = {};    // produkt → [{ dzien, posilek, g }]
    const limit = id => dane.LIMITY.find(l => l.produkt === id) || {};
    const posilki = {};   // id posiłku → { posilek, porcje, skladniki: { produkt: g }, zamiany: [] }

    dni.forEach((d, i) => {
      const kcalDnia = d.posilki.reduce((a, w) => a + w.posilek.kcal, 0);
      d.skala = u.kcal / kcalDnia;
      d.kcalBazowe = kcalDnia;
      const dzienne = {};
      for (const w of d.posilki) {
        const sk = skladnikiPoZamianach(dane, w.posilek, u, produkty);
        w.zamiany = sk.filter(s => s.zamiast).map(s => ({ z: s.zamiast, na: s.produkt }));
        const g = posilki[w.posilek.id] || (posilki[w.posilek.id] = { posilek: w.posilek, porcje: 0, skladniki: {}, zamiany: w.zamiany });
        g.porcje++;
        for (const s of sk) {
          let gramy = s.g * d.skala;
          const l = limit(s.produkt);
          if (l.naPosilek && gramy > l.naPosilek) gramy = l.naPosilek;
          dzienne[s.produkt] = (dzienne[s.produkt] || 0) + gramy;
          suma[s.produkt] = (suma[s.produkt] || 0) + gramy;
          g.skladniki[s.produkt] = (g.skladniki[s.produkt] || 0) + gramy;
          (uzycie[s.produkt] || (uzycie[s.produkt] = [])).push({ dzien: i, posilek: w.posilek.nazwa, g: gramy });
        }
      }
      // Limit dzienny (skyr): przytnij nadwyżkę ze skalowania.
      for (const l of dane.LIMITY) {
        if (l.naDzien && dzienne[l.produkt] > l.naDzien) {
          suma[l.produkt] -= dzienne[l.produkt] - l.naDzien;
          dzienne[l.produkt] = l.naDzien;
        }
      }
    });

    const pozycje = Object.keys(suma).map(id => pozycja(id, produkty[id], suma[id], uzycie[id], zapasy[id]));
    // Gotowanie raz na wszystkie dni: sumy tego, co gotujesz, w kolejności: mięso → warzywa → reszta.
    const g = gotuje(dane, u);
    const doGotowania = ['mieso', 'warzywa', 'inne'].filter(t => g.includes(t)).map(t => ({
      typ: t, nazwa: dane.GOTUJ_NAZWY[t],
      produkty: Object.keys(suma).filter(id => produkty[id].gotuj === t).map(id => ({ id, nazwa: produkty[id].nazwa, gramy: suma[id] })),
    })).filter(x => x.produkty.length);
    return { dni, pozycje, posilki: Object.values(posilki), doGotowania };
  }

  function pozycja(id, p, gramy, uzycie, zapas) {
    const mam = zapas === 'wszystko' || (zapas === undefined && p.spizarnia) ? Infinity : Math.max(0, +zapas || 0);
    const kupic = Math.max(0, gramy - mam);
    const wynik = { id, nazwa: p.nazwa, dzial: p.dzial, sklep: p.sklep, gramy, uzycie, mam: Math.min(mam, gramy), kupic };
    wynik.potrzeba = `potrzeba ${fmtG(gramy)}` + (mam > 0 && kupic > 0 ? `, masz ${fmtG(mam)}` : '');
    // Mała resztka (do 15% sztuki/opakowania) nie wysyła do sklepu.
    const jednostka = p.szt || (p.jedno ? Infinity : p.opak) || 50;
    wynik.wDomu = kupic <= 0 || (mam > 0 && kupic / jednostka <= TOLERANCJA);
    if (wynik.wDomu) return Object.assign(wynik, { ilosc: 0, opis: 'masz w domu', zapas: 0 });
    if (p.szt) {
      const ile = Math.max(1, zaokraglij(kupic / p.szt));
      Object.assign(wynik, { ilosc: ile, jednostka: 'szt.', opis: `${ile} szt.`, zapas: ile * p.szt - kupic });
    } else if (p.jedno) {
      Object.assign(wynik, { ilosc: 1, jednostka: p.opakNazwa, opis: `1 × ${p.opakNazwa}`, zapas: 0 });
    } else if (p.opak) {
      const ile = Math.max(1, zaokraglij(kupic / p.opak));
      Object.assign(wynik, { ilosc: ile, jednostka: p.opakNazwa, opis: `${ile} × ${p.opakNazwa} (${fmtG(p.opak)})`, zapas: ile * p.opak - kupic });
    } else {
      const g = Math.ceil(kupic / 50) * 50;
      Object.assign(wynik, { ilosc: g, jednostka: 'g', opis: `ok. ${fmtG(g)}`, zapas: 0, naWage: true });
    }
    return wynik;
  }

  function fmtG(g) {
    if (!Number.isFinite(g)) return 'wszystko';
    if (g >= 1000) return (Math.round(g / 100) / 10).toString().replace('.', ',') + ' kg';
    if (g < 10) return (Math.round(g * 10) / 10).toString().replace('.', ',') + ' g';
    return Math.round(g) + ' g';
  }

  /* Lista podzielona na sklepy, w kolejności alejek i produktów z mapy (pozycje „masz w domu” pomijamy).
     Domyślnie wszystko w pierwszym sklepie (Lidl). sklepProduktu – Twoje stałe przypisania
     ({ produkt: 'biedronka' }), nieMa – produkty oznaczone „nie ma” w pierwszym sklepie na tych zakupach. */
  function naSklepy(pozycje, mapa, sklepProduktu, nieMa) {
    sklepProduktu = sklepProduktu || {}; nieMa = nieMa || {};
    const pierwszy = mapa.sklepy[0].id, drugi = mapa.sklepy[1] && mapa.sklepy[1].id;
    const sklepy = mapa.sklepy.map(s => ({ id: s.id, nazwa: s.nazwa, alejki: s.alejki.map((a, i) => ({ nazwa: a.nazwa, kol: i, produkty: a.produkty, poz: [] })) }));
    for (const p of pozycje) {
      if (p.wDomu) continue;
      const domyslny = mapa.sklepy.some(s => s.id === sklepProduktu[p.id]) ? sklepProduktu[p.id] : pierwszy;
      const sklep = domyslny === pierwszy && nieMa[p.id] && drugi ? drugi : domyslny;
      const s = sklepy.find(x => x.id === sklep);
      let a = s.alejki.find(x => x.produkty.includes(p.id));
      if (!a) {
        a = s.alejki.find(x => x.pozostale);
        if (!a) { a = { nazwa: 'Pozostałe', kol: 999, produkty: [], poz: [], pozostale: true }; s.alejki.push(a); }
      }
      a.poz.push(Object.assign({}, p, { przeniesiony: sklep !== domyslny }));
    }
    for (const s of sklepy) {
      s.alejki = s.alejki.filter(a => a.poz.length);
      for (const a of s.alejki) {
        const idx = id => { const i = a.produkty.indexOf(id); return i < 0 ? 999 : i; };
        a.poz.sort((x, y) => idx(x.id) - idx(y.id) || x.nazwa.localeCompare(y.nazwa, 'pl'));
      }
    }
    return { sklepy };
  }

  const API = { generuj, naSklepy, zaokraglij, fmtG, wybierzPosilki, pasuje, wymaga, PORY };
  if (typeof module !== 'undefined') module.exports = API; else window.Generator = API;
})();
