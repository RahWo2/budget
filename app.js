import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';

// ---------- Réglages ----------
const SUPABASE_URL = 'https://hrrtftwafohleihvgfpx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_2bNL4X7yVK_MJcsaYSqnjw_Fp5sg9LX';
const REDIRECT = location.origin + location.pathname.replace(/index\.html$/, '');

// ---- Classement automatique (copié tel quel dans l'appli et dans la fonction serveur) ----
const STOP = /\b(PAIEMENT|PAIEMT|CARTE|CB|PRLV|PRELEVEMENT|SEPA|VIR|VIREMENT|INST|INSTANTANE|RECU|EMIS|RETRAIT|DAB|FACTURE|ACHAT|FAC|REF|DE|DU|DES|LE|LA|LES|EN|SAS|SARL|SA|EUR)\b/g;

function norm(s) {
  return String(s || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function merchantKey(label) {
  return norm(label)
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(STOP, ' ')
    .replace(/\b[A-Z]*\d[A-Z0-9]*\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter((w) => w.length > 1)
    .slice(0, 3)
    .join(' ');
}

// Mots-clés -> nom de catégorie (l'ordre compte : le premier qui correspond gagne)
const KEYWORDS = [
  ['Épargne', ['LIVRET', 'EPARGNE', 'LDDS', 'PEL ', 'CEL ']],
  ['Logement', ['LOYER', 'TOTALENERGIES', 'TOTAL ENERGIES', 'EDF', 'ENGIE', 'VEOLIA', 'SUEZ', 'SAUR', 'FONCIA', 'CITYA', 'NEXITY', 'OFFICE HLM', 'HABITAT']],
  ['Abonnements', ['NETFLIX', 'SPOTIFY', 'DEEZER', 'DISNEY', 'CANAL', 'AMAZON PRIME', 'PRIME VIDEO', 'APPLE COM', 'APPLE.COM', 'ITUNES', 'GOOGLE', 'YOUTUBE', 'ORANGE', 'SOSH', 'SFR', 'RED BY', 'BOUYGUES', 'FREE MOBILE', 'FREE TELECOM', 'FREEBOX', 'BASIC FIT', 'FITNESS PARK', 'CHATGPT', 'OPENAI', 'ANTHROPIC', 'CLAUDE AI']],
  ['Courses', ['LECLERC', 'CARREFOUR', 'INTERMARCHE', 'LIDL', 'AUCHAN', 'SUPER U', 'HYPER U', 'MARCHE U', 'SYSTEME U', 'CASINO', 'FRANPRIX', 'MONOPRIX', 'ALDI', 'NETTO', 'GRAND FRAIS', 'BIOCOOP', 'PICARD', 'BOULANGERIE', 'BOUCHERIE', 'PRIMEUR', 'SPAR', 'VIVAL', 'COCCINELLE', 'MAXI MARCHE']],
  ['Carburant', ['TOTAL', 'ESSO', 'SHELL', 'AVIA', 'DYNEFF', 'STATION', 'CARBURANT', ' BP ', 'ELF ', 'AGIP', 'AS24', 'IZIVIA', 'IONITY']],
  ['Santé', ['PHARMACIE', 'PHARMA', 'MEDECIN', 'DOCTEUR', 'DR ', 'LABO', 'LABORATOIRE', 'KINE', 'DENTISTE', 'DENTAIRE', 'OPTIC', 'OPTIQUE', 'HOPITAL', 'CLINIQUE', 'MUTUELLE', 'DOCTOLIB']],
  ['Loisirs', ['CINEMA', 'MEGARAMA', 'CGR', 'PATHE', 'DECATHLON', 'FNAC', 'CULTURA', 'STEAM', 'PLAYSTATION', 'NINTENDO', 'XBOX', 'RESTAURANT', 'RESTO', 'MCDONALD', 'MC DONALD', 'MCDO', 'BURGER', 'KFC', 'UBER EATS', 'DELIVEROO', 'BRASSERIE', 'PIZZ', 'SUSHI', 'KEBAB', 'BOWLING', 'BAR ']],
  ['Divers', ['AMAZON', 'AMZN', 'CDISCOUNT', 'ACTION', 'GIFI', 'IKEA', 'LEROY MERLIN', 'CASTORAMA', 'BRICO', 'LA POSTE', 'PAYPAL']]
];

// Renvoie le nom de catégorie suggéré, ou null.
function guessCategory(label, details, amount) {
  const txt = ' ' + norm(label + ' ' + (details || '')).replace(/[^A-Z0-9. ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  for (const [name, words] of KEYWORDS) {
    if (words.some((w) => txt.includes(w.length <= 4 && !w.startsWith(' ') && !w.endsWith(' ') ? ' ' + w + ' ' : w))) {
      if (name === 'Épargne' || amount < 0) return name;
    }
  }
  if (amount > 0) return 'Revenus';
  return null;
}
// ---- fin du bloc partagé ----


const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true } });

const PALETTE = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
const INCOME_COLOR = '#3DD56D', SAVINGS_COLOR = '#6AABF1', UNC_COLOR = '#6B7383';
const DEFAULT_CATS = [
  ['Logement', 'expense', 600], ['Courses', 'expense', 400], ['Carburant', 'expense', 150], ['Abonnements', 'expense', 60],
  ['Loisirs', 'expense', 150], ['Santé', 'expense', 50], ['Divers', 'expense', 200], ['Revenus', 'income', 0], ['Épargne', 'savings', 0]
];
const TABS = ['accueil', 'operations', 'budget', 'evolution', 'comptes'];
const TAB_LABELS = ['Accueil', 'Opérations', 'Budget', 'Évolution', 'Comptes'];
const ICONS = [
  'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  'M21 12A9 9 0 1 1 12 3v9zM15 3.5A9 9 0 0 1 20.5 9H15z',
  'M3 20h18M6 20v-6M11 20V8M16 20v-9M21 4l-5 5-4-3-6 5',
  'M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 21h18'
];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MONTHS_SHORT = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

const S = {
  user: null, prenom: '', cats: [], accounts: [], links: [], txs: [], rules: [],
  tab: 'accueil', sel: null, chip: 'tout', q: '', open: null, bar: null, budgetOff: 0, opsLimit: 120,
  syncing: false, sheetTx: null, always: true
};

// ---------- Petits outils ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n, d = 0) => (n < -0.004 ? '−' : '') + Math.abs(n).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' €';
const signed = (n) => (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const pad = (n) => String(n).padStart(2, '0');
const isoLocal = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const monthKey = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1);
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const icon = (d, size = 20, extra = '') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}><path d="${d}"/></svg>`;
const I = {
  sync: 'M21 12a9 9 0 0 1-15.5 6.2M3 12A9 9 0 0 1 18.5 5.8M18 2v4h-4M6 22v-4h4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5',
  warn: 'M12 4l9 16H3zM12 10v4M12 17v.5',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v6M12 16.5v.5',
  check: 'M5 12l5 5 9-10',
  chev: 'M9 6l6 6-6 6',
  left: 'M15 6l-6 6 6 6',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  bank: 'M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 21h18'
};
// animation : on part de "from" puis on va vers "to" à l'image suivante
const st = (an, prop, to, from) => `${prop}:${an ? from : to}`;
const da = (an, prop, to) => (an ? `data-p="${prop}" data-to="${to}"` : '');
function runAnims(root) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.querySelectorAll('[data-to]').forEach((el) => { el.style.setProperty(el.dataset.p, el.dataset.to); el.removeAttribute('data-to'); });
  }));
}
function since(ts) {
  if (!ts) return 'jamais';
  const m = Math.round((Date.now() - new Date(ts).getTime()) / 60000);
  if (m < 2) return 'à l’instant';
  if (m < 60) return 'il y a ' + m + ' min';
  if (m < 60 * 24) return 'il y a ' + Math.round(m / 60) + ' h';
  const d = new Date(ts);
  return 'le ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
}
function prettyLabel(s) {
  let t = String(s || '').replace(/\s+/g, ' ').trim();
  t = t.replace(/^(PAIEMENT|PAIEMT)\s+(PAR\s+)?(CB|CARTE)\s*/i, '').replace(/^(CARTE|CB)\s+(X?\d+\s+)?/i, '')
    .replace(/^(PRLV|PRELEVEMENT)\s+(SEPA\s+)?/i, '').replace(/^(VIR|VIREMENT)\s+(SEPA\s+)?(INST\s+)?(RECU|EMIS)?\s*/i, 'Virement ')
    .replace(/^\d{2}[\/.]?\d{2}([\/.]?\d{2,4})?\s+/, '');
  if (t === t.toUpperCase()) t = t.toLowerCase().replace(/(^|[\s\-'’.\/])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
  return t || 'Opération';
}
let toastT;
function toast(msg, ms = 3200) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
}
function busy(msg) {
  const b = $('#busy');
  if (msg) { $('#busytxt').textContent = msg; b.classList.remove('hidden'); } else b.classList.add('hidden');
}

// ---------- Données ----------
let catById = {}, accById = {};
function index() {
  catById = {}; S.cats.forEach((c) => { catById[c.id] = c; });
  accById = {}; S.accounts.forEach((a) => { accById[a.id] = a; });
}
const expenseCats = () => S.cats.filter((c) => c.kind === 'expense');
const inBudget = (t) => { const a = accById[t.account_id]; return !a || a.in_budget; };

function monthStats(mk) {
  const spent = {}; let out = 0, inc = 0, unc = 0;
  for (const t of S.txs) {
    if (t.booking_date.slice(0, 7) !== mk || !inBudget(t)) continue;
    const c = catById[t.category_id];
    if (c && c.kind === 'savings') continue;
    const a = Number(t.amount);
    if (c && c.kind === 'expense') { spent[c.id] = (spent[c.id] || 0) - a; out -= a; }
    else if (a < 0) { out -= a; unc -= a; }
    else inc += a;
  }
  return { spent, out: Math.max(0, out), inc, unc };
}
const budgetTotal = () => expenseCats().reduce((s, c) => s + Number(c.monthly_limit || 0), 0);
const cacheKey = () => 'budget-v1-' + (S.user?.id || '');
function saveCache() {
  try { localStorage.setItem(cacheKey(), JSON.stringify({ cats: S.cats, accounts: S.accounts, links: S.links, txs: S.txs, rules: S.rules })); } catch (e) { /* plein */ }
}
function loadCache() {
  try { const c = JSON.parse(localStorage.getItem(cacheKey()) || 'null'); if (c) Object.assign(S, c); return !!c; } catch (e) { return false; }
}
async function fetchTxs() {
  const from = new Date(); from.setMonth(from.getMonth() - 13); from.setDate(1);
  const out = [];
  for (let i = 0; i < 20; i++) {
    const { data, error } = await sb.from('transactions')
      .select('id,account_id,booking_date,amount,label,details,category_id,status')
      .gte('booking_date', isoLocal(from)).order('booking_date', { ascending: false }).order('id')
      .range(i * 1000, i * 1000 + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out.map((t) => ({ ...t, amount: Number(t.amount) }));
}
async function loadAll() {
  const [c, a, l, r] = await Promise.all([
    sb.from('categories').select('*').order('position'),
    sb.from('accounts').select('*').order('created_at'),
    sb.from('bank_links').select('id,aspsp_name,status,valid_until,last_sync,last_error,created_at').order('created_at', { ascending: false }),
    sb.from('rules').select('*')
  ]);
  for (const x of [c, a, l, r]) if (x.error) throw x.error;
  if (!c.data.length) {
    let i = 0;
    const rows = DEFAULT_CATS.map(([name, kind, limit], pos) => ({
      user_id: S.user.id, name, kind, monthly_limit: limit, position: pos,
      color: kind === 'income' ? INCOME_COLOR : kind === 'savings' ? SAVINGS_COLOR : PALETTE[i++]
    }));
    // si l'appli est ouverte à deux endroits en même temps, la base refuse les doublons
    const ins = await sb.from('categories').upsert(rows, { onConflict: 'user_id,name', ignoreDuplicates: true });
    if (ins.error) throw ins.error;
    const again = await sb.from('categories').select('*').order('position');
    if (again.error) throw again.error;
    c.data = again.data;
  }
  S.cats = c.data; S.accounts = a.data.map((x) => ({ ...x, balance: x.balance === null ? null : Number(x.balance) }));
  S.links = l.data; S.rules = r.data;
  S.txs = await fetchTxs();
  index(); saveCache();
}
const lastLinks = () => {
  const seen = {}; const out = [];
  for (const l of S.links) { if (l.status === 'pending' || seen[l.aspsp_name]) continue; seen[l.aspsp_name] = 1; out.push(l); }
  return out;
};

// ---------- Appels à la fonction bancaire ----------
async function bank(action, body = {}) {
  const { data, error } = await sb.functions.invoke('bank', { body: { action, ...body } });
  if (error) {
    let msg = error.message || 'Erreur réseau';
    try { const j = await error.context.json(); if (j?.error) msg = j.error; } catch (e) { /* rien */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
async function doSync(silent) {
  if (S.syncing) return;
  if (!lastLinks().some((l) => l.status === 'active')) { if (!silent) toast('Connecte d’abord ta banque (onglet Comptes).'); return; }
  S.syncing = true; setSyncUI();
  try {
    const r = await bank('sync');
    await loadAll(); renderAll();
    if (r.problems?.includes('expired')) toast('L’accès à ta banque a expiré : reconfirme-le dans Comptes.', 5000);
    else if (r.problems?.length) toast('Mise à jour incomplète : ' + r.problems[0], 5000);
    else if (!silent) toast(r.added ? r.added + ' nouvelle' + (r.added > 1 ? 's' : '') + ' opération' + (r.added > 1 ? 's' : '') : 'Tout est à jour');
  } catch (e) {
    if (!silent) toast('Mise à jour impossible : ' + e.message, 5000);
  } finally { S.syncing = false; setSyncUI(); }
}
function setSyncUI() { document.querySelectorAll('[data-act=sync]').forEach((b) => b.classList.toggle('spin', S.syncing)); }

async function startBank(name) {
  closeSheet(); busy('Ouverture du site de ta banque…');
  try {
    const r = await bank('start', { aspsp: name, country: 'FR', redirect: REDIRECT });
    location.href = r.url;
  } catch (e) { busy(); toast('Connexion impossible : ' + e.message, 6000); }
}
async function handleBankReturn() {
  const p = new URLSearchParams(location.search);
  if (!p.has('state') && !p.has('error')) return;
  history.replaceState(null, '', REDIRECT);
  if (p.get('error')) { toast('Connexion annulée : ' + (p.get('error_description') || p.get('error')), 6000); return; }
  busy('Connexion à ta banque… Récupération de tes opérations, ça peut prendre une minute.');
  try {
    const r = await bank('finish', { code: p.get('code'), state: p.get('state') });
    await loadAll(); renderAll();
    toast('Banque connectée' + (r.added ? ' : ' + r.added + ' opérations récupérées' : ''), 5000);
  } catch (e) { toast('La connexion n’a pas abouti : ' + e.message, 7000); }
  busy();
}

// ---------- Navigation ----------
function buildNav() {
  $('#tabs').innerHTML = TABS.map((t, i) => `<button data-act="tab" data-tab="${t}" class="${t === S.tab ? 'on' : ''}" ${t === S.tab ? 'aria-current="page"' : ''}>${icon(ICONS[i], 22)}<span>${TAB_LABELS[i]}</span></button>`).join('');
  moveInd();
}
function moveInd() {
  const w = $('#tabs').clientWidth / 5;
  $('#ind').style.transform = `translateX(${TABS.indexOf(S.tab) * w + (w - 48) / 2}px)`;
}
function setTab(t) {
  if (!TABS.includes(t)) return;
  S.tab = t; S.sel = null;
  const ti = TABS.indexOf(t);
  TABS.forEach((x, i) => {
    const el = $('#s-' + x);
    el.classList.toggle('active', i === ti);
    el.classList.toggle('left', i < ti);
  });
  document.querySelectorAll('#tabs button').forEach((b) => {
    const on = b.dataset.tab === t; b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  moveInd();
  render(t, true);
  $('#s-' + t).scrollTop = 0;
}
function render(t, an = false) {
  const el = $('#s-' + t);
  ({ accueil: renderAccueil, operations: renderOps, budget: renderBudget, evolution: renderEvo, comptes: renderComptes })[t](el, an);
  if (an) runAnims(el);
}
function renderAll() { index(); TABS.forEach((t) => render(t, false)); setSyncUI(); }

// ---------- Accueil ----------
function renderAccueil(el, an) {
  const now = new Date(), mk = monthKey(now);
  const ms = monthStats(mk), budget = budgetTotal(), left = budget - ms.out;
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = last - now.getDate() + 1;
  const used = budget ? Math.min(100, Math.round(ms.out / budget * 100)) : 0;
  const date = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const hasBank = S.accounts.length > 0;
  const R = 40, RC = 2 * Math.PI * R;

  let html = `
  <div class="row">
    <div><p class="sub" style="text-transform:capitalize">${esc(date)}</p><h1 class="h1" style="margin-top:2px">Bonjour${S.prenom ? ' ' + esc(S.prenom) : ''}</h1></div>
    <button class="iconbtn ${S.syncing ? 'spin' : ''}" data-act="sync" aria-label="Mettre à jour mes comptes">${icon(I.sync)}</button>
  </div>`;

  if (!hasBank) {
    html += `<div class="card">
      <h2>Connecte ta banque</h2>
      <p class="sub">Tes dépenses arriveront toutes seules et seront rangées par catégorie. Tu te connectes sur le site de ta banque, l’appli ne voit jamais ton mot de passe.</p>
      <button class="btn" data-act="bank-pick">${icon(I.bank, 18)}Connecter ma banque</button></div>`;
  }

  if (hasBank) html += `<div class="card" style="flex-direction:row;align-items:center;gap:16px;padding:20px">
    <div style="flex:1;display:flex;flex-direction:column;gap:6px;min-width:0">
      <p class="sub" style="font-size:14px">${left >= 0 ? 'Il te reste' : 'Tu as dépassé ton budget de'}</p>
      <p class="big" style="font-size:34px;line-height:1.1;${left < 0 ? 'color:var(--warn)' : ''}">${eur(Math.abs(left), 2)}</p>
      <p class="sub">${left >= 0 ? 'à dépenser jusqu’au ' + last + ' ' + MONTHS[now.getMonth()] : 'ce mois-ci'}</p>
      ${left > 0 ? `<p class="pill" style="margin-top:6px">environ ${eur(left / daysLeft)} / jour</p>` : ''}
    </div>
    <div style="position:relative;width:96px;height:96px;flex-shrink:0">
      <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
        <circle cx="48" cy="48" r="${R}" fill="none" stroke="#2A3140" stroke-width="9"/>
        <circle cx="48" cy="48" r="${R}" fill="none" stroke="${left < 0 ? '#F18A59' : '#338ced'}" stroke-width="9" stroke-linecap="round" transform="rotate(-90 48 48)" class="seg"
          style="${st(an, 'stroke-dasharray', `${used / 100 * RC} ${RC}`, `0 ${RC}`)}" ${da(an, 'stroke-dasharray', `${used / 100 * RC} ${RC}`)}/>
      </svg>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
        <span style="font-size:20px;font-weight:700">${used} %</span><span style="font-size:11px" class="muted">du budget</span>
      </div>
    </div>
  </div>`;

  // camembert
  const parts = expenseCats().filter((c) => (ms.spent[c.id] || 0) > 0.004).map((c) => ({ id: c.id, name: c.name, color: c.color, v: ms.spent[c.id] }));
  if (ms.unc > 0.004) parts.push({ id: 'unc', name: 'À classer', color: UNC_COLOR, v: ms.unc });
  const tot = parts.reduce((s, p) => s + p.v, 0);
  S._parts = null;
  if (tot > 0) {
    const r = 64, C = 2 * Math.PI * r; let acc = 0;
    const segs = parts.map((p) => {
      const full = p.v / tot * C, l = Math.max(0.5, full - (parts.length > 1 ? 3 : 0));
      const s = `<circle class="seg" data-seg="${p.id}" cx="88" cy="88" r="${r}" fill="none" stroke="${p.color}" stroke-width="18"
        style="stroke-dashoffset:${-acc};${st(an, 'stroke-dasharray', `${l} ${C}`, `0 ${C}`)}" ${da(an, 'stroke-dasharray', `${l} ${C}`)}/>`;
      acc += full; return s;
    }).join('');
    S._parts = parts; S._tot = tot;
    html += `<div class="card">
      <div><h2>Où part ton argent</h2><p class="sub" style="margin-top:4px">Ce mois-ci. Touche une catégorie pour la voir en détail.</p></div>
      <div style="position:relative;width:176px;height:176px;align-self:center">
        <svg width="176" height="176" viewBox="0 0 176 176" role="img" aria-label="Répartition des dépenses du mois par catégorie"><g transform="rotate(-90 88 88)">${segs}</g></svg>
        <div id="dcenter" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 34px"></div>
      </div>
      <div class="legend">${parts.map((p) => `<button class="lg" data-act="donut" data-id="${p.id}"><span class="dot" style="width:10px;height:10px;background:${p.color}"></span><span style="display:flex;flex-direction:column;min-width:0"><span class="n">${esc(p.name)}</span><span class="v">${eur(p.v)}</span></span></button>`).join('')}</div>
    </div>`;
  } else if (hasBank) {
    S._parts = null;
    html += `<div class="card"><h2>Où part ton argent</h2><p class="empty">Aucune dépense ce mois-ci pour l’instant.</p></div>`;
  }

  if (hasBank) {
    html += `<div class="card"><div class="row"><h2>Mes comptes</h2><button data-act="tab" data-tab="comptes" style="border:0;background:none;color:var(--acc);font-size:13px;font-weight:500;min-height:44px">Gérer</button></div>
      ${S.accounts.map((a) => `<div class="row"><div style="min-width:0"><p style="font-size:15px;font-weight:500">${esc(a.name || 'Compte')}</p><p class="sub" style="font-size:12px">${a.in_budget ? 'Mis à jour ' + since(a.balance_at) : 'Pas compté dans le budget'}</p></div><p style="font-size:16px;font-weight:600;white-space:nowrap">${a.balance === null ? '—' : eur(a.balance, 2)}</p></div>`).join('')}
    </div>`;
    const recent = S.txs.filter(inBudget).slice(0, 4);
    if (recent.length) {
      html += `<div class="card" style="padding:14px 12px 8px"><div class="row" style="padding:0 6px"><h2>Dernières opérations</h2><button data-act="tab" data-tab="operations" style="border:0;background:none;color:var(--acc);font-size:13px;font-weight:500;min-height:44px">Tout voir</button></div>
        <div>${recent.map(opRow).join('')}</div></div>`;
    }
  }
  el.innerHTML = html;
  updateDonut();
}
function updateDonut() {
  const c = $('#dcenter'); if (!c || !S._parts) return;
  const p = S._parts.find((x) => x.id === S.sel);
  c.innerHTML = p
    ? `<span class="sub" style="font-size:12px">${esc(p.name)}</span><span class="big" style="font-size:24px">${eur(p.v)}</span><span class="sub" style="font-size:11px">${Math.round(p.v / S._tot * 100)} % des dépenses</span>`
    : `<span class="sub" style="font-size:12px">Dépensé</span><span class="big" style="font-size:24px">${eur(S._tot)}</span><span class="sub" style="font-size:11px">depuis le 1er</span>`;
  document.querySelectorAll('[data-seg]').forEach((s) => {
    s.style.opacity = S.sel && S.sel !== s.dataset.seg ? 0.3 : 1;
    s.setAttribute('stroke-width', S.sel === s.dataset.seg ? 24 : 18);
  });
  document.querySelectorAll('.lg').forEach((b) => b.classList.toggle('on', b.dataset.id === S.sel));
}

// ---------- Opérations ----------
function opRow(t) {
  const c = catById[t.category_id];
  const inc = t.amount > 0 && (!c || c.kind === 'income');
  const dot = c ? c.color : inc ? INCOME_COLOR : UNC_COLOR;
  const sub = c ? esc(c.name) : inc ? 'Revenus' : '<span style="color:var(--warn)">À classer · touche pour choisir</span>';
  return `<button class="op" data-act="op" data-id="${t.id}">
    <span class="ic"><span class="dot" style="background:${dot}"></span></span>
    <span class="mid"><span class="lb">${esc(prettyLabel(t.label))}${t.status === 'PDNG' ? '<span class="tag">en attente</span>' : ''}</span><span class="ct">${sub}</span></span>
    <span class="am" style="${t.amount > 0 ? 'color:var(--good)' : ''}">${signed(t.amount)}</span></button>`;
}
const isUnc = (t) => !catById[t.category_id] && t.amount < 0;
function renderOps(el) {
  const nUnc = S.txs.filter(isUnc).length;
  const chips = [['tout', 'Tout'], ['depenses', 'Dépenses'], ['revenus', 'Rentrées'], ['aclasser', 'À classer (' + nUnc + ')']];
  el.innerHTML = `<h1 class="h1">Opérations</h1>
    <label class="search">${icon(I.search, 18)}<input id="q" type="search" placeholder="Rechercher (ex. Leclerc)" aria-label="Rechercher une opération" value="${esc(S.q)}"></label>
    <div class="chips">${chips.map(([id, l]) => `<button class="chip ${S.chip === id ? 'on' : ''}" data-act="chip" data-id="${id}">${l}</button>`).join('')}</div>
    <div id="opslist" style="display:flex;flex-direction:column;gap:8px"></div>`;
  renderOpsList();
}
function renderOpsList() {
  const box = $('#opslist'); if (!box) return;
  const q = norm(S.q.trim());
  const list = S.txs.filter((t) =>
    (S.chip === 'tout' || (S.chip === 'depenses' && t.amount < 0) || (S.chip === 'revenus' && t.amount > 0) || (S.chip === 'aclasser' && isUnc(t))) &&
    (!q || norm(t.label + ' ' + t.details + ' ' + (catById[t.category_id]?.name || '')).includes(q)));
  if (!list.length) {
    box.innerHTML = `<p class="empty">${S.txs.length ? (S.chip === 'aclasser' ? 'Tout est rangé, bravo.' : 'Aucune opération ne correspond.') : 'Aucune opération pour l’instant. Connecte ta banque dans l’onglet Comptes.'}</p>`;
    return;
  }
  const t0 = today(), y = new Date(t0); y.setDate(y.getDate() - 1);
  const label = (ds) => {
    const d = parseDay(ds);
    if (+d === +t0) return 'Aujourd’hui';
    if (+d === +y) return 'Hier';
    return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: d.getFullYear() !== t0.getFullYear() ? 'numeric' : undefined });
  };
  let html = '', cur = null, buf = '';
  list.slice(0, S.opsLimit).forEach((t) => {
    if (t.booking_date !== cur) {
      if (cur) html += `<div class="list">${buf}</div>`;
      cur = t.booking_date; buf = '';
      html += `<p class="grp">${esc(label(cur))}</p>`;
    }
    buf += opRow(t);
  });
  html += `<div class="list">${buf}</div>`;
  if (list.length > S.opsLimit) html += `<button class="btn ghost" data-act="more" style="margin-top:6px">Afficher plus</button>`;
  box.innerHTML = html;
}

// fiche « dans quelle catégorie ? »
function openCatSheet(id) {
  const t = S.txs.find((x) => x.id === id); if (!t) return;
  S.sheetTx = id;
  const key = merchantKey(t.label);
  const cats = S.cats.filter((c) => (t.amount < 0 ? c.kind !== 'income' : true));
  openSheet(`<span class="handle"></span>
    <div><h2 style="font-size:18px;font-weight:700">Dans quelle catégorie ?</h2>
    <p class="sub" style="margin-top:4px">« ${esc(prettyLabel(t.label))} » · ${signed(t.amount)} · ${parseDay(t.booking_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p>
    ${t.details && t.details !== t.label ? `<p class="sub" style="margin-top:4px;font-size:12px">${esc(t.details)}</p>` : ''}</div>
    <div class="catgrid">${cats.map((c) => `<button class="catbtn ${t.category_id === c.id ? 'on' : ''}" data-act="setcat" data-id="${c.id}"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</button>`).join('')}</div>
    ${key ? `<label class="check"><input type="checkbox" id="always" ${S.always ? 'checked' : ''}>Ranger aussi les prochaines opérations « ${esc(key.toLowerCase())} » ici</label>` : ''}
    ${catById[t.category_id] ? `<button class="btn ghost" data-act="setcat" data-id="">Remettre « à classer »</button>` : ''}`);
}
async function setCat(catId) {
  const t = S.txs.find((x) => x.id === S.sheetTx); if (!t) return;
  const always = $('#always')?.checked ?? false; S.always = always;
  const key = merchantKey(t.label);
  const ids = [t.id];
  const cid = catId || null;
  if (always && key && cid) {
    S.txs.forEach((x) => { if (x.id !== t.id && !x.category_id && merchantKey(x.label) === key && Math.sign(x.amount) === Math.sign(t.amount)) ids.push(x.id); });
  }
  ids.forEach((i) => { const x = S.txs.find((y) => y.id === i); if (x) x.category_id = cid; });
  closeSheet(); renderAll();
  if (ids.length > 1) toast(ids.length + ' opérations rangées dans « ' + catById[cid].name + ' »');
  try {
    const u = await sb.from('transactions').update({ category_id: cid }).in('id', ids);
    if (u.error) throw u.error;
    if (always && key && cid) {
      const r = await sb.from('rules').upsert({ pattern: key, category_id: cid }, { onConflict: 'user_id,pattern' });
      if (r.error) throw r.error;
    }
    saveCache();
  } catch (e) { toast('Pas enregistré : ' + e.message, 5000); }
}

// ---------- Budget ----------
function renderBudget(el, an) {
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + S.budgetOff);
  const mk = monthKey(base), cur = S.budgetOff === 0;
  const ms = monthStats(mk), budget = budgetTotal(), left = budget - ms.out;
  const used = budget ? Math.min(100, ms.out / budget * 100) : 0;
  const rows = expenseCats().map((c, i) => {
    const s = ms.spent[c.id] || 0, l = Number(c.monthly_limit || 0), over = l > 0 && s > l + 0.004, open = S.open === c.id;
    const w = l > 0 ? Math.min(100, s / l * 100) : (s > 0 ? 100 : 0);
    return `<div class="brow">
      <button data-act="brow" data-id="${c.id}" aria-expanded="${open}">
        <span class="row" style="width:100%"><span style="display:flex;align-items:center;gap:8px;font-size:15px;font-weight:500;min-width:0"><span class="dot" style="width:10px;height:10px;background:${c.color}"></span>${esc(c.name)}</span>
        <span class="sub" style="white-space:nowrap"><b style="color:var(--tx)">${eur(s)}</b> sur ${eur(l)}</span></span>
        <span class="track" style="display:block;width:100%"><span class="fill" style="display:block;background:${c.color};transition-delay:${i * 60}ms;${st(an, 'width', w + '%', '0%')}" ${da(an, 'width', w + '%')}></span></span>
        ${over ? `<span class="over">${icon(I.warn, 14)}Dépassé de ${eur(s - l)}</span>` : `<span class="sub" style="font-size:12px">${l ? (cur ? 'Encore ' + eur(l - s) + ' possibles' : eur(l - s) + ' non dépensés') : 'Pas de limite : touche pour en mettre une'}</span>`}
      </button>
      <div class="exp ${open ? 'open' : ''}"><div class="row" style="padding:0 0 14px"><span class="sub">Budget par mois</span>
        <div style="display:flex;align-items:center;gap:10px"><button class="step" data-act="minus" data-id="${c.id}" aria-label="Baisser de 10 €">−</button><span style="min-width:72px;text-align:center;font-weight:600">${eur(l)}</span><button class="step" data-act="plus" data-id="${c.id}" aria-label="Augmenter de 10 €">+</button></div></div></div>
    </div>`;
  }).join('');
  const unc = S.txs.filter((t) => isUnc(t) && t.booking_date.slice(0, 7) === mk && inBudget(t));
  el.innerHTML = `<div class="row"><h1 class="h1">Budget</h1>
      <div style="display:flex;align-items:center"><button class="iconbtn" style="border:0;background:none;color:var(--mu)" data-act="bmonth" data-d="-1" aria-label="Mois précédent">${icon(I.left)}</button>
      <span style="font-size:14px;font-weight:600;text-transform:capitalize;min-width:92px;text-align:center">${MONTHS_SHORT[base.getMonth()]} ${base.getFullYear()}</span>
      <button class="iconbtn" style="border:0;background:none;color:var(--mu);${cur ? 'visibility:hidden' : ''}" data-act="bmonth" data-d="1" aria-label="Mois suivant">${icon(I.chev)}</button></div></div>
    <p class="sub">Ce que tu t’autorises à dépenser chaque mois, par catégorie. Touche une ligne pour changer le montant.</p>
    <div class="card">
      <div class="row" style="align-items:baseline"><span class="sub" style="font-size:14px">${cur ? (left >= 0 ? 'Encore disponible' : 'Dépassement') : (left >= 0 ? 'Non dépensé' : 'Dépassement')}</span><span class="big" style="font-size:24px;${left < 0 ? 'color:var(--warn)' : ''}">${eur(Math.abs(left), 2)}</span></div>
      <div class="track" style="height:10px"><div class="fill" style="height:10px;background:${left < 0 ? '#F18A59' : '#338ced'};${st(an, 'width', used + '%', '0%')}" ${da(an, 'width', used + '%')}></div></div>
      <span class="sub" style="font-size:12px">${eur(ms.out)} dépensés sur ${eur(budget)} prévus${ms.inc ? ' · ' + eur(ms.inc) + ' de rentrées' : ''}</span>
    </div>
    ${unc.length ? `<button class="alert" data-act="go-unc">${icon(I.info, 18, 'style="color:var(--warn);flex-shrink:0"')}<span>${eur(unc.reduce((s, t) => s - t.amount, 0), 2)} pas encore classés (${unc.length} opération${unc.length > 1 ? 's' : ''}). Touche pour les ranger.</span></button>` : ''}
    <div class="card" style="padding:4px 16px;gap:0">${rows}</div>
    <button class="btn dash" data-act="cats">Gérer mes catégories</button>`;
}
let saveT = {};
function changeLimit(id, delta) {
  const c = catById[id]; if (!c) return;
  c.monthly_limit = Math.max(0, Number(c.monthly_limit || 0) + delta);
  render('budget', false); render('accueil', false);
  clearTimeout(saveT[id]);
  saveT[id] = setTimeout(async () => {
    const r = await sb.from('categories').update({ monthly_limit: c.monthly_limit }).eq('id', id);
    if (r.error) toast('Pas enregistré : ' + r.error.message); else saveCache();
  }, 700);
}

// ---------- Évolution ----------
function renderEvo(el, an) {
  const now = new Date();
  const months = [];
  for (let k = 5; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
    months.push({ d, k, ...monthStats(monthKey(d)) });
  }
  const complete = months.filter((m) => m.k > 0 && (m.out > 0 || m.inc > 0));
  const incs = complete.filter((m) => m.inc > 0);
  const avgInc = incs.length ? incs.reduce((s, m) => s + m.inc, 0) / incs.length : 0;
  const avgOut = complete.length ? complete.reduce((s, m) => s + m.out, 0) / complete.length : 0;
  const max = Math.max(1, avgInc, ...months.map((m) => m.out)) * 1.12;
  if (S.bar === null) S.bar = complete.length ? 4 : 5;
  const H = 150;
  const sel = months[S.bar];
  const diff = avgInc - sel.out;
  const bubbleTxt = sel.k === 0 ? 'Mois en cours, pas encore terminé'
    : !avgInc ? '' : diff >= 0 ? eur(diff) + ' de moins que tes rentrées moyennes' : eur(-diff) + ' de plus que tes rentrées moyennes';
  const bubbleCol = sel.k === 0 || !avgInc ? 'var(--mu)' : diff >= 0 ? 'var(--good)' : 'var(--warn)';
  const refB = avgInc / max * H;

  let html = `<div><h1 class="h1">Évolution</h1><p class="sub" style="margin-top:4px">Comment tes dépenses bougent d’un mois à l’autre.</p></div>
  <div class="card">
    <h2>Dépenses des 6 derniers mois</h2>
    <div class="stat"><p style="text-transform:capitalize">${MONTHS[sel.d.getMonth()]} ${sel.d.getFullYear()}</p><p style="font-size:18px">${eur(sel.out)} dépensés</p>${bubbleTxt ? `<p style="font-size:13px;font-weight:500;color:${bubbleCol};margin-top:2px">${bubbleTxt}</p>` : ''}</div>
    <div class="bars">
      ${avgInc ? `<div class="ref" style="bottom:${refB}px"></div><span class="reflb" style="bottom:${refB + 4}px">Tes rentrées : ${eur(avgInc)}</span>` : ''}
      <div class="cols">${months.map((m, i) => `<button class="col" data-act="bar" data-i="${i}" aria-label="${MONTHS[m.d.getMonth()]} : ${eur(m.out)}"><span class="b" style="opacity:${i === S.bar ? 1 : 0.4};transition-delay:${i * 70}ms,0s;${st(an, 'height', (m.out / max * H) + 'px', '0px')}" ${da(an, 'height', (m.out / max * H) + 'px')}></span></button>`).join('')}</div>
    </div>
    <div class="mlabels">${months.map((m, i) => `<span class="${i === S.bar ? 'on' : ''}">${MONTHS_SHORT[m.d.getMonth()]}</span>`).join('')}</div>
    <p class="sub" style="font-size:12px">Touche une barre pour voir le mois.${avgInc ? ' Sous la ligne pointillée, tu as dépensé moins que ce qui est rentré.' : ''}</p>
  </div>`;

  // solde sur 30 jours
  const accs = S.accounts.filter((a) => a.in_budget && a.balance !== null);
  if (accs.length) {
    const ids = new Set(accs.map((a) => a.id));
    const cur = accs.reduce((s, a) => s + a.balance, 0);
    const t0 = today();
    const pts = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(t0); d.setDate(d.getDate() - i);
      const ds = isoLocal(d);
      const after = S.txs.reduce((s, t) => (ids.has(t.account_id) && t.booking_date > ds ? s + t.amount : s), 0);
      pts.push({ d, v: cur - after });
    }
    const W = Math.max(240, Math.min(480, $('#app').clientWidth) - 78), HH = 120;
    const lo = Math.min(0, ...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v), 1);
    const X = (i) => i * W / 29, Y = (v) => 10 + (1 - (v - lo) / (hi - lo || 1)) * (HH - 20);
    let d = '', len = 0;
    pts.forEach((p, i) => { d += (i ? ' L' : 'M') + X(i).toFixed(1) + ',' + Y(p.v).toFixed(1); if (i) len += Math.hypot(X(i) - X(i - 1), Y(p.v) - Y(pts[i - 1].v)); });
    let mi = 0; pts.forEach((p, i) => { if (p.v < pts[mi].v) mi = i; });
    const zero = lo < 0 ? `<line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#6B7383" stroke-dasharray="3 3"/>` : '';
    const fmtD = (x) => x.getDate() + ' ' + MONTHS_SHORT[x.getMonth()].toLowerCase();
    html += `<div class="card">
      <h2>Ton solde sur 30 jours</h2>
      <svg width="${W}" height="${HH}" viewBox="0 0 ${W} ${HH}" role="img" aria-label="Évolution du solde sur 30 jours" style="overflow:visible">
        <line x1="0" y1="${HH}" x2="${W}" y2="${HH}" stroke="#2A3140"/>${zero}
        <path d="${d} L${W},${HH} L0,${HH} Z" fill="#338ced" style="transition:opacity .6s ease .6s;${st(an, 'opacity', 0.14, 0)}" ${da(an, 'opacity', 0.14)}/>
        <path d="${d}" fill="none" stroke="#338ced" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" style="stroke-dasharray:${len.toFixed(1)};transition:stroke-dashoffset 1.3s var(--ease);${st(an, 'stroke-dashoffset', 0, len.toFixed(1))}" ${da(an, 'stroke-dashoffset', 0)}/>
        <circle cx="${X(mi)}" cy="${Y(pts[mi].v)}" r="5" fill="#F18A59" stroke="#171B22" stroke-width="2" style="transition:opacity .4s ease 1s;${st(an, 'opacity', 1, 0)}" ${da(an, 'opacity', 1)}/>
        <circle cx="${X(29)}" cy="${Y(pts[29].v)}" r="5" fill="#338ced" stroke="#171B22" stroke-width="2" style="transition:opacity .4s ease 1.2s;${st(an, 'opacity', 1, 0)}" ${da(an, 'opacity', 1)}/>
      </svg>
      <div class="row sub" style="font-size:11px"><span>${fmtD(pts[0].d)}</span><span>${fmtD(pts[15].d)}</span><span>aujourd’hui</span></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
        <div class="stat"><p><span class="dot" style="display:inline-block;width:8px;height:8px;background:#F18A59;margin-right:4px"></span>Plus bas · ${fmtD(pts[mi].d)}</p><p>${eur(pts[mi].v)}</p></div>
        <div class="stat"><p><span class="dot" style="display:inline-block;width:8px;height:8px;background:#338ced;margin-right:4px"></span>Aujourd’hui</p><p>${eur(cur)}</p></div>
      </div>
    </div>`;
  }
  if (avgOut) {
    html += `<div class="card"><p style="font-size:14px;line-height:1.5">En moyenne, tu dépenses <b>${eur(avgOut)} par mois</b>${avgInc ? (avgInc >= avgOut ? `, soit ${eur(avgInc - avgOut)} de moins que ce qui rentre. C’est ce que tu peux mettre de côté.` : `, soit ${eur(avgOut - avgInc)} de plus que ce qui rentre.`) : '.'}</p></div>`;
  } else if (!S.txs.length) {
    html += `<p class="empty">Les graphiques se rempliront dès que ta banque sera connectée.</p>`;
  }
  el.innerHTML = html;
}

// ---------- Comptes ----------
function renderComptes(el) {
  const links = lastLinks();
  let html = `<h1 class="h1">Comptes</h1>`;
  if (!links.length) {
    html += `<div class="card"><h2>Aucune banque connectée</h2><p class="sub">Connecte ta banque pour que tes opérations arrivent toutes seules. Tu te connectes sur le site de ta banque : l’appli ne voit jamais ton mot de passe.</p>
      <button class="btn" data-act="bank-pick">${icon(I.bank, 18)}Connecter ma banque</button></div>`;
  }
  for (const l of links) {
    const ok = l.status === 'active';
    const accs = S.accounts.filter((a) => a.link_id === l.id);
    const vu = l.valid_until ? new Date(l.valid_until) : null;
    const soon = vu && vu.getTime() - Date.now() < 14 * 864e5;
    html += `<div class="card">
      <div class="row"><h2 style="font-size:18px;font-weight:700">${esc(l.aspsp_name)}</h2>
        ${ok ? `<span class="status ok">${icon(I.check, 12)}Connecté</span>` : `<span class="status ko">${icon(I.warn, 12)}À reconfirmer</span>`}</div>
      <p class="sub">${ok ? 'Tes opérations arrivent toutes seules quand tu ouvres l’appli. Dernière mise à jour : ' + since(l.last_sync) + '.' : 'L’accès a expiré. Reconfirme-le sur le site de ta banque pour recevoir tes nouvelles opérations.'}</p>
      ${l.last_error && ok ? `<p class="sub" style="color:var(--warn)">Dernier souci : ${esc(l.last_error)}</p>` : ''}
      ${accs.map((a) => `<button class="sw" role="switch" aria-checked="${a.in_budget}" data-act="acc" data-id="${a.id}">
        <span style="display:flex;flex-direction:column;min-width:0"><span style="font-size:15px;font-weight:500">${esc(a.name || 'Compte')} · ${a.balance === null ? '—' : eur(a.balance, 2)}</span><span class="sub" style="font-size:12px">${a.in_budget ? 'Compté dans le budget' : 'Pas compté dans le budget (épargne)'}</span></span>
        <span class="t"><span class="k"></span></span></button>`).join('')}
      ${ok ? `<button class="btn ${S.syncing ? 'spin' : ''}" data-act="sync">${icon(I.sync, 18)}Mettre à jour maintenant</button>` : ''}
      <p class="sub" style="font-size:12px">${vu ? 'Par sécurité, ta banque demande de reconfirmer l’accès de temps en temps. ' + (ok ? 'Prochaine fois : ' + vu.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + '.' : '') : ''}</p>
      <button class="btn ${ok && !soon ? 'ghost' : ''}" data-act="reconnect" data-name="${esc(l.aspsp_name)}">Reconfirmer l’accès</button>
    </div>`;
  }
  if (links.length) html += `<button class="btn dash" data-act="bank-pick">Connecter une autre banque</button>`;
  html += `<div class="card" style="padding:4px 16px;gap:0">
    <button class="set" data-act="cats"><span>Mes catégories</span><span class="sub" style="display:flex;align-items:center;gap:6px">${expenseCats().length}${icon(I.chev, 16)}</span></button>
    <button class="set" data-act="export"><span>Exporter mes opérations</span><span class="sub" style="display:flex;align-items:center;gap:6px">Fichier tableur${icon(I.chev, 16)}</span></button>
    <button class="set" data-act="logout"><span>Se déconnecter</span><span class="sub" style="display:flex;align-items:center;gap:6px">${esc(S.user?.email || '')}</span></button>
  </div>
  <p class="sub" style="font-size:12px;text-align:center">Connexion bancaire sécurisée par Enable Banking (agréé DSP2). Lecture seule : l’appli ne peut faire aucun paiement.</p>`;
  el.innerHTML = html;
}
async function openBankPicker() {
  openSheet(`<span class="handle"></span><div><h2 style="font-size:18px;font-weight:700">Choisis ta banque</h2><p class="sub" style="margin-top:4px">Tu seras redirigé vers le site de ta banque pour te connecter, puis tu reviendras ici.</p></div>
    <label class="search">${icon(I.search, 18)}<input id="bq" type="search" value="CIC" aria-label="Rechercher une banque"></label>
    <div id="blist" style="display:flex;flex-direction:column;gap:8px"><div class="loader" style="align-self:center;margin:20px"></div></div>`);
  try {
    if (!S._banks) S._banks = (await bank('banks', { country: 'FR' })).banks;
    filterBanks();
  } catch (e) { $('#blist').innerHTML = `<p class="empty">Impossible de charger la liste : ${esc(e.message)}</p>`; }
}
function filterBanks() {
  const box = $('#blist'); if (!box || !S._banks) return;
  const q = norm($('#bq')?.value || '');
  const list = S._banks.filter((b) => norm(b.name).includes(q)).slice(0, 30);
  box.innerHTML = list.length ? list.map((b) => `<button class="catbtn" data-act="bank-go" data-name="${esc(b.name)}">${b.logo ? `<img src="${esc(b.logo)}" alt="" width="28" height="28" style="border-radius:6px;background:#fff;object-fit:contain">` : ''}${esc(b.name)}</button>`).join('') : '<p class="empty">Aucune banque trouvée.</p>';
}
function openCatsSheet() {
  const ex = expenseCats();
  openSheet(`<span class="handle"></span><div><h2 style="font-size:18px;font-weight:700">Mes catégories</h2><p class="sub" style="margin-top:4px">Renomme, ajoute ou supprime. Les montants se règlent dans l’onglet Budget.</p></div>
    <div style="display:flex;flex-direction:column;gap:8px">${ex.map((c) => `<div class="catedit"><span class="dot" style="background:${c.color}"></span><input data-catname="${c.id}" value="${esc(c.name)}" aria-label="Nom de la catégorie" maxlength="24"><button data-act="cat-del" data-id="${c.id}" aria-label="Supprimer ${esc(c.name)}">${icon(I.trash, 18)}</button></div>`).join('')}</div>
    ${ex.length < PALETTE.length ? `<button class="btn dash" data-act="cat-add">+ Ajouter une catégorie</button>` : '<p class="sub">8 catégories au maximum, pour que les couleurs restent bien distinctes.</p>'}
    <p class="sub" style="font-size:12px">« Revenus » et « Épargne » sont fixes : l’épargne n’est jamais comptée comme une dépense.</p>`);
}
async function addCat() {
  const used = new Set(expenseCats().map((c) => c.color));
  const color = PALETTE.find((p) => !used.has(p)) || PALETTE[0];
  let name = 'Nouvelle catégorie', n = 2;
  while (S.cats.some((c) => c.name === name)) name = 'Nouvelle catégorie ' + n++;
  const r = await sb.from('categories').insert({ name, kind: 'expense', color, monthly_limit: 0, position: S.cats.length }).select().single();
  if (r.error) return toast('Impossible : ' + r.error.message);
  S.cats.push(r.data); index(); renderAll(); openCatsSheet();
  setTimeout(() => { const i = document.querySelector(`[data-catname="${r.data.id}"]`); i?.focus(); i?.select(); }, 450);
}
async function delCat(id) {
  const c = catById[id]; if (!c) return;
  if (!confirm(`Supprimer « ${c.name} » ? Ses opérations repasseront « à classer ».`)) return;
  const r = await sb.from('categories').delete().eq('id', id);
  if (r.error) return toast('Impossible : ' + r.error.message);
  S.cats = S.cats.filter((x) => x.id !== id);
  S.txs.forEach((t) => { if (t.category_id === id) t.category_id = null; });
  S.rules = S.rules.filter((x) => x.category_id !== id);
  index(); saveCache(); renderAll(); openCatsSheet();
}
async function renameCat(id, name) {
  name = name.trim(); const c = catById[id];
  if (!c || !name || name === c.name) return;
  if (S.cats.some((x) => x.id !== id && norm(x.name) === norm(name))) { toast('Une catégorie porte déjà ce nom.'); openCatsSheet(); return; }
  c.name = name; renderAll(); saveCache();
  const r = await sb.from('categories').update({ name }).eq('id', id);
  if (r.error) toast('Pas enregistré : ' + r.error.message);
}
function exportCsv() {
  const accName = (id) => accById[id]?.name || '';
  const lines = [['Date', 'Libellé', 'Détail', 'Montant', 'Catégorie', 'Compte'].join(';')];
  S.txs.forEach((t) => lines.push([t.booking_date, prettyLabel(t.label), t.details, String(t.amount).replace('.', ','), catById[t.category_id]?.name || 'À classer', accName(t.account_id)]
    .map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';')));
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'operations-' + isoLocal(new Date()) + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- Panneau du bas ----------
function openSheet(html) {
  $('#sheet').innerHTML = html; $('#sheet').scrollTop = 0;
  requestAnimationFrame(() => $('#app').classList.add('sheet-open'));
}
function closeSheet() { $('#app').classList.remove('sheet-open'); }

// ---------- Interactions ----------
const ACT = {
  tab: (b) => setTab(b.dataset.tab),
  sync: () => doSync(false),
  'bank-pick': openBankPicker,
  'bank-go': (b) => startBank(b.dataset.name),
  reconnect: (b) => startBank(b.dataset.name),
  donut: (b) => { S.sel = S.sel === b.dataset.id ? null : b.dataset.id; updateDonut(); },
  chip: (b) => { S.chip = b.dataset.id; S.opsLimit = 120; document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b)); renderOpsList(); },
  op: (b) => openCatSheet(b.dataset.id),
  setcat: (b) => setCat(b.dataset.id),
  more: () => { S.opsLimit += 150; renderOpsList(); },
  brow: (b) => {
    const id = b.dataset.id; S.open = S.open === id ? null : id;
    document.querySelectorAll('.brow').forEach((r) => {
      const bt = r.querySelector('[data-act=brow]'), on = bt.dataset.id === S.open;
      r.querySelector('.exp').classList.toggle('open', on); bt.setAttribute('aria-expanded', on);
    });
  },
  minus: (b) => changeLimit(b.dataset.id, -10),
  plus: (b) => changeLimit(b.dataset.id, 10),
  bmonth: (b) => { S.budgetOff = Math.min(0, Math.max(-12, S.budgetOff + Number(b.dataset.d))); render('budget', true); },
  bar: (b) => { S.bar = Number(b.dataset.i); render('evolution', false); },
  'go-unc': () => { S.chip = 'aclasser'; render('operations'); setTab('operations'); },
  acc: async (b) => {
    const a = accById[b.dataset.id]; if (!a) return;
    a.in_budget = !a.in_budget; renderAll();
    const r = await sb.from('accounts').update({ in_budget: a.in_budget }).eq('id', a.id);
    if (r.error) toast('Pas enregistré : ' + r.error.message); else saveCache();
  },
  cats: openCatsSheet,
  'cat-add': addCat,
  'cat-del': (b) => delCat(b.dataset.id),
  export: exportCsv,
  logout: async () => {
    if (!confirm('Te déconnecter de l’appli sur cet appareil ?')) return;
    try { localStorage.removeItem(cacheKey()); } catch (e) { /* rien */ }
    await sb.auth.signOut(); location.reload();
  }
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const f = ACT[b.dataset.act];
  if (f) { e.preventDefault(); f(b, e); }
});
$('#sheetbg').addEventListener('click', closeSheet);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
document.addEventListener('input', (e) => {
  if (e.target.id === 'q') { S.q = e.target.value; S.opsLimit = 120; renderOpsList(); }
  if (e.target.id === 'bq') filterBanks();
});
document.addEventListener('change', (e) => { const id = e.target.dataset?.catname; if (id) renameCat(id, e.target.value); });
document.addEventListener('change', (e) => { if (e.target.id === 'always') S.always = e.target.checked; });
window.addEventListener('resize', () => moveInd());

