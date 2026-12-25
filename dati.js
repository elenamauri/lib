// Salvataggio sul telefono (IndexedDB) e backup su GitHub
const db = new Promise((ok, no) => {
  const r = indexedDB.open('libreria', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const tx = async (mode, fn) => { const d = await db; return new Promise((ok, no) => { const t = d.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
export const leggi = k => tx('readonly', s => s.get(k));
export const scrivi = (k, v) => tx('readwrite', s => s.put(v, k));

const FILE = 'libreria.json';
let cfg = {}, busy = null, timer, libri = () => [], avvisa = () => {};
export const stato = () => cfg;
const salvaCfg = () => scrivi('backup', cfg);
export async function avvia(prendi, cambia) { libri = prendi; avvisa = cambia; cfg = await leggi('backup') || {}; }

const testo = () => JSON.stringify({ versione: 1, libri: libri() }, null, 1);
// Stesso identificativo che GitHub assegna al file: dice se qualcosa è cambiato
async function impronta(s) {
  const b = new TextEncoder().encode(s), h = new TextEncoder().encode(`blob ${b.length}\0`), all = new Uint8Array(h.length + b.length);
  all.set(h); all.set(b, h.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map(x => x.toString(16).padStart(2, '0')).join('');
}
const b64 = s => { let o = ''; for (const x of new TextEncoder().encode(s)) o += String.fromCharCode(x); return btoa(o); };

class ErrGit extends Error { constructor(m, s) { super(m); this.status = s; } }
async function api(path, opt = {}, c = cfg, raw) {
  let r;
  try { r = await fetch(`https://api.github.com/repos/${c.repo}${path}`, { cache: 'no-store', ...opt, headers: { Authorization: 'Bearer ' + c.token, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' } }); }
  catch { throw new ErrGit('Nessuna connessione', 0); }
  if (r.ok) return raw ? r.text() : r.json();
  const m = { 401: 'La chiave GitHub non è valida o è scaduta', 403: 'La chiave GitHub non ha il permesso di scrivere nel repository', 404: 'Repository non trovato, o la chiave non può vederlo' }[r.status];
  throw new ErrGit(m || 'GitHub ha risposto con un errore ' + r.status, r.status);
}
const shaRemoto = c => api('/contents/' + FILE, {}, c).then(j => j.sha, x => { if (x.status === 404) return null; throw x; });

export async function collega(repo, token) {
  repo = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$|\/+$/g, '');
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Scrivi il repository come nome-utente/nome-repository');
  const c = { repo, token: token.trim() }, info = await api('', {}, c);
  if (!info.private) throw new Error('Questo repository è pubblico: chiunque leggerebbe le tue note. Usane uno privato.');
  cfg = c; await salvaCfg(); await salva();
}
export async function scollega() { clearTimeout(timer); cfg = {}; await salvaCfg(); }

export function salva(forza) {
  if (!cfg.token) return Promise.resolve();
  clearTimeout(timer);
  return busy = (busy || Promise.resolve()).then(() => invia(forza)).finally(() => avvisa());
}
async function invia(forza) {
  const c = cfg; if (!c.token) return;
  try {
    const s = testo(), mia = await impronta(s);
    if (mia === c.sha && !c.errore && !c.conflitto) return;
    const loro = await shaRemoto(c);
    if (loro !== mia) {
      // Su GitHub c'è qualcosa che questo telefono non ha scritto: decide lei
      if (loro && loro !== c.sha && loro !== c.attesa && !forza) { c.conflitto = true; c.errore = ''; await salvaCfg(); return; }
      c.attesa = mia; await salvaCfg();
      await api('/contents/' + FILE, { method: 'PUT', body: JSON.stringify({ message: 'Backup ' + new Date().toLocaleString('it-IT'), content: b64(s), ...(loro ? { sha: loro } : {}) }) }, c);
    }
    Object.assign(c, { sha: mia, attesa: '', ultimo: Date.now(), errore: '', conflitto: false });
  } catch (x) { if (x.status !== 0) c.errore = x.message; c.sospeso = true; if (c === cfg) await salvaCfg(); return; }
  c.sospeso = false;
  if (c === cfg) await salvaCfg();
}
export const programma = () => { if (!cfg.token) return; clearTimeout(timer); timer = setTimeout(() => salva(), 15000); };

export async function copie() {
  const l = await api(`/commits?path=${FILE}&per_page=100`), g = new Map();
  for (const x of l) { const t = +new Date(x.commit.committer.date), d = new Date(t).toDateString(); if (!g.has(d)) g.set(d, { ref: x.sha, t }); }
  return [...g.values()].slice(0, 14);
}
export async function leggiCopia(ref) {
  const j = JSON.parse(await api(`/contents/${FILE}${ref ? '?ref=' + ref : ''}`, {}, cfg, true));
  if (!Array.isArray(j.libri) || !j.libri.every(b => b && b.id && b.t && Array.isArray(b.reads) && Array.isArray(b.notes))) throw new Error('Questa copia non è leggibile');
  return j.libri;
}
// Dopo aver adottato la copia di GitHub, il telefono e il repository coincidono
export async function allinea() { cfg.sha = await shaRemoto(cfg); cfg.conflitto = false; cfg.ultimo = Date.now(); await salvaCfg(); }
