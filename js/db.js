// Stratul de date: toate apelurile către Supabase trec pe aici.

function check({ data, error }) {
  if (error) throw new Error(error.message || String(error));
  return data;
}

export function createDb({ url, key }) {
  const sb = window.supabase.createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  return {
    demo: false,

    async session() {
      return check(await sb.auth.getSession()).session;
    },
    onAuth(cb) {
      sb.auth.onAuthStateChange((_ev, session) => cb(session));
    },
    async signIn(email, password) {
      return check(await sb.auth.signInWithPassword({ email, password }));
    },
    async signUp(email, password) {
      const redirect = location.origin + location.pathname;
      return check(await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect } }));
    },
    async signOut() {
      await sb.auth.signOut();
    },

    async categories() {
      const cats = check(await sb.from('categorii').select('*').eq('arhivata', false).order('tip').order('ordine'));
      const subs = check(await sb.from('subcategorii').select('*').eq('arhivata', false).order('ordine'));
      return { cats, subs };
    },

    async years() {
      const rows = check(await sb.from('v_ani').select('an'));
      return [...new Set(rows.map(r => r.an))];
    },

    async transactions(an) {
      return check(await sb.from('tranzactii').select('*').eq('an', an).order('data', { ascending: false }).order('id', { ascending: false }));
    },

    async addTransaction(t) {
      return check(await sb.from('tranzactii').insert(t).select().single());
    },

    // Ștergerea ține cont de legături: o cumpărătură pe card se șterge cu tot cu rate,
    // iar o plată fixă se debifează în loc să dispară.
    async deleteTransaction(t) {
      if (t.cumparatura_card_id) {
        check(await sb.from('cumparaturi_card').delete().eq('id', t.cumparatura_card_id));
      } else if (t.plata_fixa_luna_id) {
        check(await sb.from('plati_fixe_luna').update({ platita: false, platita_la: null }).eq('id', t.plata_fixa_luna_id));
      } else {
        check(await sb.from('tranzactii').delete().eq('id', t.id));
      }
    },

    async addCardPurchase(p) {
      return check(await sb.from('cumparaturi_card').insert(p).select().single());
    },

    async card() {
      const purchases = check(await sb.from('cumparaturi_card').select('*').order('data', { ascending: false }));
      const rates = check(await sb.from('rate_card').select('*').order('scadenta'));
      return { purchases, rates };
    },

    async payCardMonth(an, luna) {
      check(await sb.from('rate_card').update({ platita: true }).eq('an', an).eq('luna', luna).eq('platita', false));
    },

    async setRatePaid(id, platita) {
      check(await sb.from('rate_card').update({ platita }).eq('id', id));
    },

    async fixedForMonth(an, luna) {
      check(await sb.rpc('genereaza_plati_fixe', { p_an: an, p_luna: luna }));
      return check(await sb.from('plati_fixe_luna')
        .select('*, plati_fixe(nume, categorie_id, ordine)')
        .eq('an', an).eq('luna', luna));
    },

    async setFixedPaid(id, platita) {
      const today = new Date().toISOString().slice(0, 10);
      check(await sb.from('plati_fixe_luna').update({ platita, platita_la: platita ? today : null }).eq('id', id));
    },

    async fixedTemplates() {
      return check(await sb.from('plati_fixe').select('*').order('ordine'));
    },

    async updateFixedTemplate(id, fields) {
      check(await sb.from('plati_fixe').update(fields).eq('id', id));
    },

    async addFixedTemplate(f) {
      return check(await sb.from('plati_fixe').insert(f).select().single());
    }
  };
}
