import { createDb } from './db.js';
import { createDemoDb } from './demo.js';
import { exportExcel } from './export.js';
import { getConfig } from './config.js';

const DEMO = new URLSearchParams(location.search).has('demo');
const CONFIG = DEMO ? null : getConfig();
const db = DEMO ? createDemoDb() : (CONFIG ? createDb(CONFIG) : null);

const LUNI = ['Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie', 'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'];
const LS = ['I', 'F', 'M', 'A', 'M', 'I', 'I', 'A', 'S', 'O', 'N', 'D'];
const now = new Date();

const S = {
  session: null, loading: true, tab: 'acasa',
  an: now.getFullYear(), luna: now.getMonth() + 1,
  cats: [], subs: [], years: [], tx: [], fixed: [], card: { purchases: [], rates: [] },
  showAllCats: false, catFilter: null
};

// ---------- utilitare ----------
const $app = document.getElementById('app');
const $sheet = document.getElementById('sheet-root');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf2 = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 });
const fmt = n => nf2.format(+n || 0);
const fmt0 = n => nf0.format(Math.round(+n || 0));
const sum = arr => arr.reduce((a, b) => a + (+b || 0), 0);
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const catById = id => S.cats.find(c => c.id === id);
const subById = id => S.subs.find(s => s.id === id);
const tint = (hex, a = '2E') => hex + a;

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}

const ICONS = {
  car: 'M5 17h14M5 17v-5l2-5h10l2 5v5M5 17v2M19 17v2',
  food: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2-3 5s1 4 3 4v9',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
  plane: 'M3 12l18-8-6 18-3-8-9-2z',
  play: 'M4 5h16v12H4zM10 9l4 2-4 2z',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  gift: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13',
  book: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 5v16',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  home: 'M3 11l9-8 9 8M5 9v12h14V9',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  tag: 'M3 12V3h9l9 9-9 9zM8 8h.01',
  cash: 'M12 3v18M17 7H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6',
  ticket: 'M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3z',
  plus: 'M12 5v14M5 12h14',
  card: 'M3 6h18v12H3zM3 10h18',
  cal: 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4',
  stats: 'M4 20V10M10 20V4M16 20v-7',
  left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6',
  x: 'M6 6l12 12M18 6L6 18', check: 'M5 12l5 5 9-10',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  dl: 'M12 4v12M7 11l5 5 5-5M5 20h14',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  note: 'M5 4h14v16H5zM9 9h6M9 13h6'
};
const ico = (name, size = 22, sw = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name] || ICONS.tag}"></path></svg>`;
const catIco = (c, size = 36) => `<span class="chip-ico" style="width:${size}px;height:${size}px;background:${tint(c?.culoare || '#94A3B8')};color:${c?.culoare || '#94A3B8'}">${ico(c?.icon, Math.round(size * 0.55))}</span>`;

// ---------- date ----------
async function loadAll() {
  const [{ cats, subs }, years] = await Promise.all([db.categories(), db.years()]);
  S.cats = cats; S.subs = subs; S.years = years;
  await Promise.all([loadYear(), loadCard(), loadFixed()]);
}
async function loadYear() { S.tx = await db.transactions(S.an); }
async function loadCard() { S.card = await db.card(); }
async function loadFixed() { S.fixed = await db.fixedForMonth(S.an, S.luna); }

async function run(fn, okMsg) {
  try { await fn(); if (okMsg) toast(okMsg); }
  catch (e) { console.error(e); toast('Eroare: ' + e.message); }
  render();
}

// ---------- calcule ----------
const monthTx = () => S.tx.filter(t => t.luna === S.luna);
const totals = list => ({
  venit: sum(list.filter(t => t.tip === 'venit').map(t => t.suma)),
  cheltuit: sum(list.filter(t => t.tip === 'cheltuiala').map(t => t.suma))
});
function byCategory(list) {
  const m = new Map();
  list.filter(t => t.tip === 'cheltuiala').forEach(t => m.set(t.categorie_id, (m.get(t.categorie_id) || 0) + +t.suma));
  return [...m.entries()].map(([id, v]) => ({ cat: catById(id) || { nume: 'Altele', culoare: '#94A3B8' }, id, v })).sort((a, b) => b.v - a.v);
}
function perMonth(list, tip = 'cheltuiala') {
  const m = Array(12).fill(0);
  list.filter(t => t.tip === tip).forEach(t => { m[t.luna - 1] += +t.suma; });
  return m;
}
const ratesFor = (an, luna) => S.card.rates.filter(r => r.an === an && (luna == null || r.luna === luna));

// ---------- componente ----------
function donut(segments, total, center) {
  const R = 100, C = 2 * Math.PI * R;
  let off = 0, arcs = '';
  const gap = segments.length > 1 ? 3 : 0;
  for (const s of segments) {
    const len = total > 0 ? Math.min(C - off, s.v / total * C) : 0;
    if (len <= 0) continue;
    const draw = Math.max(1.5, len - gap);
    arcs += `<circle cx="120" cy="120" r="${R}" fill="none" stroke="${s.color}" stroke-width="22" stroke-dasharray="${draw.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}"></circle>`;
    off += len;
  }
  return `<div class="donut-wrap"><svg width="230" height="230" viewBox="0 0 240 240" role="img" aria-label="${esc(center.aria)}">
    <circle cx="120" cy="120" r="${R}" fill="none" stroke="var(--track)" stroke-width="22"></circle>${arcs}</svg>
    <div class="donut-center"><div class="small muted">${esc(center.top)}</div><div class="v">${esc(center.value)}</div><div class="small muted">${esc(center.bottom)}</div></div></div>`;
}

