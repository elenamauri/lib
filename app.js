import{cerca,edizioni,chiave}from'./fonti.js';
import*as D from'./dati.js';
import{disegna,pagina}from'./cartolina.js';
const VERSIONE=10;
const{leggi,scrivi}=D;
const $=s=>document.querySelector(s),app=$('#app'),sheet=$('#sheet');
const e=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fd=d=>d?new Date(d+'T12:00').toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'}):'';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
// Sotto c'è sempre la copertina in bianco e nero: resta visibile se l'immagine manca
const cover=b=>{const[c,...k]=b.c||[];return`<span class="cv ${b.t.length>24?'l':''}"><b>${e(b.t)}</b><i>${e(b.a)}</i>${c?`<img src="${e(c)}" alt="" data-alt="${e(JSON.stringify(k))}" ${get(b.id)?'data-keep':''} referrerpolicy="no-referrer">`:''}</span>`};
const nuovo=x=>({id:x.id||uid(),t:x.t,a:x.a,pl:x.pl||'',c:x.c||[],isbn:x.isbn||'',st:'wish',reads:[],notes:[],by:''});
const R=(s,f,v,m)=>({id:uid(),s,f,v,m}),N=(x,p,d,k='nota')=>({id:uid(),x,p,d,k});
const ST=[['wish','In wishlist'],['reading','In lettura'],['read','Letto'],['left','Lasciato a metà']];
const stSel=(b,x='')=>`<select data-st data-id="${e(b.id)}" ${x}>${ST.filter(o=>o[0]!=='wish'||!b.reads.some(x=>x.f)).map(o=>`<option value="${o[0]}" ${o[0]===b.st?'selected':''}>${o[1]}</option>`).join('')}</select>`;
const FL=[['','Tutti gli stati'],['reading','In lettura'],['read','Letti'],['left','Lasciati a metà']];
const PEN='<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z"/>';
const rg=x=>x.f?(x.s?`Dal ${x.s.slice(0,4)===x.f.slice(0,4)?fd(x.s).replace(/ \d{4}$/,''):fd(x.s)} al ${fd(x.f)}`:`Finito il ${fd(x.f)}`):x.s?`Iniziato il ${fd(x.s)}`:'';
let sr=false,fs='',shut=false,S,q='',yr='',view='grid',aq='',T,onSave=null,found=[],fst={},ctl,key='',cop=null,edl=[];
const pref=(k,v)=>{try{if(v===undefined)return localStorage.getItem('libreria-'+k);localStorage.setItem('libreria-'+k,v)}catch{}return null};
const save=()=>scrivi('libri',S).then(()=>D.programma(),()=>toast('Non riesco a salvare sul telefono: controlla lo spazio libero'));
const ok=u=>/^https:\/\//.test(u||'');
const hm=t=>new Date(t).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}),ft=t=>{const a=new Date(t);return(a.toDateString()===new Date().toDateString()?'oggi':'il '+a.toLocaleDateString('it-IT',{day:'numeric',month:'long'}))+' alle '+hm(t)};
const get=id=>S.find(b=>b.id===id),last=b=>b.reads[0],vt=v=>v?`Voto ${v} su 5`:'';
const has=(b,s)=>[b.t,b.a,b.by,...b.reads.map(r=>r.m),...b.notes.map(n=>n.x)].join(' ').toLowerCase().includes(s);
const TAG={reading:'In lettura',left:'A metà'};
const li=(b,x='')=>`<button class="row m" data-go="${e(b.id)}">${cover(b)}<span><h3>${e(b.t)}</h3><span class="s">${e(b.a)}${x}</span></span></button>`;
const books=(l,all)=>view==='list'?l.map(o=>li(o.b,o.k==='read'?'':'<br>'+(o.k==='left'?'Lasciato a metà':'In lettura'))).join(''):all?`<div class="sps">${l.map(o=>spine(o.b)).join('')}</div>`:`<div class="shelf">${l.map(o=>`<div>${pick(o.b,TAG[o.k])}</div>`).join('')}</div>`;
// Una voce per ogni lettura: chiusa, in corso o lasciata a metà
const entries=()=>S.flatMap(b=>{const l=b.reads.filter(x=>x.f).map(x=>({b,k:'read',d:x.f}));if(TAG[b.st]&&!(b.st==='left'&&last(b)?.f))l.push({b,k:b.st,d:last(b)?.s||today()});return l}).filter(o=>!fs||o.k===fs);
const pick=(b,t)=>`<button class="pick" style="position:relative" data-go="${e(b.id)}" aria-label="${e(b.t)}, ${e(b.a)}${t?', '+t:''}">${cover(b)}${t?`<span class="tag">${t}</span>`:''}</button>`;
const spine=b=>{const c=(b.c||[])[0],n=[...b.id].reduce((a,x)=>a+x.charCodeAt(0),0)%5;return`<button class="sp" data-go="${e(b.id)}" aria-label="${e(b.t)}, ${e(b.a)}"><span class="${ok(c)?'':'no'}" style="height:${128+n*5}px${ok(c)?`;background-image:linear-gradient(#0007,#0007),url(${e(c.replace(/[()'"\\\s]/g,escape))})`:''}"><u>${e(b.t)}</u></span></button>`};
const head=(t,s)=>`<div class="yr"><h2>${t}</h2><span class="s">${s}</span></div>`,nl=n=>n===1?'1 libro':n+' libri';

const I=(d,l)=>`<svg viewBox="0 0 24 24" role="img" aria-label="${l}">${d}</svg>`,X='<path d="M5 5l14 14M19 5L5 19"/>';
const years=()=>{const y={};entries().forEach(o=>(y[o.d.slice(0,4)]??=[]).push(o));const ys=Object.keys(y).sort().reverse(),all=yr==='all'&&ys.length>0;return{y,ys,all,c:all||y[yr]?yr:ys[0]}};
function bar(){
 if(sr)return`<input id="q" type="search" aria-label="Cerca tra titoli, autori e note" placeholder="Cerca titoli, autori, note" value="${e(q)}"><button class="ic" data-act="nosr">${I(X,'Chiudi la ricerca')}</button>`;
 const {y,ys,all,c}=years(),n=all?new Set(Object.values(y).flat().map(o=>o.b.id)).size:(y[c]||[]).length;
 return`<div class="ti"><h1>${all?'Tutti gli anni':c||'Libreria'}</h1>${ys.length?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8l8 8 8-8"/></svg><select id="yr" aria-label="Anno">${[...ys.map(k=>[k,k]),['all','Tutti gli anni']].map(o=>`<option value="${o[0]}" ${o[0]===c?'selected':''}>${o[1]}</option>`).join('')}</select>`:''}</div><span class="s n">${ys.length&&!all?nl(n):''}</span><button class="ic" data-act="sr">${I('<circle cx="10.5" cy="10.5" r="6.500"/><path d="M15.500 15.500 21 21"/>','Cerca')}</button><button class="ic" data-act="opt">${I('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>','Vista e stato')}</button><a class="ic" href="#impostazioni">${I('<path d="M12 2.800l1 2.700 2.200.9 2.600-1.200 1.700 1.700-1.200 2.600.9 2.200 2.700 1v2.400l-2.700 1-.9 2.200 1.200 2.600-1.700 1.700-2.600-1.200-2.200.9-1 2.700h-2.400l-1-2.700-2.200-.9-2.600 1.200-1.700-1.700 1.200-2.600-.9-2.200-2.700-1v-2.400l2.700-1 .9-2.200-1.200-2.600 1.700-1.700 2.600 1.200 2.200-.9 1-2.700z" transform="translate(1.900 -.2) scale(.92)"/><circle cx="12" cy="12" r="3.200"/>','Impostazioni')}</a>`}
const ref=()=>{$('#bar').innerHTML=bar();$('#list').innerHTML=list()};
function list(){
 const s=q.trim().toLowerCase();
 if(s){const f=S.filter(b=>has(b,s));return f.length?head('Risultati',nl(f.length))+f.map(b=>li(b,(b.t+' '+b.a).toLowerCase().includes(s)?'':'<br>Trovato nelle tue note')).join(''):`<div class="empty"><h2>Nessun libro trovato</h2><p class="s">Prova con una parola che potresti aver scritto in una nota.</p></div>`}
 const {y,ys,c,all}=years(),f=fs?`<div class="on"><span class="s">Solo: ${FL.find(o=>o[0]===fs)[1].toLowerCase()}</span><button class="t" data-act="nofs">Mostra tutti</button></div>`:'';
 if(!ys.length)return f+`<div class="empty"><h2>${fs?'Nessun libro con questo stato':'La libreria è vuota'}</h2><p class="s">${fs?'Torna a tutti gli stati per rivedere lo scaffale.':'Qui trovi i libri che stai leggendo e quelli che hai letto, divisi per anno.'}</p>${fs?'':'<a class="b" style="display:inline-block;text-decoration:none" href="#aggiungi">Aggiungi il primo libro</a>'}</div>`;
 const key=o=>(o.k==='reading'?'9':'0')+o.d;
 return f+(all?ys:[c]).map(k=>(all?head(k,nl(y[k].length)):'')+books(y[k].sort((a,b)=>key(b).localeCompare(key(a))),all)).join('')}

const V={
libreria(){
 const now=S.filter(b=>b.st==='reading');
 return`${now.length&&!shut?`<section id="top"><div class="in"><div class="tt"><h2>Sto leggendo</h2><button class="x" data-act="shut" aria-label="Chiudi Sto leggendo"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>${now.map(b=>`<div class="now">${pick(b)}<div><h3>${e(b.t)}</h3><p class="s">${e(b.a)}, dal ${fd(last(b)?.s)}</p><div class="r"><button class="b" data-act="note" data-id="${e(b.id)}">Nota</button>${stSel(b,'aria-label="Stato"')}</div></div></div>`).join('')}</div></section>`:''}
 <div class="in">${D.stato().errore||D.stato().conflitto?`<a class="warn" href="#impostazioni"><span>${D.stato().conflitto?'Su GitHub c\'è una libreria diversa':'Il backup non riesce'}</span><span class="s">Controlla</span></a>`:''}<div id="bar">${bar()}</div><div id="list">${list()}</div></div>`},
impostazioni(){const k=D.stato(),fr='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
 // vai: apre un'impostazione, con valore e freccia. fai: esegue un'azione, solo testo
 const vai=(a,t,v)=>`<button class="set" data-act="${a}"><span>${t}</span><span class="v">${v}</span>${fr}</button>`,fai=(a,t,c='')=>`<button class="set fai ${c}" data-act="${a}"><span>${t}</span></button>`;
 const gruppo=(t,r,n='')=>`<section class="grp"><h2>${t}</h2><div>${r}</div>${n?`<p class="s">${n}</p>`:''}</section>`,avviso=(t,s,c='')=>`<div class="set avv ${c}"><span><b>${t}</b><span class="s">${s}</span></span></div>`;
 const rep=k.token?vai('brep','Repository',e(k.repo.split('/')[1])):'',ult=k.ultimo?'Ultimo salvataggio: '+ft(k.ultimo):'Nessun salvataggio ancora';
 const [r,n]=!k.token?[avviso('Backup non attivo','I tuoi libri sono solo su questo telefono')+fai('bon','Collega GitHub'),'']
 :k.conflitto?[avviso('Quale libreria vuoi tenere?','Su GitHub ce n\'è una diversa da quella del telefono. Se hai cambiato telefono, scegli quella di GitHub.')+fai('bloro','Usa quella di GitHub')+fai('bmia','Tieni quella del telefono')+rep,'']
 :k.errore?[avviso('Backup non riuscito',e(k.errore)+'<br>'+ult,'ko')+fai('bon','Cambia chiave')+fai('bnow','Riprova')+rep,'']
 :[avviso(k.sospeso?'Backup in attesa di rete':'Backup attivo',ult)+fai('bnow','Salva adesso')+fai('bcop','Ripristina una copia','del')+rep,k.sospeso?'Riparte da solo appena torna la connessione.':'Si aggiorna da solo dopo ogni modifica.'];
 return`<div class="in"><div class="top2"><button class="ic" data-act="back">${I('<path d="M20 12H4M11 5l-7 7 7 7"/>','Indietro')}</button></div><h1 style="margin-top:6px">Impostazioni</h1>
 ${gruppo('Backup',r,n)}
 ${gruppo('Ricerca',vai('gkey','Google Books',key?'Collegato':'Configura'),key?'':'Aggiunge le trame e più copertine.')}
 ${gruppo('Dati',`<button class="set" data-act="csv" ${S.length?'':'disabled'}><span>File CSV</span><span class="w">Esporta</span></button>`,'Per Excel, Numbers o Fogli Google.')}<p class="s" style="text-align:center;margin-top:28px">Versione ${VERSIONE}</p></div>`},
wishlist(){const w=S.filter(b=>b.st==='wish');return`<div class="in pg"><h1>Wishlist</h1>${w.map(b=>`<div class="sw"><div class="row wl"><button class="pick" data-go="${e(b.id)}" aria-label="${e(b.t)}">${cover(b)}</button><div data-go="${e(b.id)}"><h3>${e(b.t)}</h3><p class="s">${e(b.a)}</p>${b.by?`<p class="n">${e(b.by)}</p>`:''}</div><button class="go" data-act="start" data-id="${e(b.id)}" aria-label="Inizia a leggere ${e(b.t)}">Inizia</button></div><button class="rm" data-act="delw" data-id="${e(b.id)}" aria-label="Elimina ${e(b.t)} dalla wishlist">Elimina</button></div>`).join('')||`<div class="empty"><h2>Nessun libro in attesa</h2><p class="s">Quando qualcuno ti consiglia un titolo, salvalo qui.</p><a class="b" style="display:inline-block;text-decoration:none;margin-top:14px" href="#aggiungi">Aggiungi un libro</a></div>`}</div>`},
aggiungi(){return`<div class="in pg"><h1>Aggiungi un libro</h1><div class="bar aqb"><input id="aq" type="search" aria-label="Titolo, autore o ISBN" placeholder="Titolo, autore o ISBN" value="${e(aq)}"><button class="ic" id="aqx" data-act="noaq" ${aq?'':'hidden'}>${I(X,'Cancella il testo')}</button></div><div id="res">${res()}</div></div>`},
libro(b){const w=last(b),old=b.reads.slice(1),wish=b.st==='wish',id=e(b.id);
 const when=wish||!w?'':w.f?rg(w)+(w.v?`<br>${vt(w.v)}`:''):w.s?`Dal ${fd(w.s)}`:'';
 const why=b.by?`<p class="q">${e(b.by)}</p>`:'';
 return`<div class="in"><div class="top2"><button class="ic" data-act="back">${I('<path d="M20 12H4M11 5l-7 7 7 7"/>','Indietro')}</button><div style="display:flex"><button class="ic" data-act="cond" data-id="${id}">${I('<path d="M12 15V3M7.500 7.500L12 3l4.500 4.500M7 11H5v10h14V11h-2"/>','Condividi')}</button><button class="ic" data-act="menu" data-id="${id}">${I('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/>','Altre azioni')}</button></div></div>
 <div class="hd">${cover(b)}<div><h1 class="${b.t.length>24?'l':''}">${e(b.t)}</h1><p>${e(b.a)}</p>${when?`<p class="s" style="margin-top:6px">${when}</p>`:''}${stSel(b,'aria-label="Stato"')}</div></div>
 ${wish?`<section class="mine"><div><h2>Nota</h2><button class="ic" data-act="by" data-id="${id}">${I(PEN,'Modifica la nota')}</button></div>${b.by?`<p class="big">${e(b.by)}</p>`:'<p class="s">Chi te l\'ha consigliato, o dove l\'hai visto.</p>'}</section>`
 :w?.f?`<section class="mine"><div><h2>Da ricordare</h2><button class="ic" data-act="fin" data-id="${id}" data-r="${e(w.id)}">${I(PEN,'Modifica ricordo, date e voto')}</button></div>${w.m?`<p class="big">${e(w.m)}</p>`:'<p class="s">Non hai ancora scritto niente su questo libro.</p>'}</section>`:''}
 ${wish&&!b.notes.length?'':`<section class="mine"><div><h2>Note</h2><button class="ic" data-act="note" data-id="${id}">${I('<path d="M12 5v14M5 12h14"/>','Aggiungi una nota')}</button></div>${b.notes.map(n=>`<button class="nt" data-act="note" data-id="${id}" data-n="${e(n.id)}"><span class="q">${n.k==='citazione'?'«'+e(n.x)+'»':e(n.x)}</span><span class="s">${n.p?'Pagina '+e(n.p)+', ':''}${fd(n.d)}</span></button>`).join('')||'<p class="s">Idee e citazioni che vuoi ritrovare.</p>'}</section>`}
 ${old.length?`<section class="mine"><div><h2>Letture precedenti</h2></div>${old.map(x=>`<button class="nt" data-act="fin" data-id="${id}" data-r="${e(x.id)}">${x.m?`<span class="q">${e(x.m)}</span>`:''}<span class="s">${rg(x)}${x.v?', '+vt(x.v).toLowerCase():''}</span></button>`).join('')}</section>`:''}</div>
 ${b.pl||(why&&!wish)?`<section class="info"><div class="in">${b.pl?`<h3>Trama</h3><p id="pl" class="${b.pl.length>220?'cl':''}">${e(b.pl)}</p>${b.pl.length>220?'<button class="t" data-act="more">Leggi tutto</button>':''}`:''}${why&&!wish?`<h3>Perché l'hai scelto</h3>${why}`:''}</div></section>`:''}`}};
const segna=(b,m)=>`<button type="button" class="ic bm" data-act="wl" data-id="${e(b.id)}" aria-pressed="${!!m}">${I('<path d="M6 3h12v18l-6-5-6 5z"/>',(m?'Togli dalla wishlist: ':'Salva in wishlist: ')+e(b.t))}</button>`;
function res(){
 const s=aq.trim();if(s.length<3)return key?'':`<p class="s">Per trovare anche le trame, <a href="#impostazioni" style="color:inherit">aggiungi la chiave Google Books</a>.</p>`;
 const g=(fst.err||[]).find(x=>x.da==='google'),due=(fst.err||[]).length>=(key?2:1);
 const w=g?`<p class="err">${g.status===429?'Google Books ha finito le ricerche per oggi: vedi solo Open Library.':g.status===400||g.status===403?'Google Books rifiuta la chiave: controllala nelle impostazioni.':'Google Books non risponde: vedi solo Open Library.'}</p>`:'';
 if(!found.length)return fst.on?'<p class="s">Cerco...</p>':due?`<div class="empty"><h2>Ricerca non riuscita</h2><p class="s">Controlla la connessione e riprova.</p><button class="b" data-act="again">Riprova</button></div>`:w+`<div class="empty"><h2>Nessun libro trovato</h2><p class="s">Prova con meno parole, con il solo autore o con l'ISBN, che trovi sopra il codice a barre.</p></div>`;
 return w+found.map(b=>{const m=S.find(x=>chiave(x)===chiave(b)),id=e(b.id),lib=m&&m.st!=='wish';const apri=lib?`data-go="${e(m.id)}"`:`data-act="info" data-id="${id}"`;return`<div class="row rs"><button class="pick" ${apri} aria-label="${lib?'Apri':'Vedi la trama di'} ${e(b.t)}">${cover(b)}</button><div ${apri}><h3>${e(b.t)}</h3><p class="s">${e(b.a)}</p>${lib?'<p class="s" style="margin-top:8px">Nella tua libreria</p>':''}</div>${lib?'':`<div class="az">${segna(b,m)}<button class="go2" data-act="addlib" data-id="${id}" aria-label="Aggiungi alla libreria ${e(b.t)}">Aggiungi</button></div>`}</div>`}).join('')+(fst.on?'<p class="s" style="padding:16px 0">Cerco altre edizioni...</p>':'')}
function trova(){ctl?.abort();const s=aq.trim();found=[];if(s.length<3){fst={};return pres()}
 ctl=new AbortController;const c=ctl;fst={on:true};pres();cerca(s,key,c.signal,(l,on,err)=>{if(c.signal.aborted)return;l.forEach(x=>x.id??=uid());found=l.slice(0,20);fst={on,err};pres()})}
const pres=()=>{const r=$('#res');if(r)r.innerHTML=res()};
let tt;
const lavora=async(x,f)=>{if(x)x.disabled=true;try{await f()}catch(z){toast(z.message||'Qualcosa non ha funzionato')}if(x)x.disabled=false};

let cur='';
function draw(top){const h=location.hash.slice(1)||'libreria',b=h.startsWith('libro-')&&get(h.slice(6)),n=b?'libro':V[h]&&h!=='libro'?h:'libreria';
 app.innerHTML=b?V.libro(b):V[n]();document.querySelectorAll('nav a').forEach(a=>a.getAttribute('href')==='#'+n?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(top||cur!==h)scrollTo(0,0);cur=h}
const done=(m,undo)=>{save();draw();if(m)toast(m,undo)};
function toast(m,undo,az){const t=$('#toast'),a=az||(undo?['Annulla',()=>{S=JSON.parse(undo);done()}]:null);t.innerHTML=`<span>${e(m)}</span>${a?`<button class="t">${a[0]}</button>`:''}`;t.hidden=false;clearTimeout(T);T=setTimeout(()=>t.hidden=true,az?7000:5000);if(a)t.querySelector('button').onclick=()=>{t.hidden=true;a[1]()}}
function open(t,html,fn,btn='Salva',extra=''){sheet.innerHTML=`<form id="sf"><h2 id="sheetT">${e(t)}</h2>${html}${btn||extra?`<div class="acts">${btn?`<button class="b">${btn}</button>`:''}${extra}</div>`:''}<button type="button" class="ic cls" data-act="close">${I(X,'Chiudi')}</button></form>`;onSave=fn;if(!sheet.open)sheet.showModal()}
const vote=v=>`<fieldset class="vote"><legend>Voto, se vuoi</legend>${[1,2,3,4,5].map(i=>`<label><input type="radio" name="v" value="${i}" ${v==i?'checked':''}><span>${i}</span></label>`).join('')}</fieldset>`;
const dates=(r,f)=>`<div class="${f?'two':''}"><label>Inizio<input id="fs" type="date" name="s" max="${today()}" value="${e(r.s)}"></label>${f?`<label>Fine<input id="ff" type="date" name="f" required max="${today()}" value="${e(r.f||today())}"></label>`:''}</div>`;
const isRead=b=>b.reads.some(x=>x.f);
const keep=()=>{pref('chiuso',shut?'1':'')};
const scarica=f=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)};
const csv=()=>{const c=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v=' '+v;return'"'+v.replace(/"/g,'""')+'"'},L=[['Titolo','Autore','Stato','Inizio','Fine','Voto','Da ricordare','Note e citazioni','Perché leggerlo','ISBN']];
 const st=k=>ST.find(o=>o[0]===k)[1];
 for(const b of S)(b.reads.length?b.reads:[{}]).forEach((x,i)=>L.push([b.t,b.a,x.f?'Letto':st(b.st),x.s,x.f,x.v||'',x.m,i?'':b.notes.map(n=>(n.k==='citazione'?'«'+n.x+'»':n.x)+(n.p?' (pagina '+n.p+')':'')).join('\n'),i?'':b.by,b.isbn]));
 return'\ufeff'+L.map(l=>l.map(c).join(';')).join('\r\n')};
const fineOk=f=>{if(!f.s||f.s<=f.f)return true;const i=$('#ff');i.setCustomValidity('La fine deve venire dopo l\'inizio');i.reportValidity();i.oninput=$('#fs').oninput=()=>i.setCustomValidity('');return false};
const A={
 cond(b){const ric=b.reads.find(x=>x.m)?.m;let f=null,n=0;
  const nome=(b.t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'libro').slice(0,60)+'.png';
  const fai=async()=>{const k=++n,btn=()=>$('#sf .b');f=null;btn().disabled=true;
   try{const c=await disegna(b,$('#ric')?.checked?ric:''),bl=await new Promise(z=>c.toBlob(z,'image/png'));if(k!==n||!$('#carta'))return;f=new File([bl],nome,{type:'image/png'});c.setAttribute('role','img');c.setAttribute('aria-label','Anteprima della cartolina');$('#carta').replaceChildren(c);btn().disabled=false}
   catch{if(k===n&&$('#carta'))$('#carta').innerHTML='<p class="s">Non riesco a creare l\'immagine.</p>'}};
  open('Condividi',`<div id="carta"><p class="s">Preparo l'immagine...</p></div>${ric?'<label class="sw2"><span>Includi il mio ricordo</span><input type="checkbox" role="switch" id="ric"></label>':''}`,()=>{if(!f)return false;
   if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).then(()=>sheet.close(),x=>{if(x.name!=='AbortError'){scarica(f);sheet.close()}});else{scarica(f);return}
   return false},'Condividi',pagina(b)?`<button type="button" class="t" data-act="link" data-id="${e(b.id)}">Manda il link</button>`:'');
  const q=$('#ric');if(q)q.onchange=fai;fai()},
 link(b){const url=pagina(b),ric=$('#ric')?.checked?b.reads.find(x=>x.m)?.m:'',text=`${b.t}${b.a?', '+b.a:''}${ric?'\n\n'+ric:''}`;
  if(matchMedia('(pointer:coarse)').matches&&navigator.share)return navigator.share({text,url}).then(()=>sheet.close(),()=>{});
  navigator.clipboard.writeText(text+'\n'+url).then(()=>{sheet.close();toast('Link copiato')},()=>{})},
 csv(){const f=new File([csv()],`libreria-${today()}.csv`,{type:'text/csv'});
  // Sul telefono apre il pannello di condivisione, sul computer scarica
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))return navigator.share({files:[f]}).catch(x=>{if(x.name!=='AbortError')scarica(f)});scarica(f)},
 noaq(){aq='';clearTimeout(tt);trova();const i=$('#aq');i.value='';$('#aqx').hidden=true;i.focus()},
 bon(){open('Collega GitHub',`<label>Repository privato<input id="gr" name="r" required placeholder="nome-utente/libreria-dati" autocapitalize="off" autocorrect="off" spellcheck="false" value="${e(D.stato().repo)}"></label><label>Chiave di accesso<input id="gt" name="k" type="password" required autocomplete="off"></label><p class="s" style="margin-top:10px">La chiave resta sul telefono e non finisce nel backup. Creala valida solo per questo repository, con permesso Contents in lettura e scrittura.</p><p class="err" id="ge" hidden></p>`,f=>{const b=$('#sf .b');b.disabled=true;b.textContent='Collego...';D.collega(f.r,f.k).then(()=>{cop=null;sheet.close();draw();if(!D.stato().conflitto&&!D.stato().errore)toast('Backup attivo')},x=>{const g=$('#ge');if(g){g.textContent=x.message;g.hidden=false;b.disabled=false;b.textContent='Collega'}else toast(x.message)});return false},'Collega')},
 boff(){open('Scollegare GitHub?',`<p style="margin-top:10px">La libreria resta sul telefono, ma non viene più salvata altrove. Le copie già fatte restano su GitHub.</p>`,()=>{D.scollega().then(()=>{cop=null;draw();toast('GitHub scollegato')})},'Scollega')},
 bnow(b,d,x){x.disabled=true;D.salva().then(()=>{const k=D.stato();draw();if(!k.conflitto)toast(k.errore||k.sospeso?'Backup non riuscito':'Tutto salvato')})},
 bcop(){cop=null;open('Ripristina una copia','<p class="s" style="margin-top:6px">Riporta la libreria a com\'era in un altro giorno.</p><div class="menu" id="cps"><p class="s">Cerco le copie...</p></div>',null,'');
  D.copie().then(l=>{cop=l;const c=$('#cps');if(c)c.innerHTML=l.map((x,i)=>`<button type="button" data-act="brest" data-i="${i}">${ft(x.t).replace(/^il /,'').replace(/^o/,'O')}</button>`).join('')||'<p class="s">Nessuna copia trovata.</p>'},x=>{const c=$('#cps');if(c)c.innerHTML=`<p class="err">${e(x.message)}.</p>`})},
 brep(){open('Repository GitHub',`<p class="s" style="margin-top:6px">${e(D.stato().repo)}</p><div class="menu"><button type="button" data-act="bon">Cambia repository o chiave</button><button type="button" class="del" data-act="boff">Scollega GitHub</button></div>`,null,'')},
 brest(b,d,x){lavora(x,async()=>{const c=cop[+d.i],l=await D.leggiCopia(c.ref);open('Ripristinare questa copia?',`<p style="margin-top:10px">La libreria torna com'era ${ft(c.t)}, con ${nl(l.length)}. Le modifiche fatte dopo vengono sostituite.</p>`,()=>{const u=JSON.stringify(S);S=l;done('Libreria ripristinata',u)},'Ripristina')})},
 bloro(b,d,x){lavora(x,async()=>{const l=await D.leggiCopia();await D.allinea();S=l;location.hash='libreria';done('Libreria ripristinata da GitHub')})},
 bmia(b,d,x){x.disabled=true;D.salva(true).then(()=>draw())},
 gkey(){open('Google Books',`<p class="s" style="margin-top:6px">${key?'Collegato. Per usare un\'altra chiave, incollala qui.':'Senza chiave cerchi solo su Open Library, che non ha le trame.'}</p><label>Chiave<input id="gk" name="k" type="password" required autocomplete="off"></label><p class="s" style="margin-top:10px">Resta su questo telefono.</p>`,f=>{key=f.k.trim();scrivi('google',key).then(()=>{draw();toast('Google Books collegato')})},'Salva',key?'<button type="button" class="t del" data-act="gdel">Rimuovi chiave</button>':'')},
 gdel(){key='';sheet.close();scrivi('google','').then(()=>{draw();toast('Chiave rimossa')})},
 again(){trova()},
 shut(){shut=true;keep();draw();toast('Lo ritrovi in libreria, tra i libri in lettura')},
 sr(){sr=true;ref();$('#q').focus()},nosr(){sr=false;q='';ref()},nofs(){fs='';ref()},
 opt(){const g=(n,t,l,v)=>`<fieldset class="vote" style="display:block"><legend>${t}</legend><div class="gr">${l.map(o=>`<label><input type="radio" name="${n}" value="${o[0]}" ${o[0]===v?'checked':''}><span>${o[1]}</span></label>`).join('')}</div></fieldset>`;
  open('Mostra i libri',g('vista','Vista',[['grid','Griglia'],['list','Lista']],view==='list'?'list':'grid')+g('fst','Stato',FL,fs),null,'')},
 more(){$('#pl').classList.remove('cl');document.querySelector('[data-act=more]').remove()},
 menu(b){const w=last(b),id=e(b.id),m=(a,t,x='')=>`<button type="button" data-act="${a}" data-id="${id}" ${x}>${t}</button>`;
  open(b.t,`<div class="menu">${b.st!=='reading'?m('start',b.st==='read'?'Rileggi':b.st==='left'?'Riprendi la lettura':'Inizia a leggere'):''}${w&&b.st!=='wish'?m(w.f?'fin':'date',w.f?'Modifica date e voto':'Modifica data di inizio',`data-r="${e(w.id)}"`):''}${b.st==='wish'?'':m('by',b.by?'Modifica perché l\'hai scelto':'Aggiungi perché l\'hai scelto')}${m('ed','Cambia edizione')}${isRead(b)?(b.st==='reading'?m('unre','Annulla la rilettura'):''):b.st==='reading'||b.st==='wish'?m('del','Elimina il libro'):''}</div>`,null,'')},
 close(){sheet.close()},back(){history.length>1?history.back():location.hash='libreria'},
 info(b,d){const x=found.find(x=>x.id===d.id),m=S.find(y=>chiave(y)===chiave(x));
  open(x.t,`<div class="inf">${cover(x)}<div><p class="it2" aria-hidden="true">${e(x.t)}</p><p class="s">${e(x.a)}</p></div></div><h3>Trama</h3><p class="${x.pl?'tr':'s'}">${x.pl?e(x.pl):key?'Per questo libro la trama non è disponibile.':'Per leggere le trame collega Google Books nelle impostazioni.'}</p><div class="ftr"><button type="button" class="b" data-act="addlib" data-id="${e(x.id)}">Aggiungi alla libreria</button>${segna(x,m)}</div>`,null,'')},
 wl(b,d){if(sheet.open)sheet.close();const x=found.find(x=>x.id===d.id),m=S.find(y=>chiave(y)===chiave(x)),u=JSON.stringify(S);
  if(m){if(m.st!=='wish')return;if(isRead(m))m.st='read';else S=S.filter(y=>y!==m);return done('Tolto dalla wishlist',u)}
  const n=nuovo(x);S.unshift(n);done();toast('Salvato in wishlist','',['Aggiungi nota',()=>A.by(get(n.id))])},
 addlib(b,d){const x=found.find(x=>x.id===d.id),t=S.find(y=>chiave(y)===chiave(x))||nuovo(x);
  open('Aggiungi alla libreria',`<p class="s" style="margin-top:4px">${e(t.t)}</p><div class="vote" role="group" aria-label="Stato"><label><input type="radio" name="k" value="reading" checked><span>In lettura</span></label><label><input type="radio" name="k" value="read"><span>Letto</span></label></div>
  <fieldset class="fz" data-k="reading"><label>Inizio<input id="fsr" type="date" name="s" required max="${today()}" value="${today()}"></label></fieldset>
  <fieldset class="fz" data-k="read" disabled hidden><label>Cosa vuoi ricordarti di questo libro?<textarea id="fm" name="m" placeholder="Anche solo una frase"></textarea></label>${dates({s:'',f:''},1)}${vote(0)}</fieldset>`,f=>{
   if(f.k==='read'&&!fineOk(f))return false;
   const u=JSON.stringify(S);if(!get(t.id))S.unshift(t);t.st=f.k;
   t.reads.unshift(f.k==='read'?R(f.s,f.f,+f.v||0,f.m.trim()):R(f.s,'',0,''));fs='';yr=(f.f||f.s).slice(0,4);if(f.k==='reading'){shut=false;keep()}
   done('Aggiunto alla libreria',u)},'Aggiungi')},
 start(b,d){sheet.close();const u=typeof d==='string'?d:JSON.stringify(S);shut=false;keep();yr='';fs='';b.st='reading';if(!b.reads[0]||b.reads[0].f)b.reads.unshift(R(today(),'',0,''));location.hash='libreria';done('Buona lettura',u)},
 note(b,d){const n=b.notes.find(x=>x.id===d.n);open(n?'Modifica nota':'Nuova nota',`<label>Testo<textarea id="nx" name="x" required>${e(n?.x)}</textarea></label><div class="two"><label>Tipo<select id="nk" name="k"><option value="nota">Nota mia</option><option value="citazione" ${n?.k==='citazione'?'selected':''}>Citazione</option></select></label><label>Pagina<input id="np" name="p" inputmode="numeric" value="${e(n?.p)}"></label></div>`,f=>{const u=JSON.stringify(S);if(n)Object.assign(n,{x:f.x.trim(),p:f.p.trim(),k:f.k});else b.notes.unshift(N(f.x.trim(),f.p.trim(),today(),f.k));done('Nota salvata',u)},'Salva',n?`<button type="button" class="t" data-act="delnote" data-id="${e(b.id)}" data-n="${e(n.id)}">Elimina</button>`:'')},
 delnote(b,d){const u=JSON.stringify(S);b.notes=b.notes.filter(n=>n.id!==d.n);sheet.close();done('Nota eliminata',u)},
 fin(b,d,nuovo){let r=d.r?b.reads.find(x=>x.id===d.r):b.reads.find(x=>!x.f);const x=r||{s:'',f:'',v:0,m:''};
  open('Cosa vuoi ricordarti di questo libro?',`<p class="s" style="margin-top:6px">${e(b.t)}</p><label>Anche solo una frase<textarea id="fm" name="m">${e(x.m)}</textarea></label>${dates(x,1)}${vote(x.v)}`,f=>{if(!fineOk(f))return false;
  const u=JSON.stringify(S);if(nuovo)S.unshift(b);if(!r){r=R();b.reads.unshift(r)}Object.assign(r,{s:f.s,f:f.f,v:+f.v||0,m:f.m.trim()});if(!d.r)b.st='read';yr=f.f.slice(0,4);fs='';b.reads.sort((a,c)=>(c.f||'9').localeCompare(a.f||'9'));done('Lettura salvata',u)})},
 date(b,d){const r=b.reads.find(x=>x.id===d.r);open('Modifica lettura',dates(r),f=>{const u=JSON.stringify(S);r.s=f.s||r.s;done('Lettura salvata',u)})},
 by(b){open(b.st==='wish'?'Nota':'Perché l\'hai scelto',`<label>Chi te l'ha consigliato, o dove l'hai visto<textarea id="bx" name="by">${e(b.by)}</textarea></label>`,f=>{const u=JSON.stringify(S);b.by=f.by.trim();done('Salvato',u)})},
 ed(b){edl=[];open('Scegli l\'edizione','<div id="eds"><p class="s" style="margin-top:10px">Cerco le copertine...</p></div>',null,'');
  edizioni(b,key).then(l=>{edl=l;const x=$('#eds');if(x)x.innerHTML=(l.length?'':'<p class="s" style="margin-top:10px">Nessuna copertina trovata online.</p>')+`<div class="eds">${[...l.map((c,i)=>[c,i]),['',-1]].map(([c,i])=>`<button type="button" class="pick" data-act="setc" data-id="${e(b.id)}" data-i="${i}" aria-label="${i<0?'Senza copertina':'Edizione '+(i+1)}">${cover({t:b.t,a:b.a,c:c?[c]:[]})}</button>`).join('')}</div>`},()=>{const x=$('#eds');if(x)x.innerHTML='<p class="s" style="margin-top:10px">Ricerca non riuscita. Controlla la connessione e riprova.</p>'})},
 setc(b,d){const u=JSON.stringify(S);b.c=+d.i<0?[]:[edl[+d.i]];sheet.close();done('Copertina cambiata',u)},
 delw(b,d,x){const go=()=>{const u=JSON.stringify(S);if(isRead(b))b.st='read';else S=S.filter(y=>y!==b);done('Eliminato dalla wishlist',u)},s=x.closest('.sw');
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!s.animate)return go();x.disabled=true;s.animate([{height:s.offsetHeight+'px',opacity:1},{height:0,opacity:0}],{duration:200,easing:'ease-out',fill:'forwards'}).onfinish=go},
 unre(b){sheet.close();const u=JSON.stringify(S);b.reads=b.reads.filter(x=>x.f);b.st='read';done('Rilettura annullata',u)},
 del(b){sheet.close();if(isRead(b))return;const u=JSON.stringify(S);S=S.filter(x=>x!==b);location.hash='libreria';done('Libro eliminato',u)}};
