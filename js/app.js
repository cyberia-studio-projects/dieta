/* app.js – interfejs: ustawienia, lista zakupów, plan, gotowanie, mapa sklepów. */
(function () {
  const WERSJA_APLIKACJI = 'dieta-v3';
  const D = window.DANE, G = window.Generator, M = window.Magazyn;
  let stan = M.wczytaj();
  let wynik = null;
  let widok = 'lista';

  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mapa = () => stan.mapa || D.MAPA;
  const fmtG = G.fmtG;

  function produkty() {
    const wynik = {};
    for (const [id, p] of Object.entries(D.PRODUKTY)) {
      const z = stan.produktyZmiany[id] || {};
      wynik[id] = Object.assign({}, p, z.opak ? { opak: z.opak } : {}, z.szt ? { szt: z.szt } : {});
    }
    return wynik;
  }

  function zapisz() {
    const ok = M.zapisz(stan);
    if (!ok) pokaz('Nie udało się zapisać w przeglądarce (brak miejsca?).');
    const z = $('#zapis');
    z.textContent = ok ? `✓ zapisano ${new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}` : '⚠ nie zapisano';
    z.classList.toggle('blad', !ok);
  }

  function pokaz(tekst) {
    const k = $('#komunikat');
    k.textContent = tekst; k.hidden = false;
    clearTimeout(pokaz.t); pokaz.t = setTimeout(() => { k.hidden = true; }, 3500);
  }

  // ---------- Ustawienia ----------
  function rysujUstawienia() {
    const u = stan.ustawienia;
    $('#u-dni').value = u.dni;
    $('#u-kcal').value = u.kcal;
    $('#u-rozpiska').value = u.rozpiska;
    $('#u-dzien').innerHTML = D.DNI.map((d, i) => `<option value="${i}">${esc(d)}</option>`).join('');
    $('#u-dzien').value = u.dzienStart;
    $('#u-dzien-etykieta').textContent = u.rozpiska === 'jeden' ? 'Dzień z jadłospisu' : 'Zacznij od';
    for (const b of document.querySelectorAll('#u-gotowanie button')) b.classList.toggle('aktywny', b.dataset.v === u.gotowanie);
  }

  function zmienUstawienie(klucz, wartosc) {
    stan.ustawienia[klucz] = wartosc;
    stan = M.napraw(stan);
    zapisz();
    odswiez();
  }

  // ---------- Lista ----------
  function rysujListe() {
    const { sklepy } = G.naSklepy(wynik.pozycje, mapa(), stan.sklepProduktu, stan.nieMa);
    const pierwszy = mapa().sklepy[0].id;
    let html = '';
    for (const s of sklepy) {
      const wszystkie = s.alejki.flatMap(a => a.poz);
      if (!wszystkie.length) continue;
      const zrobione = wszystkie.filter(p => stan.kupione[p.id]).length;
      html += `<h2 class="sklep">${esc(s.nazwa)} <small>${zrobione}/${wszystkie.length}</small></h2>`;
      for (const a of s.alejki) {
        html += `<h3>${esc(a.nazwa)}</h3><ul class="pozycje">`;
        for (const p of a.poz) html += pozycjaHtml(p, s.id === pierwszy);
        html += '</ul>';
      }
    }
    const mam = wynik.pozycje.filter(p => p.wDomu);
    if (mam.length) {
      html += `<details class="mam"><summary>Masz w domu (${mam.length}) – zmienisz w zakładce „Mam”</summary><ul class="pozycje">`;
      for (const p of mam) html += `<li class="pozycja w-domu" data-id="${esc(p.id)}"><button class="opis" data-akcja="szczegoly"><span class="nazwa">${esc(p.nazwa)}</span><span class="ile"><small>potrzeba ${esc(fmtG(p.gramy))}</small></span></button></li>`;
      html += '</ul></details>';
    }
    $('#lista').innerHTML = html;
  }

  function pozycjaHtml(p, wPierwszym) {
    const kupione = !!stan.kupione[p.id];
    const zapas = p.zapas > 0.5 && !p.naWage ? ` · zostanie ${fmtG(p.zapas)}` : '';
    const nieMa = wPierwszym ? `<button class="nie-ma" data-akcja="nie-ma" title="Nie ma w tym sklepie – szukaj w następnym">nie ma</button>`
      : (p.przeniesiony ? `<button class="nie-ma" data-akcja="wroc" title="Jednak kupię w pierwszym sklepie">↩</button>` : '');
    return `<li class="pozycja${kupione ? ' kupione' : ''}" data-id="${esc(p.id)}">
      <label class="znacznik"><input type="checkbox" data-akcja="kup"${kupione ? ' checked' : ''}></label>
      <button class="opis" data-akcja="szczegoly"><span class="nazwa">${esc(p.nazwa)}</span>
        <span class="ile"><b>${esc(p.opis)}</b> <small>${esc(p.potrzeba)}${esc(zapas)}</small></span></button>
      ${nieMa}</li>`;
  }

  function rysujOstrzezenia() {
    const u = stan.ustawienia;
    const lista = [];
    const posilki = wynik.dni.flatMap(d => d.posilki);
    const zastapione = posilki.filter(w => w.zastapiony).length;
    const zZamiana = posilki.filter(w => w.zamiany.length).length;
    if (zastapione) lista.push(`${zastapione} posiłków z mięsem/mrożonkami zamieniłem na takie bez gotowania.`);
    if (zZamiana) lista.push(`W ${zZamiana} posiłkach ryż/kasze/ziemniaki itp. zamieniłem na zamienniki bez gotowania (np. pieczywo chrupkie).`);
    if (lista.length) lista.push('Szczegóły w zakładce Plan.');
    $('#ostrzezenia').innerHTML = lista.length ? `<p class="uwaga">${lista.map(esc).join(' ')}</p>` : '';
    const kcalBaz = Math.round(wynik.dni.reduce((a, d) => a + d.kcalBazowe, 0) / wynik.dni.length);
    $('#podsumowanie').textContent = `${u.dni} ${u.dni === 1 ? 'dzień' : 'dni'} · ${u.kcal} kcal/dzień (jadłospis ma ok. ${kcalBaz}, porcje × ${(u.kcal / kcalBaz).toFixed(2).replace('.', ',')}) · gotujesz: ${gotujeOpis()} · max 2 skyry i 50 g płatków pilnowane`;
  }

  const gotujeOpis = () => {
    const g = D.TRYBY[stan.ustawienia.gotowanie].gotuje;
    return g.length ? g.map(t => D.GOTUJ_NAZWY[t].toLowerCase()).join('; ') : 'nic';
  };

  // ---------- Szczegóły produktu ----------
  function szczegoly(id) {
    const p = wynik.pozycje.find(x => x.id === id);
    const baza = produkty()[id];
    const dlg = $('#produkt');
    const sklepy = mapa().sklepy;
    const sklepTeraz = stan.sklepProduktu[id] || sklepy[0].id;
    dlg.innerHTML = `<form method="dialog" class="szczegoly">
      <h2>${esc(baza.nazwa)}</h2>
      <p><b>${esc(p.opis)}</b> – ${esc(p.potrzeba)} na ${stan.ustawienia.dni} dni.</p>
      <h3>Gdzie zjesz</h3>
      <ul>${p.uzycie.map(x => `<li>Dzień ${x.dzien + 1}: ${esc(x.posilek)} – ${esc(fmtG(x.g))}</li>`).join('')}</ul>
      <h3>Jak kupujesz</h3>
      ${baza.szt ? `<label>Waga 1 sztuki (g) <input name="szt" type="number" min="1" value="${baza.szt}"></label>`
        : baza.opak ? `<label>Opakowanie (g) <input name="opak" type="number" min="1" value="${baza.opak}"></label>`
        : '<p class="drobne">Kupujesz na wagę.</p>'}
      <label>Sklep (na stałe) <select name="sklep">${sklepy.map(s => `<option value="${esc(s.id)}"${s.id === sklepTeraz ? ' selected' : ''}>${esc(s.nazwa)}</option>`).join('')}</select></label>
      <div class="akcje"><button value="zapisz" class="glowny">Zapisz</button><button value="anuluj">Anuluj</button></div>
    </form>`;
    dlg.onclose = () => {
      if (dlg.returnValue !== 'zapisz') return;
      const f = dlg.querySelector('form');
      const z = Object.assign({}, stan.produktyZmiany[id]);
      if (f.szt && +f.szt.value > 0) z.szt = +f.szt.value;
      if (f.opak && +f.opak.value > 0) z.opak = +f.opak.value;
      stan.produktyZmiany[id] = z;
      if (f.sklep.value === sklepy[0].id) delete stan.sklepProduktu[id]; else stan.sklepProduktu[id] = f.sklep.value;
      delete stan.nieMa[id];
      zapisz(); odswiez();
    };
    dlg.showModal();
  }

  // ---------- Inwentaryzacja („Mam w domu”) ----------
  function rysujInwentaryzacje() {
    const P = produkty();
    // Ta sama kolejność co trasa po pierwszym sklepie (wszystkie produkty, także te „w domu”).
    const { sklepy } = G.naSklepy(wynik.pozycje.map(p => Object.assign({}, p, { wDomu: false })), { sklepy: [mapa().sklepy[0]] });
    let html = `<p class="drobne">Przed wyjściem do sklepu: wpisz, ile już masz, albo kliknij „mam”. Lista zakupów od razu odejmie to, co masz.</p>`;
    for (const a of sklepy[0].alejki) {
      html += `<h3>${esc(a.nazwa)}</h3><ul class="pozycje">`;
      for (const p of a.poz) {
        const baza = P[p.id];
        const z = stan.zapasy[p.id];
        const wszystko = z === 'wszystko' || (z === undefined && baza.spizarnia);
        const naSzt = !!baza.szt;
        const wartosc = wszystko || z === undefined || z === 0 ? '' : (naSzt ? Math.round(z / baza.szt * 10) / 10 : Math.round(z));
        html += `<li class="pozycja inw${wszystko ? ' kupione' : ''}" data-id="${esc(p.id)}">
          <span class="opis"><span class="nazwa">${esc(p.nazwa)}</span><span class="ile"><small>potrzeba ${esc(naSzt ? `${(p.gramy / baza.szt).toFixed(1).replace('.', ',')} szt.` : fmtG(p.gramy))}</small></span></span>
          <input type="number" inputmode="decimal" min="0" step="any" data-akcja="ile" value="${wartosc}" placeholder="0" aria-label="ile masz" ${wszystko ? 'disabled' : ''}><span class="jedn">${naSzt ? 'szt.' : 'g'}</span>
          <button class="nie-ma${wszystko ? ' wlaczony' : ''}" data-akcja="mam">${wszystko ? 'mam ✓' : 'mam'}</button></li>`;
      }
      html += '</ul>';
    }
    html += '<div class="akcje"><button id="inw-reset">Wyczyść inwentaryzację</button></div>';
    $('#w-mam').innerHTML = html;
  }

  // ---------- Plan ----------
  function rysujPlan() {
    const u = stan.ustawienia;
    const P = produkty();
    const dni = u.rozpiska === 'jeden' ? wynik.dni.slice(0, 1) : wynik.dni;
    const opcje = D.POSILKI.filter(p => !p.jakPosilek && G.pasuje(D, p, u, P));
    let html = u.rozpiska === 'jeden'
      ? `<p class="drobne">Jeden dzień × ${u.dni}. Zmień posiłek, a lista od razu się przeliczy.</p>` : '';
    dni.forEach((d, i) => {
      html += `<div class="karta"><h2>${u.rozpiska === 'jeden' ? D.DNI[d.dzien] + ' × ' + u.dni : 'Dzień ' + (i + 1) + ' – ' + D.DNI[d.dzien]}</h2>`;
      for (const w of d.posilki) {
        const klucz = `${d.dzien}-${w.pora}`;
        const zamienione = w.zamiany.map(z => `${P[z.z].nazwa} → ${P[z.na].nazwa}`).join(', ');
        const gotuj = G.wymaga(D, w.posilek, P).filter(t => D.TRYBY[u.gotowanie].gotuje.includes(t));
        html += `<div class="posilek"><div class="pora">${esc(D.PORY[w.pora])} <small>${Math.round(w.posilek.kcal * d.skala)} kcal · ${esc(gotuj.length ? 'gotujesz: ' + gotuj.map(t => D.GOTUJ_NAZWY[t].toLowerCase()).join(', ') : 'bez gotowania')}</small></div>
          <select data-klucz="${esc(klucz)}">${opcje.map(p => `<option value="${esc(p.id)}"${p.id === (w.posilek.jakPosilek || w.posilek.id) ? ' selected' : ''}>${esc(D.DNI[p.dzien].slice(0, 3))}: ${esc(p.nazwa)}</option>`).join('')}</select>
          ${w.zastapiony ? '<p class="drobne">Zamienione – oryginał wymaga gotowania mięsa/mrożonek.</p>' : ''}${w.recznie ? '<p class="drobne">Twój wybór.</p>' : ''}
          ${zamienione ? `<p class="drobne">Bez gotowania: ${esc(zamienione)}.</p>` : ''}</div>`;
      }
      html += '</div>';
    });
    if (Object.keys(u.zamiany).length) html += '<div class="akcje"><button id="plan-reset">Przywróć posiłki z jadłospisu</button></div>';
    $('#w-plan').innerHTML = html;
  }

  // ---------- Gotowanie ----------
  function rysujGotowanie() {
    const P = produkty();
    const u = stan.ustawienia;
    const szt = (id, gr) => (P[id].szt ? ` (${(gr / P[id].szt).toFixed(1).replace('.', ',')} szt.)` : '');
    let html = '';
    if (wynik.doGotowania.length) {
      html += `<h2>Ugotuj raz na ${u.dni} ${u.dni === 1 ? 'dzień' : 'dni'}</h2><p class="drobne">Kolejność: mięso i ryby, potem mrożonki i warzywa, potem reszta. Potem podziel na ${u.dni} porcji.</p>`;
      for (const g of wynik.doGotowania) {
        html += `<div class="karta"><h3>${esc(g.nazwa)}</h3><ul class="skladniki">`;
        for (const p of g.produkty) html += `<li><span>${esc(p.nazwa)}</span><span>${esc(fmtG(p.gramy))}${esc(szt(p.id, p.gramy))} · ${esc(fmtG(p.gramy / u.dni))}/dzień</span></li>`;
        html += '</ul></div>';
      }
    } else {
      html += '<p class="uwaga">Tryb bez gotowania – nic nie gotujesz.</p>';
    }
    const zostalo = wynik.posilki.reduce((a, g) => a + Math.max(0, g.porcje - (stan.zjedzone[g.posilek.id] || 0)), 0);
    const wszystkich = wynik.posilki.reduce((a, g) => a + g.porcje, 0);
    html += `<h2>Pudełka – zostało ${zostalo} z ${wszystkich} porcji</h2><p class="drobne">Po zjedzeniu porcji kliknij „zjedzone”. Pomyłka? „Cofnij”. Zapisuje się od razu na tym urządzeniu.</p>`;
    for (const g of wynik.posilki) {
      const zjedzone = Math.min(g.porcje, stan.zjedzone[g.posilek.id] || 0);
      const reszta = g.porcje - zjedzone;
      html += `<div class="karta pudelko${reszta ? '' : ' zjedzone'}" data-posilek="${esc(g.posilek.id)}"><h3>${esc(g.posilek.nazwa)}</h3>
        <div class="porcje"><b>zostało ${reszta} z ${g.porcje}</b>
          <button data-akcja="zjedz" ${reszta ? '' : 'disabled'}>zjedzone −1</button>
          <button data-akcja="cofnij" ${zjedzone ? '' : 'disabled'}>cofnij</button></div>
        <details><summary>Skład jednej porcji</summary><ul class="skladniki">`;
      for (const [id, gr] of Object.entries(g.skladniki)) html += `<li><span>${esc(P[id].nazwa)}</span><span>${esc(fmtG(gr / g.porcje))}${esc(szt(id, gr / g.porcje))}</span></li>`;
      html += '</ul></details></div>';
    }
    $('#w-gotowanie').innerHTML = html;
  }

  // ---------- Mapa sklepów ----------
  function rysujMape() {
    const m = mapa();
    const nazwa = id => (D.PRODUKTY[id] ? D.PRODUKTY[id].nazwa : id);
    const strzalki = (dane, i, ile) => `<button ${dane} data-kier="-1" ${i === 0 ? 'disabled' : ''} aria-label="wyżej">↑</button><button ${dane} data-kier="1" ${i === ile - 1 ? 'disabled' : ''} aria-label="niżej">↓</button>`;
    $('#mapa').innerHTML = m.sklepy.map((s, si) => `<div class="karta"><h2>${si + 1}. ${esc(s.nazwa)}</h2><ol class="dzialy">${
      s.alejki.map((a, ai) => `<li><details><summary><span>${esc(a.nazwa)}</span> ${strzalki(`data-sklep="${si}" data-alejka="${ai}"`, ai, s.alejki.length)}</summary>
        <ol class="produkty">${a.produkty.map((p, pi) => `<li><span>${esc(nazwa(p))}</span> ${strzalki(`data-sklep="${si}" data-alejka="${ai}" data-produkt="${pi}"`, pi, a.produkty.length)}</li>`).join('')}</ol>
      </details></li>`).join('')
    }</ol></div>`).join('');
    $('#zrodlo').textContent = D.ZRODLO;
  }

  // Przesuwa alejkę albo produkt w alejce. Mapa startowa jest kopiowana przed pierwszą zmianą.
  function przesun(b) {
    const m = JSON.parse(JSON.stringify(mapa()));
    const s = m.sklepy[+b.dataset.sklep];
    const lista = b.dataset.produkt !== undefined ? s.alejki[+b.dataset.alejka].produkty : s.alejki;
    const i = b.dataset.produkt !== undefined ? +b.dataset.produkt : +b.dataset.alejka;
    const cel = i + +b.dataset.kier;
    if (cel < 0 || cel >= lista.length) return;
    [lista[i], lista[cel]] = [lista[cel], lista[i]];
    stan.mapa = m; zapisz(); odswiez();
    // Zostaw rozwiniętą alejkę, w której przesuwasz produkty.
    if (b.dataset.produkt !== undefined) {
      const d = document.querySelectorAll(`#mapa .karta`)[+b.dataset.sklep].querySelectorAll(':scope > ol > li > details')[+b.dataset.alejka];
      if (d) d.open = true;
    }
  }

  function eksportMapy() {
    const blob = new Blob([JSON.stringify(mapa(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mapa-sklepow.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function importMapy(plik) {
    const r = new FileReader();
    r.onload = () => {
      let m;
      try { m = JSON.parse(r.result); } catch { return pokaz('To nie jest plik mapy (zły JSON).'); }
      if (!M.poprawnaMapa(m)) return pokaz('Plik nie wygląda na mapę sklepów.');
      // Produkty, których mapa nie zna, i tak są na liście – w „Pozostałe” na końcu sklepu.
      stan.mapa = m; zapisz(); odswiez(); pokaz('Wgrano nową mapę sklepów.');
    };
    r.readAsText(plik);
  }

  // ---------- Całość ----------
  function odswiez() {
    wynik = G.generuj(D, stan.ustawienia, produkty(), stan.zapasy);
    rysujUstawienia();
    rysujOstrzezenia();
    rysujListe();
    rysujInwentaryzacje();
    rysujPlan();
    rysujGotowanie();
    rysujMape();
  }

  function pokazWidok(w) {
    widok = w;
    for (const b of document.querySelectorAll('nav button')) b.classList.toggle('aktywny', b.dataset.widok === w);
    for (const s of document.querySelectorAll('.widok')) s.hidden = s.id !== 'w-' + w;
    $('#ustawienia').hidden = w === 'sklepy';
  }

  function podepnij() {
    document.querySelector('nav').addEventListener('click', e => { if (e.target.dataset.widok) pokazWidok(e.target.dataset.widok); });
    $('#u-dni').addEventListener('change', e => zmienUstawienie('dni', e.target.value));
    $('#u-kcal').addEventListener('change', e => zmienUstawienie('kcal', e.target.value));
    $('#u-rozpiska').addEventListener('change', e => zmienUstawienie('rozpiska', e.target.value));
    $('#u-dzien').addEventListener('change', e => zmienUstawienie('dzienStart', e.target.value));
    $('#u-gotowanie').addEventListener('click', e => { if (e.target.dataset.v) zmienUstawienie('gotowanie', e.target.dataset.v); });

    $('#lista').addEventListener('click', e => {
      const akcja = e.target.closest('[data-akcja]');
      const li = e.target.closest('[data-id]');
      if (!akcja || !li) return;
      const id = li.dataset.id;
      if (akcja.dataset.akcja === 'kup') { if (akcja.checked) stan.kupione[id] = true; else delete stan.kupione[id]; zapisz(); rysujListe(); }
      if (akcja.dataset.akcja === 'nie-ma') { stan.nieMa[id] = true; zapisz(); rysujListe(); pokaz('Przeniesione do następnego sklepu.'); }
      if (akcja.dataset.akcja === 'wroc') { delete stan.nieMa[id]; zapisz(); rysujListe(); }
      if (akcja.dataset.akcja === 'szczegoly') szczegoly(id);
    });
    $('#nowe-zakupy').addEventListener('click', () => { stan.kupione = {}; stan.nieMa = {}; stan.zjedzone = {}; zapisz(); odswiez(); pokaz('Lista gotowa na nowe zakupy (odhaczenia i zjedzone porcje wyzerowane).'); });
    $('#w-gotowanie').addEventListener('click', e => {
      const b = e.target.closest('button[data-akcja]');
      const karta = e.target.closest('[data-posilek]');
      if (!b || !karta) return;
      const id = karta.dataset.posilek;
      const g = wynik.posilki.find(x => x.posilek.id === id);
      const teraz = Math.min(g.porcje, stan.zjedzone[id] || 0);
      const nowe = b.dataset.akcja === 'zjedz' ? Math.min(g.porcje, teraz + 1) : Math.max(0, teraz - 1);
      if (nowe) stan.zjedzone[id] = nowe; else delete stan.zjedzone[id];
      zapisz(); rysujGotowanie();
    });

    $('#w-mam').addEventListener('change', e => {
      const li = e.target.closest('[data-id]');
      if (!li || e.target.dataset.akcja !== 'ile') return;
      const id = li.dataset.id, baza = produkty()[id];
      const v = parseFloat(String(e.target.value).replace(',', '.'));
      if (!(v > 0)) stan.zapasy[id] = 0; else stan.zapasy[id] = baza.szt ? v * baza.szt : v;
      zapisz(); odswiez();
    });
    $('#w-mam').addEventListener('click', e => {
      if (e.target.id === 'inw-reset') { stan.zapasy = {}; zapisz(); odswiez(); return pokaz('Inwentaryzacja wyczyszczona.'); }
      const li = e.target.closest('[data-id]');
      if (!li || e.target.dataset.akcja !== 'mam') return;
      const id = li.dataset.id, baza = produkty()[id], z = stan.zapasy[id];
      const teraz = z === 'wszystko' || (z === undefined && baza.spizarnia);
      stan.zapasy[id] = teraz ? 0 : 'wszystko';
      zapisz(); odswiez();
    });
    $('#w-plan').addEventListener('change', e => {
      const k = e.target.dataset.klucz;
      if (!k) return;
      const [dzien, pora] = k.split('-');
      const bazowy = D.POSILKI.find(p => p.dzien === +dzien && p.pora === pora);
      if (e.target.value === (bazowy.jakPosilek || bazowy.id)) delete stan.ustawienia.zamiany[k]; else stan.ustawienia.zamiany[k] = e.target.value;
      zapisz(); odswiez();
    });
    $('#w-plan').addEventListener('click', e => { if (e.target.id === 'plan-reset') { stan.ustawienia.zamiany = {}; zapisz(); odswiez(); } });

    $('#mapa').addEventListener('click', e => { const b = e.target.closest('button[data-kier]'); if (b) { e.preventDefault(); przesun(b); } });
    $('#mapa-eksport').addEventListener('click', eksportMapy);
    $('#mapa-import').addEventListener('change', e => { if (e.target.files[0]) importMapy(e.target.files[0]); e.target.value = ''; });
    $('#mapa-reset').addEventListener('click', () => { stan.mapa = null; zapisz(); odswiez(); pokaz('Przywrócono mapę startową.'); });
  }

  podepnij();
  odswiez();
  pokazWidok(widok);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.Aplikacja = { WERSJA_APLIKACJI, stan: () => stan };
})();
