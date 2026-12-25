// Export în Excel: pentru fiecare an, o foaie de rezumat (ca tabelul vechi),
// lista de tranzacții și ratele cardului.

const LUNI = ['Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun', 'Iul', 'Aug', 'Sep', 'Oct', 'Noi', 'Dec'];

function loadXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'vendor/xlsx.full.min.js';
    s.onload = () => resolve(window.XLSX);
    s.onerror = () => reject(new Error('Nu am putut încărca modulul de Excel.'));
    document.head.appendChild(s);
  });
}

const r2 = n => Math.round(n * 100) / 100;

export function summaryRows(an, tx, rates, cats, subs) {
  const catById = Object.fromEntries(cats.map(c => [c.id, c]));
  const subById = Object.fromEntries(subs.map(s => [s.id, s]));
  const head = ['Categorie', 'Subcategorie', ...LUNI, 'Total an'];
  const rows = [[`Buget ${an}`], ['Sume în lei'], [], head];
  const sum = (filter) => {
    const m = Array(12).fill(0);
    tx.filter(filter).forEach(t => { m[t.luna - 1] += +t.suma; });
    return m.map(r2);
  };
  const totalCh = Array(12).fill(0);
  for (const c of cats.filter(c => c.tip === 'cheltuiala')) {
    const cs = subs.filter(s => s.categorie_id === c.id);
    const lines = [...cs.map(s => ({ name: s.nume, f: t => t.subcategorie_id === s.id })),
                   { name: cs.length ? '(fără subcategorie)' : '', f: t => !t.subcategorie_id || !subById[t.subcategorie_id] }];
    let first = true;
    for (const ln of lines) {
      const m = sum(t => t.tip === 'cheltuiala' && t.categorie_id === c.id && ln.f(t));
      if (ln.name === '(fără subcategorie)' && m.every(v => v === 0)) continue;
      m.forEach((v, i) => { totalCh[i] += v; });
      rows.push([first ? c.nume : '', ln.name, ...m, r2(m.reduce((a, b) => a + b, 0))]);
      first = false;
    }
  }
  // tranzacții cu categorii arhivate sau șterse din listă
  const known = new Set(cats.map(c => c.id));
  const orphan = sum(t => t.tip === 'cheltuiala' && !known.has(t.categorie_id));
  if (orphan.some(v => v)) { orphan.forEach((v, i) => { totalCh[i] += v; }); rows.push(['Altele', '', ...orphan, r2(orphan.reduce((a, b) => a + b, 0))]); }

  const tot = totalCh.map(r2);
  const line = (label, m) => [label, '', ...m, r2(m.reduce((a, b) => a + b, 0))];
  rows.push([]);
  rows.push(line('TOTAL CHELTUIT', tot));
  const card = Array(12).fill(0);
  rates.filter(r => r.an === an).forEach(r => { card[r.luna - 1] += +r.suma; });
  rows.push([]);
  rows.push(line('Card de credit (rate)', card.map(r2)));
  rows.push([]);
  const venit = Array(12).fill(0);
  for (const c of cats.filter(c => c.tip === 'venit')) {
    const m = sum(t => t.tip === 'venit' && t.categorie_id === c.id);
    m.forEach((v, i) => { venit[i] += v; });
    rows.push(line(c.nume, m));
  }
  rows.push(line('Leftover', venit.map((v, i) => r2(v - tot[i]))));
  return rows;
}

export async function exportExcel({ db, years, cats, subs }) {
  const XLSX = await loadXlsx();
  const wb = XLSX.utils.book_new();
  const { rates, purchases } = await db.card();
  const catById = Object.fromEntries(cats.map(c => [c.id, c]));
  const subById = Object.fromEntries(subs.map(s => [s.id, s]));
  const purchaseById = Object.fromEntries(purchases.map(p => [p.id, p]));
  const sorted = [...years].sort((a, b) => b - a);

  for (const an of sorted) {
    const tx = await db.transactions(an);
    const ws = XLSX.utils.aoa_to_sheet(summaryRows(an, tx, rates, cats, subs));
    ws['!cols'] = [{ wch: 22 }, { wch: 20 }, ...LUNI.map(() => ({ wch: 11 })), { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws, String(an));

    const list = [['Data', 'Tip', 'Categorie', 'Subcategorie', 'Sumă (lei)', 'Notă', 'Card de credit']];
    [...tx].sort((a, b) => a.data.localeCompare(b.data)).forEach(t => list.push([
      t.data, t.tip, catById[t.categorie_id]?.nume || '', subById[t.subcategorie_id]?.nume || '',
      +t.suma, t.nota || '', t.cumparatura_card_id ? 'da' : 'nu'
    ]));
    const wt = XLSX.utils.aoa_to_sheet(list);
    wt['!cols'] = [{ wch: 12 }, { wch: 11 }, { wch: 22 }, { wch: 20 }, { wch: 12 }, { wch: 32 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, wt, `Tranzacții ${an}`);

    const cr = [['Scadență', 'Cumpărătură', 'Rata', 'Sumă (lei)', 'Plătită']];
    rates.filter(r => r.an === an).forEach(r => {
      const p = purchaseById[r.cumparatura_id];
      cr.push([r.scadenta, p?.descriere || 'Card de credit', `${r.nr} din ${p?.nr_rate ?? ''}`, +r.suma, r.platita ? 'da' : 'nu']);
    });
    const wc = XLSX.utils.aoa_to_sheet(cr);
    wc['!cols'] = [{ wch: 12 }, { wch: 26 }, { wch: 10 }, { wch: 12 }, { wch: 9 }];
    XLSX.utils.book_append_sheet(wb, wc, `Card ${an}`);
  }
  const name = sorted.length === 1 ? `Buget ${sorted[0]}.xlsx` : 'Buget toti anii.xlsx';
  XLSX.writeFile(wb, name);
  return name;
}
