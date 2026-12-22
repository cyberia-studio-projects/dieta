/* dane.js – jadłospis (wersja z 17.09.2024) i katalog produktów.
   Gramatury posiłków są dokładnie z PDF-u (na 1 porcję, przed obróbką).
   Wielkości opakowań i waga sztuk to wartości startowe – można je zmienić
   w aplikacji (kliknij produkt na liście), a zmiany zapisują się w przeglądarce.

   Produkt:
     nazwa, dzial (rodzaj produktu – do grupowania w zakładce Mam), sklep (gdzie
     kupujesz domyślnie – wszystko w Lidlu, Biedronka tylko gdy czegoś nie ma), opak (gramy w opakowaniu; null = kupujesz na wagę),
     opakNazwa (jak nazywać opakowanie), szt (waga jednej sztuki – liczymy
     wtedy sztuki), spizarnia (true = zwykle masz w domu, np. sól),
     jedno (true = zawsze 1 sztuka na zakupy, np. pęczek ziół – starcza na kilka dni),
     gotuj (co trzeba ugotować: 'mieso' – mięso, ryby, jaja; 'warzywa' – mrożonki
     i warzywa do gotowania; 'inne' – ryż, kasze, ziemniaki, makaron itp.). */
(function () {
  const P = (nazwa, dzial, sklep, o = {}) => Object.assign({ nazwa, dzial, sklep, opak: null, opakNazwa: 'opak.', szt: null, spizarnia: false, jedno: false, gotuj: null }, o);

  const PRODUKTY = {
    // Warzywa i owoce
    banan:      P('Banan', 'warzywa', 'lidl', { szt: 120 }),
    pomidor:    P('Pomidor', 'warzywa', 'lidl', { szt: 140 }),
    papryka:    P('Papryka czerwona', 'warzywa', 'lidl', { szt: 150 }),
    ogorek:     P('Ogórek zielony (długi)', 'warzywa', 'lidl', { szt: 180 }),
    cebula:     P('Cebula', 'warzywa', 'lidl', { szt: 100 }),
    marchew:    P('Marchew', 'warzywa', 'lidl', { szt: 45 }),
    ziemniaki:  P('Ziemniaki', 'warzywa', 'lidl', { gotuj: 'inne' }),
    jablko:     P('Jabłko', 'warzywa', 'lidl', { szt: 150 }),
    chili:      P('Papryczka ostra (chili)', 'warzywa', 'lidl', { szt: 20 }),
    imbir:      P('Imbir (korzeń)', 'warzywa', 'lidl', { opak: 50, opakNazwa: 'kawałek' }),
    brokul:     P('Brokuł', 'warzywa', 'lidl', { opak: 500, opakNazwa: 'szt.', gotuj: 'warzywa' }),
    cytryna:    P('Cytryna (na sok)', 'warzywa', 'lidl', { opak: 40, opakNazwa: 'szt.' }),
    mixSalat:   P('Mix sałat', 'warzywa', 'lidl', { opak: 180, opakNazwa: 'opak.' }),
    borowki:    P('Borówki amerykańskie', 'warzywa', 'lidl', { opak: 125, opakNazwa: 'opak.' }),
    maliny:     P('Maliny', 'warzywa', 'lidl', { opak: 125, opakNazwa: 'opak.' }),
    // Zioła
    pietruszka: P('Pietruszka (natka)', 'warzywa', 'lidl', { opak: 30, opakNazwa: 'pęczek', jedno: true }),
    koper:      P('Koper', 'warzywa', 'lidl', { opak: 30, opakNazwa: 'pęczek', jedno: true }),
    szczypiorek:P('Szczypiorek', 'warzywa', 'lidl', { opak: 30, opakNazwa: 'pęczek', jedno: true }),
    bazylia:    P('Bazylia (świeża)', 'warzywa', 'lidl', { opak: 20, opakNazwa: 'doniczka', jedno: true }),
    kolendra:   P('Kolendra (świeża)', 'warzywa', 'lidl', { opak: 20, opakNazwa: 'doniczka', jedno: true }),
    mieta:      P('Mięta (świeża)', 'warzywa', 'lidl', { opak: 20, opakNazwa: 'doniczka', jedno: true }),
    // Puszki i słoiki
    passata:    P('Passata pomidorowa', 'puszki', 'lidl', { opak: 700, opakNazwa: 'butelka' }),
    pomPuszka:  P('Pomidory krojone z puszki', 'puszki', 'lidl', { opak: 400, opakNazwa: 'puszka' }),
    kukurydza:  P('Kukurydza konserwowa', 'puszki', 'lidl', { opak: 70, opakNazwa: 'mała puszka' }),
    suszPom:    P('Suszone pomidory w oleju', 'puszki', 'lidl', { opak: 280, opakNazwa: 'słoik' }),
    oliwki:     P('Oliwki zielone', 'puszki', 'lidl', { opak: 150, opakNazwa: 'słoik' }),
    soczZiel:   P('Soczewica zielona (konserwowa)', 'puszki', 'lidl', { opak: 400, opakNazwa: 'słoik' }),
    ciecierzyca:P('Ciecierzyca w zalewie', 'puszki', 'lidl', { opak: 400, opakNazwa: 'słoik' }),
    pesto:      P('Pesto zielone z bazylii', 'puszki', 'lidl', { opak: 190, opakNazwa: 'słoik' }),
    mleczkoKok: P('Mleczko kokosowe light', 'puszki', 'lidl', { opak: 400, opakNazwa: 'puszka' }),
    // Inne / słodkie
    kremBalsam: P('Krem z octu balsamicznego', 'inne', 'lidl', { opak: 250, opakNazwa: 'butelka' }),
    czekolada:  P('Czekolada gorzka', 'inne', 'lidl', { opak: 100, opakNazwa: 'tabliczka' }),
    miod:       P('Miód', 'inne', 'lidl', { opak: 400, opakNazwa: 'słoik' }),
    // Płatki, kasze, ryż
    platkiOws:  P('Płatki owsiane (górskie)', 'zbozowe', 'lidl', { opak: 500, opakNazwa: 'opak.' }),
    platkiJagl: P('Płatki jaglane', 'zbozowe', 'lidl', { opak: 400, opakNazwa: 'opak.', gotuj: 'inne' }),
    ryz:        P('Ryż basmati', 'zbozowe', 'lidl', { opak: 400, opakNazwa: 'opak.', gotuj: 'inne' }),
    kaszaGryc:  P('Kasza gryczana', 'zbozowe', 'lidl', { opak: 400, opakNazwa: 'opak.', gotuj: 'inne' }),
    komosa:     P('Komosa ryżowa (quinoa)', 'zbozowe', 'lidl', { opak: 400, opakNazwa: 'opak.', gotuj: 'inne' }),
    soczCzerw:  P('Soczewica czerwona (sucha)', 'zbozowe', 'lidl', { opak: 400, opakNazwa: 'opak.', gotuj: 'inne' }),
    // Pieczywo
    chrupkie:   P('Pieczywo chrupkie żytnie Crispy pomidor-bazylia (Melvit)', 'pieczywo', 'lidl', { opak: 130, opakNazwa: 'opak.' }),
    // Mięso, ryby
    kurczak:    P('Pierś z kurczaka', 'mieso', 'lidl', { gotuj: 'mieso' }),
    indykMiel:  P('Mielony filet z indyka', 'mieso', 'lidl', { opak: 500, opakNazwa: 'opak.', gotuj: 'mieso' }),
    dorsz:      P('Dorsz, filety bez skóry', 'ryby', 'lidl', { gotuj: 'mieso' }),
    // Nabiał
    skyr:       P('Skyr naturalny', 'nabial', 'lidl', { opak: 150, opakNazwa: 'szt.' }),
    jogurt:     P('Jogurt naturalny', 'nabial', 'lidl', { opak: 150, opakNazwa: 'kubek' }),
    twarog:     P('Twaróg półtłusty', 'nabial', 'lidl', { opak: 250, opakNazwa: 'kostka' }),
    serekWiejski:P('Serek wiejski light', 'nabial', 'lidl', { opak: 150, opakNazwa: 'kubek' }),
    mozzarella: P('Mozzarella light', 'nabial', 'lidl', { opak: 120, opakNazwa: 'kulka' }),
    feta:       P('Ser feta', 'nabial', 'lidl', { opak: 200, opakNazwa: 'opak.' }),
    jaja:       P('Jaja', 'nabial', 'lidl', { szt: 56, gotuj: 'mieso' }),
    // Mrożonki
    trio:       P('Warzywne trio mrożone (brokuł, marchew, kalafior)', 'mrozone', 'lidl', { opak: 750, opakNazwa: 'opak.', gotuj: 'warzywa' }),
    fasolka:    P('Fasolka szparagowa mrożona', 'mrozone', 'lidl', { opak: 450, opakNazwa: 'opak.', gotuj: 'warzywa' }),
    szpinak:    P('Szpinak mrożony', 'mrozone', 'lidl', { opak: 450, opakNazwa: 'opak.', gotuj: 'warzywa' }),
    marchGroszek:P('Marchew z groszkiem mrożona', 'mrozone', 'lidl', { opak: 450, opakNazwa: 'opak.', gotuj: 'warzywa' }),
    // Napoje
    napojMigd:  P('Napój migdałowy', 'napoje', 'lidl', { opak: 1000, opakNazwa: 'karton 1 l' }),
    // Makarony
    makaronCiec:P('Makaron spaghetti z ciecierzycy (Go Vege)', 'makarony', 'lidl', { opak: 250, opakNazwa: 'opak.', gotuj: 'inne' }),
    makaronPeln:P('Makaron pełnoziarnisty', 'makarony', 'lidl', { opak: 500, opakNazwa: 'opak.', gotuj: 'inne' }),
    // Orzechy i nasiona
    orzWloskie: P('Orzechy włoskie', 'bakalie', 'lidl', { opak: 200, opakNazwa: 'opak.' }),
    nerkowce:   P('Orzechy nerkowca (bez soli)', 'bakalie', 'lidl', { opak: 200, opakNazwa: 'opak.' }),
    slonecznik: P('Słonecznik łuskany', 'bakalie', 'lidl', { opak: 200, opakNazwa: 'opak.' }),
    dynia:      P('Pestki dyni', 'bakalie', 'lidl', { opak: 200, opakNazwa: 'opak.' }),
    chia:       P('Nasiona chia', 'bakalie', 'lidl', { opak: 200, opakNazwa: 'opak.' }),
    // Tłuszcze
    oliwa:      P('Oliwa z oliwek', 'tluszcze', 'lidl', { opak: 460, opakNazwa: 'butelka 0,5 l' }),
    // Przyprawy – zwykle w domu
    sol:        P('Sól', 'przyprawy', 'lidl', { spizarnia: true }),
    pieprz:     P('Pieprz czarny', 'przyprawy', 'lidl', { spizarnia: true }),
    pieprzCytr: P('Pieprz cytrynowy', 'przyprawy', 'lidl', { spizarnia: true }),
    kumin:      P('Kumin (kmin rzymski)', 'przyprawy', 'lidl', { spizarnia: true }),
    kurkuma:    P('Kurkuma', 'przyprawy', 'lidl', { spizarnia: true }),
  };

  const DZIALY = {
    puszki: 'Puszki i słoiki', warzywa: 'Warzywa, owoce i zioła', inne: 'Inne (balsamico, czekolada, miód)',
    zbozowe: 'Płatki, kasze, ryż', pieczywo: 'Pieczywo', mieso: 'Mięso', ryby: 'Ryby', nabial: 'Nabiał',
    mrozone: 'Mrożonki', napoje: 'Napoje roślinne', makarony: 'Makarony', bakalie: 'Orzechy i nasiona',
    tluszcze: 'Oliwa', przyprawy: 'Przyprawy',
  };

  /* Mapa sklepów: kolejność alejek i kolejność produktów w alejce = kolejność,
     w jakiej chodzisz po sklepie. Na start wzięta z Twojej listy „Na 7 dni, plan 1.4”
     (Zakupy Dieta 2024.md). Rzeczy, które tam były w sekcji „Biedra”, są na końcu
     trasy po Lidlu – do Biedronki idą tylko te, przy których klikniesz „nie ma”.
     Produkt, którego mapa nie zna, trafia na koniec do „Pozostałe”. */
  const ALEJKI = [
    { nazwa: 'Puszki i słoiki', produkty: ['suszPom', 'kukurydza', 'marchGroszek', 'passata', 'pomPuszka'] },
    { nazwa: 'Warzywa i owoce', produkty: ['banan', 'chili', 'pomidor', 'papryka', 'ogorek', 'marchew', 'imbir', 'cebula', 'ziemniaki', 'pietruszka', 'szczypiorek', 'koper', 'bazylia', 'kolendra', 'mieta', 'cytryna', 'jablko'] },
    { nazwa: 'Inne', produkty: ['kremBalsam', 'czekolada', 'miod'] },
    { nazwa: 'Płatki', produkty: ['platkiOws', 'platkiJagl'] },
    { nazwa: 'Pieczywo', produkty: ['chrupkie'] },
    { nazwa: 'Sałaty, mięso, ryby, nabiał', produkty: ['mixSalat', 'szpinak', 'kurczak', 'indykMiel', 'dorsz', 'mozzarella', 'feta', 'skyr', 'serekWiejski', 'twarog', 'jogurt'] },
    { nazwa: 'Mrożone', produkty: ['fasolka', 'trio', 'brokul', 'maliny', 'borowki'] },
    { nazwa: 'Napoje', produkty: ['napojMigd', 'mleczkoKok', 'jaja'] },
    { nazwa: 'Makarony', produkty: ['makaronPeln', 'makaronCiec'] },
    { nazwa: 'Orzechy, kasze, strączki, oliwa', produkty: ['pesto', 'slonecznik', 'dynia', 'chia', 'ryz', 'komosa', 'kaszaGryc', 'soczCzerw', 'oliwki', 'soczZiel', 'ciecierzyca', 'orzWloskie', 'nerkowce', 'oliwa'] },
    { nazwa: 'Przyprawy', produkty: ['sol', 'pieprz', 'pieprzCytr', 'kumin', 'kurkuma'] },
  ];
  const MAPA = {
    wersja: 2,
    sklepy: [
      { id: 'lidl', nazwa: 'Lidl', alejki: ALEJKI },
      // Układu Biedronki jeszcze nie znamy – na razie ta sama kolejność.
      { id: 'biedronka', nazwa: 'Biedronka', alejki: ALEJKI },
    ],
  };

  const S = (produkt, g) => ({ produkt, g });
  const POSILKI = [
    { id: 'pn-s', dzien: 0, pora: 'sniadanie', nazwa: 'Buddha bowl z shoarmą z kurczaka i sosem jogurtowym', kcal: 722,
      skladniki: [S('komosa', 100), S('kurczak', 150), S('oliwa', 10), S('mixSalat', 90), S('ogorek', 90), S('papryka', 75), S('pomidor', 120), S('jogurt', 100), S('kolendra', 10)] },
    { id: 'pn-o', dzien: 0, pora: 'obiad', nazwa: 'Ziemniaki z kurczakiem i bukietem warzyw + jogurt z borówkami', kcal: 822,
      skladniki: [S('ziemniaki', 300), S('oliwa', 10), S('kurczak', 200), S('trio', 250), S('pesto', 20), S('cebula', 100), S('jogurt', 150), S('borowki', 62)] },
    { id: 'pn-k', dzien: 0, pora: 'kolacja', nazwa: 'Dhal z soczewicy z ryżem', kcal: 715,
      skladniki: [S('oliwa', 15), S('cebula', 100), S('chili', 10), S('imbir', 5), S('soczCzerw', 50), S('mleczkoKok', 100), S('pietruszka', 6), S('pomPuszka', 200), S('ryz', 75)] },

    { id: 'wt-s', dzien: 1, pora: 'sniadanie', nazwa: 'Jaglanka na mleku ze skyrem i owocami', kcal: 721,
      skladniki: [S('platkiJagl', 60), S('napojMigd', 250), S('skyr', 150), S('orzWloskie', 30), S('banan', 120), S('borowki', 62)] },
    // Bolognese: w PDF przepis na 2 porcje (wtorek + środa) – tu gramatury na 1 porcję.
    { id: 'wt-o', dzien: 1, pora: 'obiad', nazwa: 'Spaghetti a\'la bolognese (z ciecierzycy, z indykiem)', kcal: 810,
      skladniki: [S('makaronCiec', 100), S('cebula', 50), S('oliwa', 5), S('indykMiel', 175), S('passata', 350), S('marchew', 22.5), S('bazylia', 5)] },
    { id: 'wt-k', dzien: 1, pora: 'kolacja', nazwa: 'Sałatka grecka z fetą', kcal: 716,
      skladniki: [S('mixSalat', 90), S('pomidor', 140), S('cebula', 50), S('ogorek', 90), S('oliwki', 45), S('oliwa', 15), S('kremBalsam', 10), S('feta', 100), S('dynia', 30)] },

    { id: 'sr-s', dzien: 2, pora: 'sniadanie', nazwa: 'Sałatka turecka z ciecierzycą', kcal: 723,
      skladniki: [S('ciecierzyca', 200), S('papryka', 150), S('cebula', 50), S('pomidor', 70), S('koper', 8), S('pietruszka', 12), S('szczypiorek', 5), S('mieta', 0.2), S('oliwa', 15), S('kumin', 1), S('sol', 1), S('pieprz', 1), S('cytryna', 3), S('orzWloskie', 15), S('slonecznik', 20)] },
    { id: 'sr-o', dzien: 2, pora: 'obiad', nazwa: 'Spaghetti a\'la bolognese (druga porcja z wtorku)', kcal: 810, jakPosilek: 'wt-o' },
    { id: 'sr-k', dzien: 2, pora: 'kolacja', nazwa: 'Twarożek na słodko z owocami', kcal: 778,
      skladniki: [S('twarog', 250), S('jogurt', 75), S('platkiOws', 30), S('miod', 12), S('banan', 120), S('orzWloskie', 15), S('borowki', 62)] },

    { id: 'cz-s', dzien: 3, pora: 'sniadanie', nazwa: 'Owsianka nocna a\'la straciatella', kcal: 748,
      skladniki: [S('platkiOws', 60), S('jogurt', 150), S('skyr', 150), S('czekolada', 12), S('banan', 120), S('nerkowce', 22), S('maliny', 62)] },
    { id: 'cz-o', dzien: 3, pora: 'obiad', nazwa: 'Aromatyczny ryż z kurczakiem i brokułem', kcal: 779,
      skladniki: [S('brokul', 150), S('kurczak', 200), S('cebula', 50), S('kukurydza', 70), S('pietruszka', 6), S('ryz', 100), S('oliwa', 10)] },
    { id: 'cz-k', dzien: 3, pora: 'kolacja', nazwa: 'Pieczywo chrupkie z pastą z soczewicy zielonej i warzywami', kcal: 765,
      skladniki: [S('soczZiel', 200), S('cebula', 100), S('kurkuma', 1), S('oliwa', 15), S('chrupkie', 65), S('pomidor', 140), S('papryka', 75), S('slonecznik', 10)] },

    { id: 'pt-s', dzien: 4, pora: 'sniadanie', nazwa: 'Sałatka z soczewicą i suszonymi pomidorami + banan', kcal: 713,
      skladniki: [S('pomidor', 140), S('soczZiel', 200), S('suszPom', 60), S('oliwki', 15), S('mixSalat', 90), S('cytryna', 6), S('oliwa', 10), S('slonecznik', 20), S('banan', 120)] },
    { id: 'pt-o', dzien: 4, pora: 'obiad', nazwa: 'Dorsz z fasolką szparagową i ryżem', kcal: 780,
      skladniki: [S('dorsz', 300), S('pieprzCytr', 1), S('ryz', 100), S('fasolka', 225), S('oliwa', 5), S('orzWloskie', 15)] },
    { id: 'pt-k', dzien: 4, pora: 'kolacja', nazwa: 'Komosa z ciecierzycą, szpinakiem i suszonymi pomidorami', kcal: 741,
      skladniki: [S('oliwa', 15), S('suszPom', 21), S('szpinak', 225), S('ciecierzyca', 120), S('komosa', 100)] },

    { id: 'so-s', dzien: 5, pora: 'sniadanie', nazwa: 'Omlet bananowo-owsiany z orzechami', kcal: 799,
      skladniki: [S('jaja', 112), S('platkiOws', 50), S('banan', 120), S('oliwa', 10), S('skyr', 150), S('orzWloskie', 22)] },
    { id: 'so-o', dzien: 5, pora: 'obiad', nazwa: 'Kasza gryczana z kurczakiem i surówką z marchewki i jabłka', kcal: 717,
      skladniki: [S('kaszaGryc', 100), S('kurczak', 200), S('oliwa', 10), S('marchew', 150), S('jablko', 75)] },
    { id: 'so-k', dzien: 5, pora: 'kolacja', nazwa: 'Jaglanka z pestkami dyni i malinami', kcal: 717,
      skladniki: [S('platkiJagl', 70), S('dynia', 15), S('skyr', 150), S('czekolada', 12), S('nerkowce', 30), S('maliny', 62)] },

    { id: 'nd-s', dzien: 6, pora: 'sniadanie', nazwa: 'Jajecznica z cebulą, pieczywo chrupkie i warzywa', kcal: 726,
      skladniki: [S('jaja', 168), S('cebula', 50), S('szczypiorek', 5), S('oliwa', 5), S('chrupkie', 65), S('pomidor', 70), S('papryka', 75), S('serekWiejski', 150)] },
    { id: 'nd-o', dzien: 6, pora: 'obiad', nazwa: 'Ziemniaki z kurczakiem i marchewką z groszkiem + pudding chia', kcal: 820,
      skladniki: [S('ziemniaki', 300), S('kurczak', 200), S('oliwa', 15), S('marchGroszek', 225), S('chia', 20), S('napojMigd', 125), S('borowki', 62)] },
    { id: 'nd-k', dzien: 6, pora: 'kolacja', nazwa: 'Sałatka makaronowa z pomidorkami i mozzarellą', kcal: 772,
      skladniki: [S('makaronPeln', 90), S('pomidor', 100), S('mozzarella', 120), S('bazylia', 5), S('oliwa', 15), S('kremBalsam', 10), S('slonecznik', 15)] },
  ];
  // Druga porcja bolognese ma te same składniki co wtorkowa.
  for (const p of POSILKI) if (p.jakPosilek) p.skladniki = POSILKI.find(x => x.id === p.jakPosilek).skladniki;

  /* Tryby gotowania – co gotujesz. Kolejność ważności (Twoja): najpierw mięso/ryby,
     potem mrożonki i warzywa, potem reszta. */
  const TRYBY = {
    wszystko:  { nazwa: 'Gotuję wszystko', gotuje: ['mieso', 'warzywa', 'inne'] },
    czesciowe: { nazwa: 'Częściowo', gotuje: ['mieso', 'warzywa'] },
    bez:       { nazwa: 'Bez gotowania', gotuje: [] },
  };
  /* Czego nie gotujesz, to zamieniamy na zamiennik bez gotowania wg listy wymienników
     z jadłospisu: 100 g kaszy/ryżu/makaronu/komosy = 400 g ziemniaków = 80 g pieczywa chrupkiego;
     100 g suchej soczewicy = 250 g soczewicy z zalewy; płatki jaglane ↔ owsiane 1:1 (na zimno, na noc). */
  const ZAMIENNIKI = {
    ziemniaki:   { na: 'chrupkie', razy: 0.2 },
    ryz:         { na: 'chrupkie', razy: 0.8 },
    kaszaGryc:   { na: 'chrupkie', razy: 0.8 },
    komosa:      { na: 'chrupkie', razy: 0.8 },
    makaronPeln: { na: 'chrupkie', razy: 0.8 },
    makaronCiec: { na: 'chrupkie', razy: 0.8 },
    soczCzerw:   { na: 'soczZiel', razy: 2.5 },
    platkiJagl:  { na: 'platkiOws', razy: 1 },
  };
  const GOTUJ_NAZWY = { mieso: 'Mięso, ryby, jaja', warzywa: 'Mrożonki i warzywa', inne: 'Ryż, kasze, ziemniaki, makaron' };

  const DNI = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
  const PORY = { sniadanie: 'Śniadanie', obiad: 'Obiad', kolacja: 'Kolacja' };

  /* Twoje ograniczenia (z doświadczenia) – generator ich pilnuje. */
  const LIMITY = [
    { produkt: 'skyr', naDzien: 300, opis: 'Max 2 skyry dziennie (inaczej się odbija).' },
    { produkt: 'platkiOws', naPosilek: 50, opis: 'Max ok. 50 g płatków owsianych na posiłek (senność).' },
  ];

  const DANE = { PRODUKTY, DZIALY, MAPA, POSILKI, DNI, PORY, LIMITY, ZRODLO: 'jadłospis z 17.09.2024', TRYBY, ZAMIENNIKI, GOTUJ_NAZWY };
  if (typeof module !== 'undefined') module.exports = DANE; else window.DANE = DANE;
})();