// ---------- Connexion ----------
let signup = false;
function showLogin(msg = '') {
  busy(); $('#login').classList.remove('hidden'); $('#lmsg').textContent = msg; setLoginMode();
}
function setLoginMode() {
  $('#lin').textContent = signup ? 'Créer mon compte' : 'Se connecter';
  $('#lup').textContent = signup ? 'J’ai déjà un compte' : 'Créer mon compte';
  $('#lpass').autocomplete = signup ? 'new-password' : 'current-password';
  $('#lprenomf').classList.toggle('hidden', !signup);
}
$('#lup').addEventListener('click', () => { signup = !signup; $('#lmsg').textContent = signup ? 'Choisis un mot de passe d’au moins 8 caractères.' : ''; setLoginMode(); });
$('#login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#lemail').value.trim(), password = $('#lpass').value;
  $('#lin').disabled = true; $('#lmsg').textContent = signup ? 'Création du compte…' : 'Connexion…';
  try {
    if (signup) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: REDIRECT, data: { prenom: $('#lprenom').value.trim() } } });
      if (error) throw error;
      if (!data.session) { $('#lmsg').textContent = 'Compte créé. Ouvre le lien reçu par e-mail pour le confirmer, puis reviens ici.'; return; }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
  } catch (err) {
    const m = String(err.message || err);
    $('#lmsg').textContent = /invalid login/i.test(m) ? 'E-mail ou mot de passe incorrect.' : /not confirmed/i.test(m) ? 'Confirme d’abord ton adresse avec le lien reçu par e-mail.' : /signups not allowed|signup is disabled/i.test(m) ? 'Les nouveaux comptes sont fermés.' : m;
  } finally { $('#lin').disabled = false; }
});

let started = false;
async function start(session) {
  if (started) return; started = true;
  S.user = session.user;
  S.prenom = session.user.user_metadata?.prenom || '';
  $('#login').classList.add('hidden');
  buildNav();
  const cached = loadCache();
  if (cached) { index(); renderAll(); render(S.tab, true); } else busy('Chargement…');
  try {
    await loadAll(); renderAll(); if (!cached) render(S.tab, true);
  } catch (e) { toast('Chargement impossible : ' + e.message, 6000); }
  busy();
  const returning = new URLSearchParams(location.search).has('state') || new URLSearchParams(location.search).has('error');
  if (returning) await handleBankReturn();
  else {
    const l = lastLinks().find((x) => x.status === 'active');
    if (l && (!l.last_sync || Date.now() - new Date(l.last_sync).getTime() > 4 * 3600e3)) doSync(true);
  }
}
sb.auth.onAuthStateChange((ev, session) => { if (session && !started) start(session); });
(async () => {
  busy('Chargement…');
  const { data } = await sb.auth.getSession();
  if (data.session) start(data.session); else showLogin();
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
