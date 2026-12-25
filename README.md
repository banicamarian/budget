# Buget

Aplicație web pentru bugetul personal, făcută pentru iPhone (se adaugă pe ecranul principal din Safari).

- **Interfața**: pagină statică, găzduită pe GitHub Pages (acest repository).
- **Datele**: Supabase (Postgres), cu reguli de securitate pe rânduri: fiecare cont își vede doar datele lui.
- **Export**: Excel, câte o foaie pe an (rezumat ca tabelul vechi, tranzacții, ratele cardului).

## Ce face

- Cheltuieli și venituri pe categorii și subcategorii, împărțite automat pe ani și luni.
- Plăți fixe care apar singure în fiecare lună și se bifează când sunt plătite.
- Card de credit: o cheltuială se trece o singură dată, intră întreagă la categorie în luna cumpărării
  și se împarte singură în rate (1, 3, 6 sau 12) pe lunile următoare.
- Statistici pe lună și pe an.

## Mod demonstrativ

Deschide pagina cu `?demo=1` la final ca să vezi aplicația cu date de exemplu, fără cont.

## Fișiere

- `index.html`, `css/app.css`, `js/app.js` – interfața
- `js/db.js` – legătura cu Supabase; `js/demo.js` – datele pentru modul demonstrativ
- `js/export.js` – exportul în Excel
- `js/config.js` – citește adresa proiectului și cheia din linkul codului QR (după `#`) și le ține doar pe telefon; nu stau în cod
- `vendor/` – bibliotecile Supabase și SheetJS, incluse local
