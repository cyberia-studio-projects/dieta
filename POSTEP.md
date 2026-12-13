# Dieta – postęp prac i decyzje

## 13.12.2026 – MVP (wersja dieta-v1)
- **Źródło:** najnowszy jadłospis (wersja z 17.09.2024; plików źródłowych nie ma w repo). 7 dni × 3 posiłki, ok. 2230–2320 kcal/dzień. Gramatury przepisane do `js/dane.js`; test sprawdza, że tydzień bez skalowania daje listę zakupów z jadłospisu.
- **Bolognese:** w PDF przepis na 2 porcje (wtorek + środa) – w danych gramatury na 1 porcję.
- **Kaloryczność:** liczba do wpisania (domyślnie 2500). Porcje każdego dnia skalowane do tej liczby.
- **Tryby gotowania** (ustalone z Tobą): priorytet gotowania to mięso/ryby (i jaja), potem mrożonki i warzywa, potem reszta. „Wszystko” – cały jadłospis; „częściowo” – gotujesz mięso/ryby i mrożonki, a ryż, kasze, ziemniaki, makaron, suchą soczewicę i płatki jaglane zamieniamy na zamienniki bez gotowania wg listy wymienników (100 g kaszy = 400 g ziemniaków = 80 g pieczywa chrupkiego; 100 g suchej soczewicy = 250 g z zalewy; jaglane → owsiane na noc); „bez gotowania” – posiłki z mięsem/mrożonkami zastępowane najbliższym kaloriami (ta sama pora, bez powtórek, max 2 skyry), reszta jak w „częściowo”.
- **Inwentaryzacja (zakładka Mam):** przed sklepem wpisujesz, ile masz (sztuki albo gramy) albo „mam”; lista odejmuje to od zakupów. Przyprawy domyślnie „mam”.
- **Gotowanie raz na N dni:** zakładka Gotowanie sumuje, co ugotować za jednym razem (mięso → mrożonki → reszta), i pokazuje skład jednego pudełka.
- **Bez nazw i plików od dietetyka w repo** (repo publiczne) – na Twoją prośbę.
- **Limity (z doświadczenia):** max 2 skyry dziennie i max 50 g płatków owsianych na posiłek – pilnowane także po skalowaniu.
- **Mapa sklepów:** na razie kolejność działów z „Na 7 dni, plan 1.4” (Zakupy Dieta 2024.md), produkty z sekcji „Biedra” domyślnie w Biedronce. Dokładna mapa będzie po wizycie w sklepach.
- **Opakowania:** wielkości opakowań i waga sztuk to wartości startowe (część z PDF, część szacunek) – do poprawienia w aplikacji (klik w produkt).
- **Stack jak w Potoku:** czysty HTML/JS, PWA z service workerem, testy (logika + e2e w Playwright), publikacja na GitHub Pages po zielonych testach.

## Do zrobienia później
- Dokładna mapa półek Lidla i Biedronki (zdjęcie rysunku → plik mapy).
- Ewentualnie: własne posiłki (Twoje modyfikacje).
