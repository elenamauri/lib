// Immagine da condividere: copertina, titolo, autore e, se richiesto, il ricordo
const W = 1080, H = 1350, F = '"Instrument Sans", system-ui, sans-serif', cache = new Map();

// La copertina va scaricata come file, ma Google non lo permette: si passa da wsrv.nl, un servizio
// gratuito che ripubblica le immagini. Riceve solo l'indirizzo della copertina, nient'altro.
const ponte = u => 'https://wsrv.nl/?' + new URLSearchParams({ url: u, w: '800', output: 'jpg' });
async function scarica(b) {
  if (cache.has(b.id + (b.c || [])[0])) return cache.get(b.id + (b.c || [])[0]);
  const urls = [...(b.c || [])];
  if (urls.length && b.isbn) urls.push(`https://covers.openlibrary.org/b/isbn/${b.isbn}-L.jpg?default=false`);
  for (const u of urls.flatMap(u => /^https:\/\/books\.google\./.test(u) ? [ponte(u)] : [u, ponte(u)])) {
    try {
      const r = await fetch(u, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000) });
      if (!r.ok) continue;
      const i = new Image(); i.src = URL.createObjectURL(await r.blob()); await i.decode();
      if (i.naturalWidth < 40) continue;
      cache.set(b.id + b.c[0], i); return i;
    } catch { }
  }
  return null;
}

function righe(x, testo, largo, max) {
  const out = [];
  for (const par of testo.split(/\n+/)) {
    let r = '';
    for (let p of par.split(/\s+/).filter(Boolean)) {
      while (x.measureText(p).width > largo) { let n = p.length; while (x.measureText(p.slice(0, n)).width > largo) n--; if (r) out.push(r); r = ''; out.push(p.slice(0, n)); p = p.slice(n); }
      const t = r ? r + ' ' + p : p;
      if (x.measureText(t).width > largo) { out.push(r); r = p; } else r = t;
    }
    if (r) out.push(r);
  }
  if (out.length > max) { out.length = max; let u = out[max - 1]; while (u && x.measureText(u + '…').width > largo) u = u.slice(0, -1); out[max - 1] = u.trimEnd() + '…'; }
  return out;
}

export async function disegna(b, ricordo) {
  const [img] = await Promise.all([scarica(b), document.fonts.load('500 40px "Instrument Sans"'), document.fonts.load('400 40px "Instrument Sans"')]);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), font = (p, s) => x.font = `${p} ${s}px ${F}`;
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'top';
  font(500, 54); const tit = img ? righe(x, b.t, 820, 3) : [];
  font(400, 38); const aut = img ? righe(x, b.a || '', 820, 1) : [];
  let sm = 42, mem = [];
  if (ricordo) for (; ; sm -= 4) { font(400, sm); mem = righe(x, ricordo, 860, 99); if (mem.length * sm * 1.45 <= 330) break; if (sm <= 30) { mem = righe(x, ricordo, 860, Math.floor(330 / (sm * 1.45))); break; } }
  const testo = (img ? 64 + tit.length * 62 + aut.length * 46 : 0) + (mem.length ? 88 + mem.length * sm * 1.45 : 0);
  const rap = img ? Math.min(1, Math.max(.55, img.naturalWidth / img.naturalHeight)) : 2 / 3;
  let ch = Math.min(H - 180 - testo, mem.length ? 600 : 780), cw = ch * rap;
  if (cw > 620) { cw = 620; ch = cw / rap; }
  let y = (H - ch - testo) / 2, cx = (W - cw) / 2;
  if (img) {
    x.save(); x.beginPath(); x.roundRect(cx, y, cw, ch, 8); x.clip();
    const k = Math.max(cw / img.naturalWidth, ch / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    x.imageSmoothingQuality = 'high'; x.drawImage(img, cx + (cw - iw) / 2, y + (ch - ih) / 2, iw, ih); x.restore();
    x.strokeStyle = '#0000001f'; x.lineWidth = 2; x.beginPath(); x.roundRect(cx, y, cw, ch, 8); x.stroke();
  } else {
    x.strokeStyle = '#000'; x.lineWidth = 3; x.strokeRect(cx, y, cw, ch); x.fillStyle = '#000'; x.textAlign = 'left';
    const s = cw * .12; font(500, s); righe(x, b.t, cw * .8, 6).forEach((r, i) => x.fillText(r, cx + cw * .1, y + ch * .07 + i * s * 1.1));
    font(400, s * .62); const a = righe(x, b.a || '', cw * .8, 2); a.forEach((r, i) => x.fillText(r, cx + cw * .1, y + ch * .93 - (a.length - i) * s * .74));
  }
  y += ch + (img ? 52 : 0); x.textAlign = 'center'; x.fillStyle = '#000';
  font(500, 54); for (const r of tit) { x.fillText(r, W / 2, y); y += 62; }
  if (img) y += 12; x.fillStyle = '#666'; font(400, 38); for (const r of aut) { x.fillText(r, W / 2, y); y += 46; }
  if (mem.length) { y += 40; x.fillStyle = '#e2e2e2'; x.fillRect(110, y, W - 220, 2); y += 48; x.fillStyle = '#000'; font(400, sm); for (const r of mem) { x.fillText(r, W / 2, y); y += sm * 1.45; } }
  return c;
}

// Pagina pubblica del libro: le app di messaggi ne mostrano l'anteprima con la copertina
export function pagina(b) {
  for (const u of b.c || []) { const m = /^https:\/\/books\.google\.[^/]+\/.*[?&]id=([\w-]+)/.exec(u); if (m) return 'https://books.google.it/books?id=' + m[1]; }
  return /^\d{13}$/.test(b.isbn || '') ? 'https://openlibrary.org/isbn/' + b.isbn : '';
}