function bars(values, { cur = -1, colorFn, act, showVals = false } = {}) {
  const max = Math.max(...values, 1);
  return `<div class="bars" style="grid-template-columns:repeat(${values.length},minmax(0,1fr))">${values.map((v, i) => `
    <button class="bar ${i === cur ? 'cur' : ''}" ${act ? `data-act="${act}" data-i="${i}"` : 'tabindex="-1"'} aria-label="${LUNI[i]}: ${fmt(v)} lei">
      ${showVals ? `<span class="val">${v >= 1000 ? (v / 1000).toFixed(1) + 'k' : fmt0(v)}</span>` : ''}
      <span class="b" style="height:${Math.max(4, Math.round(v / max * 104))}px;background:${colorFn(i, v)}"></span>
      <span class="lbl">${LS[i]}</span></button>`).join('')}</div>`;
}

function monthNav() {
  return `<div style="display:flex;gap:8px">
    <button class="icon-btn" data-act="prevMonth" aria-label="Luna anterioară">${ico('left', 20)}</button>
    <button class="icon-btn" data-act="nextMonth" aria-label="Luna următoare">${ico('right', 20)}</button></div>`;
}

function dock() {
  const tab = (id, label, icon) => `<button class="tab ${S.tab === id ? 'on' : ''}" data-act="tab" data-tab="${id}" ${S.tab === id ? 'aria-current="page"' : ''}>${ico(icon)}${label}</button>`;
  return `<div class="dock"><div class="dock-in"><nav class="tabbar" aria-label="Meniu">
    ${tab('acasa', 'Acasă', 'home')}${tab('fixe', 'Fixe', 'cal')}${tab('card', 'Card', 'card')}${tab('stats', 'Statistici', 'stats')}</nav>
    <button class="fab" data-act="openAdd" aria-label="Adaugă cheltuială">${ico('plus', 28, 2.6)}</button></div></div>`;
}

function txItem(t) {
  const c = catById(t.categorie_id), s = subById(t.subcategorie_id);
  const d = new Date(t.data + 'T00:00:00');
  const sub = [s?.nume, t.nota, `${d.getDate()} ${LUNI[d.getMonth()].slice(0, 3).toLowerCase()}`].filter(Boolean).map(esc).join(' · ');
  const sign = t.tip === 'venit' ? '+' : '';
  return `<div class="item">${catIco(c, 40)}
    <div class="main"><div class="t">${esc(c?.nume || 'Altele')}${t.cumparatura_card_id ? ` <span class="muted small">· card</span>` : ''}</div><div class="s">${sub}</div></div>
    <div class="amt" style="${t.tip === 'venit' ? 'color:var(--green)' : ''}">${sign}${fmt(t.suma)}</div>
    <button class="del" data-act="delTx" data-id="${t.id}" aria-label="Șterge ${esc(c?.nume || '')} ${fmt(t.suma)} lei">${ico('trash', 18)}</button></div>`;
}

// ---------- ecrane ----------
function viewAcasa() {
  const mt = monthTx();
  const { venit, cheltuit } = totals(mt);
  const cats = byCategory(mt);
  const ramas = venit - cheltuit;
  const base = Math.max(venit, cheltuit);
  const center = venit > 0
    ? { top: ramas >= 0 ? 'Mai ai' : 'Ai depășit cu', value: fmt0(Math.abs(ramas)), bottom: `lei din ${fmt0(venit)}`, aria: `Ai cheltuit ${fmt(cheltuit)} din ${fmt(venit)} lei` }
    : { top: 'Cheltuit', value: fmt0(cheltuit), bottom: 'lei luna asta', aria: `Ai cheltuit ${fmt(cheltuit)} lei` };
  const pm = perMonth(S.tx);
  const allCats = S.cats.filter(c => c.tip === 'cheltuiala');
  const tiles = S.showAllCats
    ? allCats.map(c => ({ cat: c, id: c.id, v: cats.find(x => x.id === c.id)?.v || 0 })).sort((a, b) => b.v - a.v)
    : cats.slice(0, 6);
  const list = S.catFilter ? mt.filter(t => t.categorie_id === S.catFilter) : mt;
  const filterCat = S.catFilter ? catById(S.catFilter) : null;

  return `<main class="page">
    <div class="head"><div><div class="eyebrow">Bugetul lunii${DEMO ? ' · demo' : ''}</div><h1>${LUNI[S.luna - 1]} ${S.an}</h1></div>${monthNav()}</div>
    <section class="card" style="align-items:center">
      ${donut(cats.map(c => ({ v: c.v, color: c.cat.culoare })), base, center)}
      <div class="kpis">
        <div class="kpi"><div class="l">Venit</div><div class="v">${fmt0(venit)}</div></div>
        <div class="kpi"><div class="l">Cheltuit</div><div class="v">${fmt0(cheltuit)}</div></div>
        <div class="kpi"><div class="l">Economisit</div><div class="v" style="color:${ramas >= 0 ? 'var(--green)' : 'var(--red)'}">${venit > 0 ? Math.round(ramas / venit * 100) + '%' : '–'}</div></div>
      </div>
    </section>
    <section class="card">
      <div class="row-between"><h2>Cheltuieli pe luni</h2><span class="small muted">${S.an}</span></div>
      ${bars(pm, { cur: S.luna - 1, act: 'pickMonth', colorFn: i => i === S.luna - 1 ? 'var(--accent)' : '#2A2A34' })}
    </section>
    <div class="row-between" style="margin-top:6px"><h2 style="font-size:20px">Categorii</h2>
      <button class="link" data-act="toggleCats">${S.showAllCats ? 'Doar cele folosite' : `Toate ${allCats.length}`}</button></div>
    ${tiles.length ? `<div class="tiles">${tiles.map(t => `
      <button class="tile" data-act="filterCat" data-id="${t.id}" aria-pressed="${S.catFilter === t.id}" style="${S.catFilter === t.id ? `outline:2px solid ${t.cat.culoare}` : ''}">
        <div class="top">${catIco(t.cat)}<span class="small muted" style="font-weight:600">${cheltuit > 0 ? Math.round(t.v / cheltuit * 100) + '%' : ''}</span></div>
        <div><div class="n">${esc(t.cat.nume)}</div><div class="a">${fmt(t.v)}</div></div></button>`).join('')}</div>`
      : `<div class="empty">Nicio cheltuială în ${LUNI[S.luna - 1].toLowerCase()}. Apasă + ca să adaugi una.</div>`}
    <div class="row-between" style="margin-top:6px"><h2 style="font-size:20px">${filterCat ? esc(filterCat.nume) : 'Tranzacții'}</h2>
      ${filterCat ? `<button class="link" data-act="filterCat" data-id="${filterCat.id}">Toate</button>` : `<span class="small muted">${list.length}</span>`}</div>
    <div class="list">${list.length ? list.map(txItem).join('') : '<div class="empty">Nimic aici încă.</div>'}</div>
    <button class="ghost" data-act="signOut" style="margin-top:12px">${DEMO ? 'Ieși din demo' : 'Ieșire din cont'}</button>
  </main>`;
}

