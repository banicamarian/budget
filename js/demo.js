// Mod demonstrativ (?demo=1): aceeași interfață ca db.js, cu date ținute în memorie.
// Folosit pentru previzualizare și teste, fără cont și fără internet.

const CATS = [
  ['Car', '#60A5FA', 'car', ['Maintenance', 'Taxes', 'Fuel & Parking']],
  ['Food', '#FB923C', 'food', ['Out (fun)', 'Out (work)', 'Order', 'Groceries']],
  ['Personal', '#F472B6', 'person', ['Healthcare', 'Sport', 'Clothes', 'Others']],
  ['Holidays', '#22D3EE', 'plane', []],
  ['Subscription', '#FBBF24', 'play', ['DIGI', 'YouTube', 'Others']],
  ['Investment', '#34D399', 'trend', ['XTB', 'ESPP', 'Tax', 'Tech']],
  ['Other', '#94A3B8', 'gift', ['Presents', 'Public transport']],
  ['Education', '#2DD4BF', 'book', ['General']],
  ['Taxes', '#F87171', 'receipt', ['Apartment']],
  ['Home', '#A78BFA', 'home', ['Apă', 'Gaze', 'Electricitate', 'Întreținere']],
  ['Locuință & asigurări', '#7C83FF', 'shield', ['Rata apartament', 'Plată anticipată', 'Asigurare viață', 'Asigurare casă']],
  ['NoLabel', '#6B7280', 'tag', []]
];