// Swipe: una sola riga aperta alla volta, un tocco sulla riga aperta la richiude
const shutRows=k=>document.querySelectorAll('.sw').forEach(s=>{if(s!==k&&s.scrollLeft>4)s.scrollTo({left:0,behavior:'smooth'})});
document.addEventListener('pointerdown',ev=>shutRows(ev.target.closest('.sw')));
document.addEventListener('click',ev=>{const s=ev.target.closest('.sw');if(s&&s.scrollLeft>20&&!ev.target.closest('.rm')){ev.stopPropagation();s.scrollTo({left:0,behavior:'smooth'})}},true);
document.addEventListener('click',ev=>{const g=ev.target.closest('[data-go]'),a=ev.target.closest('[data-act]');
 if(a)A[a.dataset.act](get(a.dataset.id),a.dataset,a);else if(g)location.hash='libro-'+g.dataset.go;
 else if(ev.target===sheet&&![...sheet.querySelectorAll('textarea')].some(t=>t.value!==t.defaultValue))sheet.close()});
document.addEventListener('input',ev=>{if(ev.target.id==='q'){q=ev.target.value;$('#list').innerHTML=list()}if(ev.target.id==='aq'){aq=ev.target.value;$('#aqx').hidden=!aq;clearTimeout(tt);ctl?.abort();tt=setTimeout(trova,450)}});
document.addEventListener('change',ev=>{const x=ev.target;if(x.id==='yr'){yr=x.value;return ref()}if(x.name==='k'&&x.type==='radio'){document.querySelectorAll('.fz').forEach(z=>z.disabled=z.hidden=z.dataset.k!==x.value);return}if(x.name==='fst'){fs=x.value;return ref()}if(x.name==='vista'){view=x.value;pref('vista',view);return ref()}if(!ev.target.matches('[data-st]'))return;const b=get(ev.target.dataset.id),v=ev.target.value;if(v==='reading')return A.start(b);if(v==='read'){ev.target.value=b.st;return A.fin(b,{})}const u=JSON.stringify(S);b.st=v;done('Stato aggiornato',u)});
document.addEventListener('submit',ev=>{ev.preventDefault();if(onSave&&onSave(Object.fromEntries(new FormData(ev.target)))!==false)sheet.close()});
addEventListener('hashchange',()=>draw());
// Copertine: se un'immagine manca prova la successiva; quelle dei libri salvati restano disponibili offline
document.addEventListener('error',ev=>{const m=ev.target;if(m.tagName!=='IMG')return;const k=JSON.parse(m.dataset.alt||'[]'),c=k.shift();if(m.closest('.eds')){m.closest('button').remove();return}if(c){m.dataset.alt=JSON.stringify(k);m.src=c}else m.remove()},true);
document.addEventListener('load',ev=>{const m=ev.target;if(m.tagName!=='IMG'||!('keep' in m.dataset)||!self.caches)return;caches.open('copertine').then(async c=>{if(!await c.match(m.src))await c.put(m.src,await fetch(m.src,{mode:'no-cors',referrerPolicy:'no-referrer'}))}).catch(()=>{})},true);
const pulisci=async()=>{if(!self.caches)return;const c=await caches.open('copertine'),k=new Set(S.flatMap(b=>b.c||[]));for(const r of await c.keys())if(!k.has(r.url))c.delete(r)};
document.addEventListener('visibilitychange',async()=>{if(document.hidden)return D.salva();if(!sheet.open){const l=await leggi('libri').catch(()=>null);if(l&&JSON.stringify(l)!==JSON.stringify(S)){S=l;draw()}}D.salva()});
addEventListener('online',()=>D.salva());
try{
 S=await leggi('libri')||[];key=await leggi('google')||'';view=pref('vista')||'grid';shut=!!pref('chiuso');
 await D.avvia(()=>S,()=>{if(!sheet.open&&['','#libreria','#impostazioni'].includes(location.hash)&&!sr)draw()});
 draw();D.salva();pulisci().catch(()=>{});navigator.storage?.persist?.();
}catch(x){app.innerHTML='<div class="in pg"><h1>Non riesco ad aprire la libreria</h1><p class="s">I dati sul telefono non sono leggibili in questo momento. Chiudi e riapri l\'app. Se usi la navigazione privata, aprila in una finestra normale.</p></div>'}
// Aggiornamenti: appena arriva una versione nuova l'app si ricarica, o chiede se stai facendo qualcosa
if('serviceWorker' in navigator){
 const sw=navigator.serviceWorker,prima=!!sw.controller,nato=Date.now();let fatto=false;
 sw.addEventListener('controllerchange',()=>{if(!prima||fatto)return;fatto=true;
  if(Date.now()-nato<8000&&!sheet.open&&!aq&&!q)location.reload();else toast('Nuova versione pronta','',['Aggiorna',()=>location.reload()])});
 sw.register('sw.js',{updateViaCache:'none'}).then(g=>{g.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden)g.update().catch(()=>{})})}).catch(()=>{});
}