function viewFixe() {
  const items = [...S.fixed].sort((a, b) => (a.platita - b.platita) || ((a.plati_fixe?.ordine || 0) - (b.plati_fixe?.ordine || 0)));
  const total = sum(items.map(i => i.suma));
  const paid = sum(items.filter(i => i.platita).map(i => i.suma));
  const pct = total > 0 ? Math.round(paid / total * 100) : 0;
  const C = 2 * Math.PI * 50;
  return `<main class="page">
    <div class="head"><div><div class="eyebrow">${LUNI[S.luna - 1]} ${S.an}</div><h1>Plăți fixe</h1></div>${monthNav()}</div>
    <section class="card" style="flex-direction:row;align-items:center;gap:20px">
      <div style="position:relative;width:112px;height:112px;flex-shrink:0">
        <svg width="112" height="112" viewBox="0 0 120 120" role="img" aria-label="${pct}% plătit" style="transform:rotate(-90deg)">
          <circle cx="60" cy="60" r="50" fill="none" stroke="var(--track)" stroke-width="12"></circle>
          <circle cx="60" cy="60" r="50" fill="none" stroke="var(--green)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(pct / 100 * C).toFixed(1)} ${C.toFixed(1)}" ${pct === 0 ? 'stroke-opacity="0"' : ''}></circle></svg>
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800">${pct}%</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;min-width:0">
        <div class="small muted">Plătit luna asta</div>
        <div style="font-size:24px;font-weight:800;letter-spacing:-0.5px">${fmt(paid)} lei</div>
        <div style="font-size:14px;font-weight:600;color:${total - paid > 0 ? 'var(--amber)' : 'var(--green)'}">${total - paid > 0 ? `Mai ai ${fmt(total - paid)} lei de plătit` : 'Totul e plătit'}</div>
      </div>
    </section>
    <div class="list">${items.length ? items.map(i => {
      const c = catById(i.plati_fixe?.categorie_id);
      return `<div class="item ${i.platita ? 'dim' : ''}">${catIco(c, 40)}
        <div class="main"><div class="t">${esc(i.plati_fixe?.nume)}</div><div class="s">${fmt(i.suma)} lei</div></div>
        <button class="status ${i.platita ? 'done' : 'todo'}" data-act="toggleFixed" data-id="${i.id}" data-v="${i.platita ? 0 : 1}"
          aria-label="${i.platita ? 'Marchează neplătit' : 'Marchează plătit'}: ${esc(i.plati_fixe?.nume)}">${i.platita ? 'Plătit ✓' : 'Plătește'}</button></div>`;
    }).join('') : '<div class="empty">Nicio plată fixă activă.</div>'}</div>
    <button class="ghost" data-act="openFixedEdit">${ico('edit', 18)} Modifică plățile fixe</button>
  </main>`;
}

