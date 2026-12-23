/* magazyn.js – zapis stanu w przeglądarce (localStorage, klucz „dieta.v1”).
   Nic nie wychodzi poza to urządzenie. Uszkodzony zapis nie blokuje startu:
   odkładamy go pod „dieta.v1.uszkodzone” i startujemy od ustawień domyślnych. */
(function () {
  const KLUCZ = 'dieta.v1';

  function domyslny() {
    return {
      ustawienia: { dni: 5, kcal: 2500, gotowanie: 'wszystko', rozpiska: 'jeden', dzienStart: 0, zamiany: {} },
      kupione: {},        // produkt → true (odhaczone na tych zakupach)
      zjedzone: {},       // id posiłku → ile porcji już zjedzonych (z tych zakupów)
      nieMa: {},          // produkt → true (nie było w Lidlu, szukam w Biedronce)
      zapasy: {},         // produkt → gramy albo 'wszystko' (inwentaryzacja: co już mam w domu)
      sklepProduktu: {},  // produkt → id sklepu (stałe przypisanie)
      produktyZmiany: {}, // produkt → { opak, szt }
      mapa: null,         // null = mapa domyślna z dane.js
    };
  }

  function napraw(s) {
    const d = domyslny();
    if (!s || typeof s !== 'object') return d;
    const obiekt = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
    const u = Object.assign({}, d.ustawienia, obiekt(s.ustawienia));
    u.dni = ogranicz(parseInt(u.dni, 10), 1, 14, 5);
    u.kcal = ogranicz(parseInt(u.kcal, 10), 1000, 5000, 2500);
    if (!['wszystko', 'czesciowe', 'bez'].includes(u.gotowanie)) u.gotowanie = 'wszystko';
    if (!['jeden', 'kolejne'].includes(u.rozpiska)) u.rozpiska = 'jeden';
    u.dzienStart = ogranicz(parseInt(u.dzienStart, 10), 0, 6, 0);
    u.zamiany = obiekt(u.zamiany);
    return {
      ustawienia: u,
      kupione: obiekt(s.kupione), nieMa: obiekt(s.nieMa), zapasy: zapasy(s), zjedzone: liczby(s.zjedzone),
      sklepProduktu: obiekt(s.sklepProduktu), produktyZmiany: obiekt(s.produktyZmiany),
      mapa: poprawnaMapa(s.mapa) ? s.mapa : null,
    };
  }

  function liczby(z) {
    const wynik = {};
    if (z && typeof z === 'object' && !Array.isArray(z)) for (const [id, v] of Object.entries(z)) if (Number.isInteger(v) && v > 0 && v < 100) wynik[id] = v;
    return wynik;
  }

  function zapasy(s) {
    const wynik = {};
    const z = s.zapasy && typeof s.zapasy === 'object' ? s.zapasy : {};
    for (const [id, v] of Object.entries(z)) {
      if (v === 'wszystko') wynik[id] = v;
      else if (Number.isFinite(+v) && +v >= 0) wynik[id] = +v;
    }
    // Starszy zapis: mam = { produkt: true/false }.
    if (s.mam && typeof s.mam === 'object') for (const [id, v] of Object.entries(s.mam)) if (!(id in wynik)) wynik[id] = v ? 'wszystko' : 0;
    return wynik;
  }

  function ogranicz(x, min, max, dom) { return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : dom; }

  /* Mapa (wersja 2): { wersja: 2, sklepy: [{ id, nazwa, alejki: [{ nazwa, produkty: [id…] }] }] }.
     Starsza mapa (wersja 1, same działy) jest pomijana – wraca mapa startowa. */
  function poprawnaMapa(m) {
    return !!m && m.wersja === 2 && Array.isArray(m.sklepy) && m.sklepy.length >= 1 && m.sklepy.length <= 5 &&
      m.sklepy.every(s => s && typeof s.id === 'string' && typeof s.nazwa === 'string' && Array.isArray(s.alejki) &&
        s.alejki.every(a => a && typeof a.nazwa === 'string' && Array.isArray(a.produkty) && a.produkty.every(p => typeof p === 'string')));
  }

  function wczytaj() {
    let surowe = null;
    try { surowe = localStorage.getItem(KLUCZ); } catch { return domyslny(); }
    if (!surowe) return domyslny();
    try { return napraw(JSON.parse(surowe)); } catch {
      try { localStorage.setItem(KLUCZ + '.uszkodzone', surowe); } catch { /* trudno */ }
      return domyslny();
    }
  }

  function zapisz(stan) {
    try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); return true; } catch { return false; }
  }

  const API = { wczytaj, zapisz, napraw, domyslny, poprawnaMapa, KLUCZ };
  if (typeof module !== 'undefined') module.exports = API; else window.Magazyn = API;
})();