export function createDemoDb() {
  let seq = 1;
  const id = () => seq++;
  const cats = [], subs = [], tx = [], fixed = [], fixedMonth = [], purchases = [], rates = [];
  const ym = d => ({ an: +d.slice(0, 4), luna: +d.slice(5, 7) });

  CATS.forEach(([nume, culoare, icon, ss], i) => {
    const c = { id: id(), nume, tip: 'cheltuiala', culoare, icon, ordine: i + 1, arhivata: false };
    cats.push(c);
    ss.forEach((s, j) => subs.push({ id: id(), categorie_id: c.id, nume: s, ordine: j + 1, arhivata: false }));
  });
  [['Salary', '#34D399', 'cash'], ['Meal vouchers', '#FBBF24', 'ticket'], ['Others', '#94A3B8', 'plus']]
    .forEach(([nume, culoare, icon], i) => cats.push({ id: id(), nume, tip: 'venit', culoare, icon, ordine: i + 1, arhivata: false }));

  const cat = n => cats.find(c => c.nume === n && c.tip === 'cheltuiala') || cats.find(c => c.nume === n);
  const sub = (c, n) => subs.find(s => s.categorie_id === cat(c).id && s.nume === n);

  function insertTx(t) {
    const row = { id: id(), nota: null, subcategorie_id: null, cumparatura_card_id: null, plata_fixa_luna_id: null, tip: 'cheltuiala', ...t, ...ym(t.data) };
    row.suma = Math.round(+row.suma * 100) / 100;
    tx.push(row);
    return row;
  }

  [['Rata apartament', 2500, 'Locuință & asigurări', 'Rata apartament'], ['Asigurare viață', 120, 'Locuință & asigurări', 'Asigurare viață'],
   ['Asigurare casă', 60, 'Locuință & asigurări', 'Asigurare casă'], ['XTB', 300, 'Investment', 'XTB'],
   ['Tax investiții', 100, 'Investment', 'Tax'], ['YouTube', 30, 'Subscription', 'YouTube']]
    .forEach(([nume, suma, c, s], i) => fixed.push({ id: id(), nume, suma, categorie_id: cat(c).id, subcategorie_id: sub(c, s).id, zi_scadenta: null, de_la: '2026-01-01', pana_la: null, activa: true, ordine: i + 1 }));

  function genFixed(an, luna) {
    for (const f of fixed.filter(f => f.activa)) {
      if (!fixedMonth.some(m => m.plata_fixa_id === f.id && m.an === an && m.luna === luna))
        fixedMonth.push({ id: id(), plata_fixa_id: f.id, an, luna, suma: f.suma, platita: false, platita_la: null });
    }
  }
  function payFixed(m, platita) {
    if (platita && !m.platita) {
      const f = fixed.find(x => x.id === m.plata_fixa_id);
      insertTx({ data: `${m.an}-${String(m.luna).padStart(2, '0')}-01`, suma: m.suma, categorie_id: f.categorie_id, subcategorie_id: f.subcategorie_id, nota: f.nume, plata_fixa_luna_id: m.id });
    }
    if (!platita && m.platita) {
      const i = tx.findIndex(t => t.plata_fixa_luna_id === m.id);
      if (i >= 0) tx.splice(i, 1);
    }
    m.platita = platita;
  }
  function addPurchase(p) {
    const row = { id: id(), descriere: null, subcategorie_id: null, ...p };
    purchases.push(row);
    insertTx({ data: p.data, suma: p.suma_totala, categorie_id: p.categorie_id, subcategorie_id: p.subcategorie_id,
      nota: (p.descriere || 'Card de credit') + (p.nr_rate > 1 ? ` (${p.nr_rate} rate)` : ''), cumparatura_card_id: row.id });
    const rata = Math.round(p.suma_totala / p.nr_rate * 100) / 100;
    for (let i = 1; i <= p.nr_rate; i++) {
      const d = new Date(p.prima_rata + 'T00:00:00');
      d.setMonth(d.getMonth() + i - 1);
      const s = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      const suma = i === p.nr_rate ? Math.round((p.suma_totala - rata * (p.nr_rate - 1)) * 100) / 100 : rata;
      rates.push({ id: id(), cumparatura_id: row.id, nr: i, scadenta: s, ...ym(s), suma, platita: false });
    }
    return row;
  }

  // Date de exemplu, inventate
  const seed = [
    ['Car', 'Maintenance', [300, 150, 150, 150, 150, 150, 150, 150, 150, 150, 150, 150]], ['Food', 'Groceries', Array(12).fill(1200)],
    ['Car', 'Fuel & Parking', Array(12).fill(400)], ['Personal', 'Healthcare', Array(12).fill(100)], ['Food', 'Out (fun)', [200, 150, 300, 250, 200, 350, 400, 300, 250, 200, 300, 500]],
    ['Holidays', null, [0, 0, 0, 0, 0, 0, 2000, 1500]], ['Other', 'Presents', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 800]]
  ];
  for (const [c, s, vals] of seed) vals.forEach((v, i) => v > 0 && insertTx({ data: `2026-${String(i + 1).padStart(2, '0')}-05`, suma: v, categorie_id: cat(c).id, subcategorie_id: s ? sub(c, s).id : null }));
  for (let l = 1; l <= 12; l++) {
    insertTx({ data: `2026-${String(l).padStart(2, '0')}-01`, tip: 'venit', suma: 10000, categorie_id: cat('Salary').id });
    genFixed(2026, l);
    fixedMonth.filter(m => m.an === 2026 && m.luna === l && (l < 12 || m.plata_fixa_id !== fixed[2].id)).forEach(m => payFixed(m, true));
  }
  addPurchase({ data: '2026-06-10', descriere: 'Electronice', suma_totala: 2400, nr_rate: 12, prima_rata: '2026-07-01', categorie_id: cat('Personal').id, subcategorie_id: sub('Personal', 'Others').id });
  addPurchase({ data: '2026-11-20', descriere: 'Vacanță', suma_totala: 327, nr_rate: 3, prima_rata: '2026-12-01', categorie_id: cat('Holidays').id, subcategorie_id: null });
  rates.filter(r => r.scadenta < '2026-12-01').forEach(r => { r.platita = true; });

  const clone = x => JSON.parse(JSON.stringify(x));
  const user = { id: 'demo', email: 'demo@buget' };

  return {
    demo: true,
    async session() { return { user }; },
    onAuth() {},
    async signIn() { return { user }; },
    async signUp() { return { user }; },
    async signOut() { location.search = ''; },
    async categories() { return clone({ cats, subs }); },
    async years() { return [...new Set([...tx.map(t => t.an), ...rates.map(r => r.an)])]; },
    async transactions(an) { return clone(tx.filter(t => t.an === an).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id)); },
    async addTransaction(t) { return clone(insertTx(t)); },
    async deleteTransaction(t) {
      if (t.cumparatura_card_id) {
        const pid = t.cumparatura_card_id;
        purchases.splice(purchases.findIndex(p => p.id === pid), 1);
        for (let i = rates.length - 1; i >= 0; i--) if (rates[i].cumparatura_id === pid) rates.splice(i, 1);
        tx.splice(tx.findIndex(x => x.cumparatura_card_id === pid), 1);
      } else if (t.plata_fixa_luna_id) {
        payFixed(fixedMonth.find(m => m.id === t.plata_fixa_luna_id), false);
      } else {
        tx.splice(tx.findIndex(x => x.id === t.id), 1);
      }
    },
    async addCardPurchase(p) { return clone(addPurchase(p)); },
    async card() { return clone({ purchases, rates: [...rates].sort((a, b) => a.scadenta.localeCompare(b.scadenta)) }); },
    async payCardMonth(an, luna) { rates.filter(r => r.an === an && r.luna === luna).forEach(r => { r.platita = true; }); },
    async setRatePaid(rid, platita) { rates.find(r => r.id === rid).platita = platita; },
    async fixedForMonth(an, luna) {
      genFixed(an, luna);
      return clone(fixedMonth.filter(m => m.an === an && m.luna === luna).map(m => {
        const f = fixed.find(x => x.id === m.plata_fixa_id);
        return { ...m, plati_fixe: { nume: f.nume, categorie_id: f.categorie_id, ordine: f.ordine } };
      }));
    },
    async setFixedPaid(mid, platita) { payFixed(fixedMonth.find(m => m.id === mid), platita); },
    async fixedTemplates() { return clone(fixed); },
    async updateFixedTemplate(fid, fields) { Object.assign(fixed.find(f => f.id === fid), fields); },
    async addFixedTemplate(f) { const row = { id: id(), activa: true, ordine: fixed.length + 1, subcategorie_id: null, ...f }; fixed.push(row); return clone(row); }
  };
}
