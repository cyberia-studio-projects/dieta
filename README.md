# Dieta – zakupy

- **Adres:** https://cyberia-studio-projects.github.io/dieta/

Lista zakupów z jadłospisu (wersja z 17.09.2024), ułożona w kolejności alejek: najpierw Lidl, potem Biedronka.

- **Aplikacja:** `index.html` (działa w przeglądarce na telefonie i komputerze, bez instalacji, także offline w sklepie). Na telefonie: „Dodaj do ekranu głównego”.
- **Przed zakupami ustawiasz:** liczbę dni, kcal dziennie (porcje skalują się do tej liczby), tryb gotowania (wszystko / częściowo: mięso, ryby i mrożonki / bez gotowania), rozpiskę (jeden dzień × N albo kolejne dni). Wszystko można zmienić po wygenerowaniu – lista przelicza się od razu.
- **Ekonomia:** ilości z wszystkich dni są sumowane i zaokrąglane do całych sztuk / opakowań (mała nadwyżka do 15% nie wymusza kolejnego opakowania). Przy pozycji widać, ile zostanie.
- **Mam (inwentaryzacja):** przed sklepem wpisujesz, co już masz – lista to odejmuje.
- **Gotowanie:** co ugotować raz na wszystkie dni (mięso i ryby, potem mrożonki, potem reszta) i co idzie do jednego pudełka.
- **Mapa sklepów:** zakładka Sklepy – kolejność alejek i produktów (strzałki), pobranie i wgranie pliku `mapa-sklepow.json`. Wszystko domyślnie w Lidlu; „nie ma” przenosi produkt do Biedronki.
- **Testy:** otwórz `testy/testy.html` w przeglądarce albo `npm test`. Na GitHubie testy uruchamiają się same przy każdej zmianie, a strona publikuje się tylko wtedy, gdy przejdą.
- **Postęp i decyzje:** `POSTEP.md`.

Dane (odhaczone produkty, ustawienia, mapa) zostają w przeglądarce na danym urządzeniu.

## Pliki
- `js/dane.js` – jadłospis (21 posiłków z gramaturami z PDF), katalog produktów (opakowania, sklep, dział), mapa startowa, Twoje limity.
- `js/generator.js` – plan posiłków i lista zakupów (czyste funkcje, testowane).
- `js/magazyn.js` – zapis w przeglądarce.
- `js/app.js` – interfejs.