function viewCard() {
  const thisMonth = ratesFor(S.an, S.luna);
  const due = sum(thisMonth.map(r => r.suma));
  const dueOpen = sum(thisMonth.filter(r => !r.platita).map(r => r.suma));
  const debt = sum(S.card.rates.filter(r => !r.platita).map(r => r.suma));
  const yearRates = ratesFor(S.an);
  const pm = Array(12).fill(0); yearRates.forEach(r => { pm[r.luna - 1] += +r.suma; });
  const paidYear = sum(yearRates.filter(r => r.platita).map(r => r.suma));
  const totYear = sum(pm);
  const purchases = S.card.purchases.map(p => {
    const rs = S.card.rates.filter(r => r.cumparatura_id === p.id);
    return { p, rs, paid: rs.filter(r => r.platita).length, open: rs.some(r => !r.platita) };
  }).sort((a, b) => (b.open - a.open) || b.p.data.localeCompare(a.p.data));
  return `<main class="page">
    <div class="head"><div><div class="eyebrow">${LUNI[S.luna - 1]} ${S.an}</div><h1>Card de credit</h1></div>${monthNav()}</div>
    <section class="card">
      <div class="two">
        <div><div class="small muted">De plătit luna asta</div><div style="font-size:30px;font-weight:800">${fmt0(due)} <span class="unit" style="font-size:15px">lei</span></div></div>
        <div><div class="small muted">Datorie rămasă</div><div style="font-size:30px;font-weight:800;color:${debt > 0 ? 'var(--red)' : 'var(--green)'}">${fmt0(debt)} <span class="unit" style="font-size:15px">lei</span></div></div>
      </div>
      <div class="hbar"><div class="track" style="height:10px"><div class="fill" style="width:${totYear > 0 ? paidYear / totYear * 100 : 0}%;background:var(--green)"></div></div></div>
      <div class="row-between small muted"><span>Plătit în ${S.an}: ${fmt0(paidYear)}</span><span>Total pe an: ${fmt0(totYear)}</span></div>
      ${dueOpen > 0 ? `<button class="primary" data-act="payCard">${ico('check', 20, 2.6)} Am plătit rata lunii (${fmt(dueOpen)} lei)</button>` : ''}
    </section>
    <section class="card">
      <div class="row-between"><h2>Rate pe luni</h2><span class="small muted">${S.an}</span></div>
      ${bars(pm, { cur: S.luna - 1, act: 'pickMonth', showVals: true, colorFn: i => {
        const rs = yearRates.filter(r => r.luna === i + 1);
        if (i === S.luna - 1) return 'var(--red)';
        return rs.length && rs.every(r => r.platita) ? '#3F4A45' : 'rgba(248,113,113,0.4)';
      } })}
      <div class="legend"><span><i class="sw" style="background:#3F4A45"></i>Plătit</span><span><i class="sw" style="background:var(--red)"></i>Luna aleasă</span><span><i class="sw" style="background:rgba(248,113,113,0.4)"></i>De plătit</span></div>
    </section>
    <div class="row-between" style="margin-top:4px"><h2 style="font-size:20px">Cumpărături pe card</h2><button class="link" data-act="openAdd" data-card="1">+ Adaugă</button></div>
    <div class="list">${purchases.length ? purchases.map(({ p, rs, paid }) => {
      const c = catById(p.categorie_id);
      return `<div class="item" style="flex-direction:column;align-items:stretch;gap:10px;padding:14px 16px">
        <div style="display:flex;align-items:center;gap:12px">${catIco(c, 40)}
          <div class="main"><div class="t">${esc(p.descriere || c?.nume || 'Cumpărătură')}</div><div class="s">${esc(c?.nume || '')} · ${p.nr_rate > 1 ? `rata ${paid} din ${p.nr_rate}` : (paid ? 'plătită' : 'o singură plată')}</div></div>
          <div style="text-align:right"><div class="amt">${fmt(rs[0]?.suma || p.suma_totala)}</div><div class="small muted">${p.nr_rate > 1 ? 'pe lună' : 'total'}</div></div>
          <button class="del" data-act="delPurchase" data-id="${p.id}" aria-label="Șterge cumpărătura ${esc(p.descriere || '')}">${ico('trash', 18)}</button></div>
        ${p.nr_rate > 1 ? `<div class="dots" aria-hidden="true">${rs.map(r => `<i class="${r.platita ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div>`;
    }).join('') : '<div class="empty">Nicio cumpărătură pe card. Pe ecranul de adăugare, pornește „Plătit cu cardul de credit”.</div>'}</div>
  </main>`;
}

function viewStats() {
  const { venit, cheltuit } = totals(S.tx);
  const yearRates = ratesFor(S.an);
  const cardTot = sum(yearRates.map(r => r.suma));
  const pm = perMonth(S.tx);
  const active = pm.filter(v => v > 0);
  const avg = active.length ? sum(active) / active.length : 0;
  const cats = byCategory(S.tx);
  const max = cats[0]?.v || 1;
  const years = [...new Set([...S.years, S.an])].sort((a, b) => a - b);
  return `<main class="page">
    <div class="head"><div><div class="eyebrow">Statistici</div><h1>Anul ${S.an}</h1></div>
      <div style="display:flex;gap:8px"><button class="icon-btn" data-act="prevYear" aria-label="Anul anterior">${ico('left', 20)}</button>
      <button class="icon-btn" data-act="nextYear" aria-label="Anul următor">${ico('right', 20)}</button></div></div>
    ${years.length > 1 ? `<div class="seg" style="align-self:flex-start">${years.map(y => `<button class="${y === S.an ? 'on' : ''}" data-act="pickYear" data-y="${y}">${y}</button>`).join('')}</div>` : ''}
    <section class="card">
      <div class="small muted">Total cheltuit pe an</div>
      <div class="big">${fmt(cheltuit)} <span class="unit">lei</span></div>
      <div class="hbar"><div class="track" style="height:10px"><div class="fill" style="width:${venit > 0 ? Math.min(100, cheltuit / venit * 100) : 0}%;background:var(--accent)"></div></div></div>
      <div class="small muted">${venit > 0 ? `${Math.round(cheltuit / venit * 100)}% din venitul de ${fmt0(venit)} lei · rămas ${fmt0(venit - cheltuit)} lei` : 'Niciun venit trecut anul acesta'}</div>
    </section>
    <div class="two">
      <section class="card" style="gap:4px;padding:16px">${catIco({ culoare: '#34D399', icon: 'cash' }, 32)}<div class="small muted" style="margin-top:6px">Venit</div><div style="font-size:20px;font-weight:700">${fmt0(venit)}</div></section>
      <section class="card" style="gap:4px;padding:16px">${catIco({ culoare: '#F87171', icon: 'card' }, 32)}<div class="small muted" style="margin-top:6px">Card de credit</div><div style="font-size:20px;font-weight:700">${fmt0(cardTot)}</div></section>
    </div>
    <section class="card">
      <div class="row-between"><h2>Cheltuit pe luni</h2><span class="small muted">medie ${fmt0(avg)}</span></div>
      ${bars(pm, { cur: S.an === now.getFullYear() ? now.getMonth() : -1, colorFn: () => 'var(--accent)' })}
    </section>
    <section class="card">
      <h2>Pe categorii, tot anul</h2>
      ${cats.length ? cats.map(c => `<div class="hbar">
        <div class="row-between" style="font-size:15px"><span style="display:flex;align-items:center;gap:8px;font-weight:500"><i class="dot" style="background:${c.cat.culoare}"></i>${esc(c.cat.nume)}</span><span style="font-weight:700">${fmt(c.v)}</span></div>
        <div class="track"><div class="fill" style="width:${Math.max(1.5, c.v / max * 100)}%;background:${c.cat.culoare}"></div></div></div>`).join('') : '<div class="empty">Nicio cheltuială în acest an.</div>'}
    </section>
    <section class="card">
      <h2>Export în Excel</h2>
      <div class="note">Câte o foaie pe an, ca tabelul vechi: rezumat pe categorii și luni, lista de tranzacții și ratele cardului.</div>
      <button class="primary" data-act="export" data-scope="an">${ico('dl', 20)} Exportă ${S.an}</button>
      <button class="ghost" data-act="export" data-scope="toti">Exportă toți anii</button>
    </section>
  </main>`;
}

function viewLogin(mode = 'in', msg = '') {
  return `<main class="login">
    <img class="logo" src="icons/icon-180.png" alt="">
    <h1>Buget</h1>
    <div class="note">${mode === 'in' ? 'Intră în cont ca să-ți vezi bugetul.' : 'Fă-ți contul. Primești un email de confirmare.'}</div>
    <form id="loginForm" style="display:flex;flex-direction:column;gap:10px" data-mode="${mode}">
      <label class="field"><span class="sr" style="position:absolute;left:-9999px">Email</span><input name="email" type="email" autocomplete="email" placeholder="Email" required></label>
      <label class="field"><span class="sr" style="position:absolute;left:-9999px">Parolă</span><input name="password" type="password" autocomplete="${mode === 'in' ? 'current-password' : 'new-password'}" placeholder="Parolă" minlength="6" required></label>
      <div class="err" id="loginErr">${esc(msg)}</div>
      <button class="primary" type="submit">${mode === 'in' ? 'Intră' : 'Creează contul'}</button>
    </form>
    <button class="link" data-act="loginMode" data-mode="${mode === 'in' ? 'up' : 'in'}">${mode === 'in' ? 'Nu ai cont? Creează unul' : 'Am deja cont'}</button>
    <a class="link" href="?demo=1" style="text-decoration:none">Vezi o demonstrație</a>
  </main>`;
}

// ---------- foaia „Adaugă” ----------
const A = {};
function openAdd(card = false) {
  const today = new Date();
  const d = (S.an === today.getFullYear() && S.luna === today.getMonth() + 1) ? today : new Date(S.an, S.luna - 1, 1);
  const firstCat = S.cats.find(c => c.tip === 'cheltuiala');
  Object.assign(A, { tip: 'cheltuiala', suma: '', cat: firstCat?.id, sub: null, data: iso(d), nota: '', card, rate: 1 });
  renderSheet();
  setTimeout(() => document.getElementById('amt')?.focus(), 50);
}
function closeSheet() { $sheet.innerHTML = ''; }
function nextMonthFirst(isoDate) {
  const d = new Date(isoDate + 'T00:00:00');
  return iso(new Date(d.getFullYear(), d.getMonth() + 1, 1));
}
function ccInfoText(val) {
  const fd = new Date(nextMonthFirst(A.data) + 'T00:00:00');
  const head = A.rate > 1 ? `${A.rate} × ${fmt(val / A.rate)} lei` : `${fmt(val)} lei, o singură plată`;
  return `${head}, din ${LUNI[fd.getMonth()].toLowerCase()} ${fd.getFullYear()} · intră singur la „Card”`;
}
function renderSheet() {
  const cats = S.cats.filter(c => c.tip === A.tip);
  if (!cats.some(c => c.id === A.cat)) { A.cat = cats[0]?.id; A.sub = null; }
  const subs = S.subs.filter(s => s.categorie_id === A.cat);
  const val = parseFloat(String(A.suma).replace(/\./g, '').replace(',', '.')) || 0;
  $sheet.innerHTML = `<div class="sheet-back" data-act="closeSheet"><div class="sheet" role="dialog" aria-modal="true" aria-label="Adaugă" data-stop>
    <div class="grab"></div>
    <div style="display:flex;align-items:center;justify-content:space-between">
      <button class="icon-btn" data-act="closeSheet" aria-label="Închide">${ico('x', 20)}</button>
      <div class="seg" style="width:220px"><button class="${A.tip === 'cheltuiala' ? 'on' : ''}" data-act="addTip" data-v="cheltuiala">Cheltuială</button><button class="${A.tip === 'venit' ? 'on' : ''}" data-act="addTip" data-v="venit">Venit</button></div>
      <div style="width:44px"></div></div>
    <label class="amount"><span style="position:absolute;left:-9999px">Suma în lei</span><input id="amt" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(A.suma)}"><span class="unit">lei</span></label>
    <div class="cats" role="radiogroup" aria-label="Categorie">${cats.map(c => `
      <button class="cat ${c.id === A.cat ? 'on' : ''}" role="radio" aria-checked="${c.id === A.cat}" data-act="addCat" data-id="${c.id}">
        <span class="c" style="background:${tint(c.culoare, c.id === A.cat ? '40' : '22')};color:${c.culoare};border-color:${c.id === A.cat ? c.culoare : 'transparent'}">${ico(c.icon, 24)}</span>${esc(c.nume)}</button>`).join('')}</div>
    ${subs.length ? `<div class="chips" role="radiogroup" aria-label="Subcategorie">${subs.map(s => {
      const c = catById(A.cat); const on = s.id === A.sub;
      return `<button class="chip" role="radio" aria-checked="${on}" data-act="addSub" data-id="${s.id}" style="${on ? `background:${c.culoare};color:#0B0B0F;font-weight:700` : ''}">${esc(s.nume)}</button>`;
    }).join('')}</div>` : ''}
    <div class="two">
      <label class="field">${ico('cal', 18)}<span style="position:absolute;left:-9999px">Data</span><input id="addDate" type="date" value="${A.data}"></label>
      <label class="field">${ico('note', 18)}<span style="position:absolute;left:-9999px">Notă</span><input id="addNote" placeholder="Notă" value="${esc(A.nota)}" maxlength="120"></label>
    </div>
    ${A.tip === 'cheltuiala' ? `<div class="card" style="padding:14px 16px;gap:12px;border-radius:20px">
      <div style="display:flex;align-items:center;gap:12px">${catIco({ culoare: '#F87171', icon: 'card' })}
        <span id="ccLbl" style="flex:1;font-size:15px;font-weight:600">Plătit cu cardul de credit</span>
        <button class="switch" role="switch" aria-checked="${A.card}" aria-labelledby="ccLbl" data-act="addCard"><span></span></button></div>
      ${A.card ? `<div style="display:flex;align-items:center;gap:8px"><span class="small muted" style="width:40px">Rate</span>
        <div class="seg" style="flex:1">${[1, 3, 6, 12].map(n => `<button class="${A.rate === n ? 'on' : ''}" data-act="addRate" data-v="${n}">${n}</button>`).join('')}</div></div>
        <div class="small muted" id="ccInfo">${esc(ccInfoText(val))}</div>` : ''}
    </div>` : ''}
    <button class="primary" data-act="saveAdd" ${val > 0 && A.cat ? '' : 'disabled'}>${ico('check', 20, 2.6)} Salvează</button>
  </div></div>`;
}

async function saveAdd() {
  const val = Math.round((parseFloat(String(A.suma).replace(/\./g, '').replace(',', '.')) || 0) * 100) / 100;
  if (!(val > 0) || !A.cat) return;
  const btn = $sheet.querySelector('[data-act="saveAdd"]'); if (btn) btn.disabled = true;
  try {
    if (A.card && A.tip === 'cheltuiala') {
      await db.addCardPurchase({ data: A.data, descriere: A.nota || null, suma_totala: val, nr_rate: A.rate, prima_rata: nextMonthFirst(A.data), categorie_id: A.cat, subcategorie_id: A.sub });
    } else {
      await db.addTransaction({ data: A.data, tip: A.tip, suma: val, categorie_id: A.cat, subcategorie_id: A.sub, nota: A.nota || null });
    }
    const y = +A.data.slice(0, 4);
    if (!S.years.includes(y)) S.years.push(y);
    closeSheet();
    await Promise.all([loadYear(), loadCard()]);
    toast(A.tip === 'venit' ? 'Venit adăugat' : (A.card ? 'Adăugat pe card' : 'Cheltuială adăugată'));
  } catch (e) { console.error(e); toast('Eroare: ' + e.message); if (btn) btn.disabled = false; }
  render();
}

// ---------- foaia „Plăți fixe” ----------
async function openFixedEdit() {
  const list = await db.fixedTemplates();
  const cats = S.cats.filter(c => c.tip === 'cheltuiala');
  $sheet.innerHTML = `<div class="sheet-back" data-act="closeSheet"><div class="sheet" role="dialog" aria-modal="true" aria-label="Plăți fixe" data-stop>
    <div class="grab"></div>
    <div class="row-between"><h2 style="font-size:20px">Plăți fixe</h2><button class="icon-btn" data-act="closeSheet" aria-label="Închide">${ico('x', 20)}</button></div>
    <div class="note">Sumele noi se aplică din luna următoare care nu a fost încă generată. Ce oprești nu mai apare.</div>
    <div class="list" id="fxList">${list.map(f => `<div class="item" data-fid="${f.id}">
      <div class="main"><div class="t">${esc(f.nume)}</div><div class="s">${esc(catById(f.categorie_id)?.nume || '')}</div></div>
      <label class="field" style="width:120px;height:42px;padding:0 10px"><span style="position:absolute;left:-9999px">Suma pentru ${esc(f.nume)}</span><input data-fx="suma" inputmode="decimal" value="${String(f.suma).replace('.', ',')}" style="text-align:right"></label>
      <button class="switch" role="switch" aria-checked="${f.activa}" aria-label="Activă: ${esc(f.nume)}" data-act="fxActive"><span></span></button></div>`).join('')}</div>
    <div class="card" style="gap:10px">
      <h2>Adaugă o plată fixă</h2>
      <label class="field"><span style="position:absolute;left:-9999px">Nume</span><input id="fxName" placeholder="Nume, de ex. Netflix" maxlength="60"></label>
      <div class="two">
        <label class="field"><span style="position:absolute;left:-9999px">Suma</span><input id="fxSum" inputmode="decimal" placeholder="Suma"></label>
        <label class="field" style="padding:0 8px"><span style="position:absolute;left:-9999px">Categorie</span><select id="fxCat" style="flex:1;background:transparent;border:none;font-size:15px">${cats.map(c => `<option value="${c.id}">${esc(c.nume)}</option>`).join('')}</select></label>
      </div>
      <button class="ghost" data-act="fxAdd">${ico('plus', 18)} Adaugă</button>
    </div>
    <button class="primary" data-act="fxSave">${ico('check', 20, 2.6)} Salvează</button>
  </div></div>`;
}
async function fxSave() {
  const rows = [...$sheet.querySelectorAll('[data-fid]')];
  try {
    for (const r of rows) {
      const suma = parseFloat(r.querySelector('[data-fx="suma"]').value.replace(',', '.'));
      const activa = r.querySelector('.switch').getAttribute('aria-checked') === 'true';
      if (!(suma >= 0)) continue;
      await db.updateFixedTemplate(+r.dataset.fid, { suma, activa });
    }
    closeSheet(); toast('Plăți fixe salvate');
  } catch (e) { toast('Eroare: ' + e.message); }
}
async function fxAdd() {
  const nume = $sheet.querySelector('#fxName').value.trim();
  const suma = parseFloat($sheet.querySelector('#fxSum').value.replace(',', '.'));
  const categorie_id = +$sheet.querySelector('#fxCat').value;
  if (!nume || !(suma >= 0)) { toast('Scrie numele și suma'); return; }
  try {
    await db.addFixedTemplate({ nume, suma, categorie_id, de_la: `${S.an}-${pad(S.luna)}-01` });
    await loadFixed(); render(); await openFixedEdit(); toast('Plată fixă adăugată');
  } catch (e) { toast('Eroare: ' + e.message); }
}

// ---------- acțiuni ----------
async function setMonth(an, luna) {
  const yearChanged = an !== S.an;
  S.an = an; S.luna = luna; S.catFilter = null;
  await run(async () => { await Promise.all([yearChanged ? loadYear() : null, loadFixed()]); });
}
const actions = {
  tab: el => { S.tab = el.dataset.tab; render(); scrollTo(0, 0); },
  prevMonth: () => setMonth(S.luna === 1 ? S.an - 1 : S.an, S.luna === 1 ? 12 : S.luna - 1),
  nextMonth: () => setMonth(S.luna === 12 ? S.an + 1 : S.an, S.luna === 12 ? 1 : S.luna + 1),
  pickMonth: el => setMonth(S.an, +el.dataset.i + 1),
  prevYear: () => setMonth(S.an - 1, S.luna),
  nextYear: () => setMonth(S.an + 1, S.luna),
  pickYear: el => setMonth(+el.dataset.y, S.luna),
  toggleCats: () => { S.showAllCats = !S.showAllCats; render(); },
  filterCat: el => { const id = +el.dataset.id; S.catFilter = S.catFilter === id ? null : id; render(); },
  delTx: async el => {
    const t = S.tx.find(x => x.id === +el.dataset.id); if (!t) return;
    const what = t.cumparatura_card_id ? 'Ștergi cumpărătura de pe card, cu toate ratele ei?' : t.plata_fixa_luna_id ? 'Marchezi plata fixă ca neplătită?' : `Ștergi ${fmt(t.suma)} lei (${catById(t.categorie_id)?.nume || ''})?`;
    if (!confirm(what)) return;
    await run(async () => { await db.deleteTransaction(t); await Promise.all([loadYear(), loadCard(), loadFixed()]); }, 'Șters');
  },
  delPurchase: async el => {
    if (!confirm('Ștergi cumpărătura de pe card, cu toate ratele ei?')) return;
    await run(async () => { await db.deleteTransaction({ cumparatura_card_id: +el.dataset.id }); await Promise.all([loadYear(), loadCard()]); }, 'Șters');
  },
  toggleFixed: el => run(async () => { await db.setFixedPaid(+el.dataset.id, el.dataset.v === '1'); await Promise.all([loadFixed(), loadYear()]); }),
  payCard: () => run(async () => { await db.payCardMonth(S.an, S.luna); await loadCard(); }, 'Rata lunii e marcată plătită'),
  openFixedEdit: () => openFixedEdit(),
  fxActive: el => el.setAttribute('aria-checked', el.getAttribute('aria-checked') === 'true' ? 'false' : 'true'),
  fxSave: async () => { await fxSave(); await run(loadFixed); },
  fxAdd: () => fxAdd(),
  openAdd: el => openAdd(el.dataset.card === '1'),
  closeSheet: () => closeSheet(),
  addTip: el => { A.tip = el.dataset.v; A.cat = null; A.sub = null; renderSheet(); },
  addCat: el => { A.cat = +el.dataset.id; A.sub = null; renderSheet(); },
  addSub: el => { const id = +el.dataset.id; A.sub = A.sub === id ? null : id; renderSheet(); },
  addCard: () => { A.card = !A.card; renderSheet(); },
  addRate: el => { A.rate = +el.dataset.v; renderSheet(); },
  saveAdd: () => saveAdd(),
  export: async el => {
    const years = el.dataset.scope === 'an' ? [S.an] : [...new Set([...S.years, S.an])];
    toast('Pregătesc fișierul…');
    try { const name = await exportExcel({ db, years, cats: S.cats, subs: S.subs }); toast(`Gata: ${name}`); }
    catch (e) { console.error(e); toast('Eroare la export: ' + e.message); }
  },
  signOut: async () => { await db.signOut(); S.session = null; render(); },
  loginMode: el => { $app.innerHTML = viewLogin(el.dataset.mode); }
};

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  // un clic pe fundalul foii o închide; un clic în interiorul ei, nu
  if (el.classList.contains('sheet-back') && ev.target.closest('.sheet')) return;
  const fn = actions[el.dataset.act];
  if (fn) { ev.preventDefault(); fn(el, ev); }
});
document.addEventListener('input', ev => {
  if (ev.target.id === 'amt') {
    A.suma = ev.target.value.replace(/[^\d.,]/g, '');
    if (ev.target.value !== A.suma) ev.target.value = A.suma;
    const val = parseFloat(A.suma.replace(/\./g, '').replace(',', '.')) || 0;
    const btn = $sheet.querySelector('[data-act="saveAdd"]'); if (btn) btn.disabled = !(val > 0 && A.cat);
    const info = document.getElementById('ccInfo');
    if (info) info.textContent = ccInfoText(val);
  }
  if (ev.target.id === 'addNote') A.nota = ev.target.value;
  if (ev.target.id === 'addDate') A.data = ev.target.value || A.data;
});
document.addEventListener('change', ev => { if (ev.target.id === 'addDate') { A.data = ev.target.value || A.data; renderSheet(); } });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && $sheet.innerHTML) closeSheet(); });
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'loginForm') return;
  ev.preventDefault();
  const f = ev.target, mode = f.dataset.mode;
  const email = f.email.value.trim(), password = f.password.value;
  const err = document.getElementById('loginErr');
  const btn = f.querySelector('button'); btn.disabled = true; err.textContent = '';
  try {
    if (mode === 'in') {
      const r = await db.signIn(email, password);
      S.session = r.session || await db.session();
      S.loading = true; render(); await loadAll(); S.loading = false; render();
    } else {
      const r = await db.signUp(email, password);
      if (r.session) { S.session = r.session; S.loading = true; render(); await loadAll(); S.loading = false; render(); }
      else $app.innerHTML = viewLogin('in', '').replace('Intră în cont ca să-ți vezi bugetul.', 'Ți-am trimis un email. Apasă linkul din el, apoi intră aici cu emailul și parola.');
    }
  } catch (e) {
    const m = /Invalid login/i.test(e.message) ? 'Email sau parolă greșită.' : /not confirmed/i.test(e.message) ? 'Confirmă întâi contul din emailul primit.' : e.message;
    err.textContent = m; btn.disabled = false;
  }
});

// ---------- randare ----------
function render() {
  if (!S.session) { if (!document.getElementById('loginForm')) $app.innerHTML = viewLogin(); return; }
  if (S.loading) { $app.innerHTML = '<div class="spinner" role="progressbar" aria-label="Se încarcă"></div>'; return; }
  const v = { acasa: viewAcasa, fixe: viewFixe, card: viewCard, stats: viewStats }[S.tab]();
  $app.innerHTML = v + dock();
}

function viewSetup() {
  return `<main class="login">
    <img class="logo" src="icons/icon-180.png" alt="">
    <h1>Buget</h1>
    <div class="note">Aplicația nu e încă legată de baza ta de date. Deschide-o o dată din codul QR primit, apoi o poți adăuga pe ecranul principal.</div>
    <a class="link" href="?demo=1" style="text-decoration:none">Vezi o demonstrație</a>
  </main>`;
}

async function start() {
  if (!db) { $app.innerHTML = viewSetup(); return; }
  render();
  try {
    S.session = await db.session();
    if (S.session) { await loadAll(); }
  } catch (e) { console.error(e); toast('Eroare: ' + e.message); }
  S.loading = false;
  render();
  db.onAuth(async session => {
    const had = !!S.session;
    S.session = session;
    if (session && !had) { S.loading = true; render(); await run(loadAll); S.loading = false; render(); }
    if (!session && had) render();
  });
}
start();
