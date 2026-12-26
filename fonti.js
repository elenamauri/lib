// Ricerca dei libri: Google Books (trame, copertine) e Open Library (riserva)
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const surname = a => norm(String(a || '').split(',')[0]).split(' ').pop();
export const chiave = b => norm(b.t) + '|' + surname(b.a);
const isbnOf = q => { const n = q.replace(/[\s-]/g, ''); return /^(\d{13}|\d{9}[\dXx])$/.test(n) ? n : ''; };
const plain = h => new DOMParser().parseFromString(String(h || '').replace(/<(br|\/p)[^>]*>/gi, '\n'), 'text/html').body.textContent.replace(/\n{3,}/g, '\n\n').trim();
const wait = ms => new Promise(r => setTimeout(r, ms));

async function getJson(url, signal) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { signal });
    if (r.ok) return r.json();
    if (i < 1 && r.status >= 500) { await wait(1000); continue; }
    const j = await r.json().catch(() => ({}));
    throw Object.assign(new Error(j.error?.message || 'Errore ' + r.status), { status: r.status });
  }
}

async function volumi(q, key, signal, extra = {}) {
  const p = new URLSearchParams({ q, maxResults: '20', printType: 'books', country: 'IT', key, ...extra });
  const j = await getJson('https://www.googleapis.com/books/v1/volumes?' + p, signal);
  return (j.items || []).map(x => x.volumeInfo).filter(v => v?.title).map(v => ({
    t: v.title, a: (v.authors || []).join(', '), pl: plain(v.description), it: v.language === 'it',
    c: [v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail].filter(Boolean).map(u => u.replace(/^http:/, 'https:').replace('&edge=curl', '')),
    isbn: (v.industryIdentifiers || []).find(x => x.type === 'ISBN_13')?.identifier || ''
  }));
}

async function openLibrary(o, signal) {
  const p = new URLSearchParams({ ...o, lang: 'it', limit: '15', fields: 'key,title,author_name,cover_i,editions,editions.title,editions.cover_i,editions.language' });
  const j = await getJson('https://openlibrary.org/search.json?' + p, signal);
  return (j.docs || []).map(d => {
    const x = d.editions?.docs?.[0] || {};
    return { key: d.key, t: x.title || d.title, a: (d.author_name || []).slice(0, 2).join(', '), pl: '', isbn: '',
      it: (x.language || []).includes('ita'), c: [...new Set([x.cover_i, d.cover_i])].filter(i => i > 0).map(coverOL) };
  });
}
const coverOL = i => `https://covers.openlibrary.org/b/id/${i}-L.jpg?default=false`;

// Unisce le edizioni dello stesso libro. I risultati già mostrati restano al loro posto.
function unisci(list, nuovi) {
  for (const n of nuovi) {
    const o = list.find(x => chiave(x) === chiave(n));
    if (!o) { list.push({ ...n, c: [...n.c] }); continue; }
    if (n.it && !o.it) { if (n.pl) o.pl = n.pl; o.c = [...n.c, ...o.c]; o.it = true; }
    else { if (!o.pl && (n.it || !o.it)) o.pl = n.pl; o.c.push(...n.c); }
    o.c = [...new Set(o.c)].slice(0, 4);
    o.isbn ||= n.isbn;
  }
  return list;
}

export async function cerca(testo, key, signal, mostra) {
  const isbn = isbnOf(testo), list = [], errori = [];
  const google = async () => {
    if (!key) return;
    let l = await volumi(isbn ? 'isbn:' + isbn : testo, key, signal, isbn ? {} : { langRestrict: 'it' });
    if (l.length < 3 && !isbn) l = l.concat(await volumi(testo, key, signal));
    unisci(list, l); mostra([...list], true);
  };
  const open = async () => {
    const l = await openLibrary(isbn ? { isbn } : { q: testo }, signal);
    unisci(list, l); mostra([...list], true);
  };
  const r = await Promise.allSettled([google(), open()]);
  if (signal.aborted) return;
  r.forEach((x, i) => { if (x.status === 'rejected') errori.push({ da: i ? 'open' : 'google', status: x.reason?.status, msg: x.reason?.message }); });
  mostra(list, false, errori);
}

// Copertine di tutte le edizioni trovate per un libro
export async function edizioni(b, key, signal) {
  const a = b.a.split(',')[0], stesso = x => surname(x.a) === surname(b.a);
  const r = await Promise.allSettled([
    key ? volumi(`intitle:"${b.t}"` + (a ? ` inauthor:"${a}"` : ''), key, signal, { maxResults: '40' }) : [],
    openLibrary(a ? { title: b.t, author: a } : { title: b.t }, signal).then(async l => {
      const w = l.find(stesso); if (!w) return [];
      const j = await getJson(`https://openlibrary.org${w.key}/editions.json?limit=100`, signal).catch(() => ({}));
      const ed = (j.entries || []).filter(x => x.covers?.[0] > 0).sort((x, y) => ita(y) - ita(x));
      return [w, ...ed.map(x => ({ a: w.a, c: [coverOL(x.covers[0])] }))];
    })
  ]);
  if (r.every(x => x.status === 'rejected')) throw r[1].reason;
  const l = r.flatMap(x => x.status === 'fulfilled' ? x.value : []).filter(stesso);
  return [...new Set(l.sort((x, y) => !!y.it - !!x.it).flatMap(x => x.c))].slice(0, 18);
}
const ita = x => +(x.languages || []).some(l => l.key === '/languages/ita');

// Pagina pubblica del libro: le app di messaggi ne mostrano l'anteprima con la copertina
export function pagina(b) {
  for (const u of b.c || []) { const m = /^https:\/\/books\.google\.[^/]+\/.*[?&]id=([\w-]+)/.exec(u); if (m) return 'https://books.google.it/books?id=' + m[1]; }
  return /^\d{13}$/.test(b.isbn || '') ? 'https://openlibrary.org/isbn/' + b.isbn : '';
}
