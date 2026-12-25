// Adresa proiectului Supabase și cheia publică NU stau în cod.
// Vin din linkul codului QR (după #) și se păstrează doar pe telefon.
// Format: #p=<id-proiect>&k=<cheie-publică>

const STORE = 'buget.config';

function fromHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  const p = h.get('p'), k = h.get('k');
  if (p && k && /^[a-z0-9]{10,40}$/.test(p)) return { url: `https://${p}.supabase.co`, key: k };
  return null;
}

export function getConfig() {
  const h = fromHash();
  if (h) {
    try { localStorage.setItem(STORE, JSON.stringify(h)); } catch { /* ignorat */ }
    return h;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (saved?.url && saved?.key) return saved;
  } catch { /* ignorat */ }
  return null;
}

export function clearConfig() {
  try { localStorage.removeItem(STORE); } catch { /* ignorat */ }
}
