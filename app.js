/* Schach-Coach – App-Logik */
{
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const pct=x=>Math.round(x*100)+' %';
const TCN={bullet:'Bullet',blitz:'Blitz',rapid:'Rapid',daily:'Täglich'};
const PHN={o:'Eröffnung',m:'Mittelspiel',e:'Endspiel'};
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const DAY=864e5,INT=[0,1,3,7,16,35];
const wp=cp=>50+50*(2/(1+Math.exp(-0.00368208*cp))-1);
const de=s=>String(s).replace(/[NBRQ]/g,c=>({N:'S',B:'L',R:'T',Q:'D'}[c]));
const docId=id=>String(id).replace(/[^A-Za-z0-9_-]/g,'_');
let G=[],user=LS.get('sc_user',''),tc='alle',per='all',busy=false,stop=false;
let SRS=LS.get('sc_srs',{});
(()=>{const old=LS.get('sc_solved',null);if(!old||!old.length)return;const t=Date.now();old.forEach(k=>{const i=k.lastIndexOf(':');const id='e_'+docId(k.slice(0,i))+'_'+k.slice(i+1);if(!SRS[id])SRS[id]={b:1,d:t+DAY,r:1,l:0,u:t}});LS.set('sc_srs',SRS);LS.set('sc_solved',[])})();
$('user').value=user;

/* ---------- Wiederholung (Spaced Repetition) ---------- */
function grade(id,ok){const c=Object.assign({b:0,r:0,l:0},SRS[id]);c.r++;if(ok){c.b=Math.min(5,c.b+1);c.d=Date.now()+INT[c.b]*DAY}else{c.b=0;c.l++;c.d=Date.now()+10*60e3}c.u=Date.now();SRS[id]=c;LS.set('sc_srs',SRS);saveMetaSoon()}
const isDue=id=>SRS[id]&&SRS[id].d<=Date.now();
const box=id=>SRS[id]?SRS[id].b:-1;

/* ---------- Speicher (IndexedDB) ---------- */
let dbp=null;
function idb(){if(dbp)return dbp;dbp=new Promise(res=>{try{const r=indexedDB.open('schachcoach',1);r.onupgradeneeded=()=>r.result.createObjectStore('games',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}});return dbp}
async function loadAll(){const d=await idb();if(!d)return[];return new Promise(res=>{try{const q=d.transaction('games').objectStore('games').getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])}catch(e){res([])}})}
async function saveMany(a){const d=await idb();if(!d||!a.length)return;await new Promise(res=>{try{const t=d.transaction('games','readwrite'),s=t.objectStore('games');a.forEach(g=>s.put(g));t.oncomplete=res;t.onerror=res;t.onabort=res}catch(e){res()}})}
async function clearAll(){const d=await idb();if(!d)return;await new Promise(res=>{try{const t=d.transaction('games','readwrite');t.objectStore('games').clear();t.oncomplete=res;t.onerror=res}catch(e){res()}})}

/* ---------- PGN einlesen ---------- */
function tcInfo(s){if(!s||s==='-'||s.includes('/'))return{cls:'daily',base:0,inc:0};const[b,i]=s.split('+').map(Number);const base=b||0,inc=i||0,est=base+40*inc;return{cls:est<180?'bullet':est<600?'blitz':'rapid',base,inc}}
function opening(h){let n='';if(h.ECOUrl){let p=h.ECOUrl.split('/').pop();try{p=decodeURIComponent(p)}catch(e){}n=p.replace(/-\d.*$/,'').replace(/-/g,' ').trim()}if(!n)n=h.Opening||h.ECO||'Unbekannt';const w=n.split(' ');const k=w.findIndex(x=>/^(Defense|Defence|Opening|Game|Gambit|Attack|System|Countergambit)$/.test(x));return{op:n,fam:k>=0?w.slice(0,k+1).join(' '):w.slice(0,2).join(' ')}}
function splitPgn(t){return t.replace(/\r/g,'').replace(/^\uFEFF/,'').split(/\n\s*\n(?=\s*\[)/).map(s=>s.trim()).filter(s=>s.startsWith('['))}
function parseGame(s){
  const h={};s.replace(/^\[(\w+)\s+"(.*)"\]\s*$/gm,(_,k,v)=>{h[k]=v;return''});
  if(!h.White||!h.Black)return null;
  const mt=s.replace(/^\[.*\]\s*$/gm,' '),san=[],clk=[];
  const re=/\{([^}]*)\}|\$\d+|\d+\.(?:\.\.)?|1-0|0-1|1\/2-1\/2|\*|([^\s{}()]+)/g;let m;
  while((m=re.exec(mt))){if(m[1]!==undefined){const c=m[1].match(/%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)/);if(c&&san.length)clk[san.length-1]=+c[1]*3600+ +c[2]*60+ +c[3]}else if(m[2])san.push(m[2].replace(/[?!]+$/,''))}
  const d=(h.UTCDate||h.Date||'').replace(/\./g,'-'),tm=h.UTCTime||h.StartTime||'00:00:00';
  let t=Date.parse(d+'T'+tm+'Z');if(isNaN(t))t=0;
  const ti=tcInfo(h.TimeControl),o=opening(h),link=/^https:\/\/(www\.)?chess\.com\//.test(h.Link||'')?h.Link:'';
  const id=link?link.split('/').filter(Boolean).slice(-2).join('/'):[t,h.White,h.Black,san.length].join('|');
  return{id,t,cls:ti.cls,base:ti.base,inc:ti.inc,w:h.White,b:h.Black,we:+h.WhiteElo||0,be:+h.BlackElo||0,res:h.Result||'*',term:h.Termination||'',op:o.op,fam:o.fam,link,san:san.join(' '),clk:Array.from(clk,x=>x??null),std:!h.FEN&&(!h.Variant||h.Variant==='Standard')};
}
async function importText(txt){
  const have=new Set(G.map(g=>g.id)),add=[];let tot=0;
  for(const s of splitPgn(txt)){const g=parseGame(s);if(!g)continue;tot++;if(!have.has(g.id)){have.add(g.id);add.push(g)}}
  if(add.length){G=G.concat(add).sort((a,b)=>a.t-b.t);await persist(add)}
  return{add:add.length,tot};
}
function guessUser(){const c={};G.forEach(g=>{c[g.w]=(c[g.w]||0)+1;c[g.b]=(c[g.b]||0)+1});let best='',n=0;for(const k in c)if(c[k]>n){n=c[k];best=k}return n>=2||G.length===1?best:''}
function setUser(u,fromCloud){user=u;LS.set('sc_user',u);$('user').value=u;renderLinks();if(!fromCloud)saveMetaSoon()}
function afterImport(r){
  if(!user&&G.length){const g=guessUser();if(g)setUser(g)}
  const mine=G.filter(g=>col(g)).length;
  let m=r.tot?`${r.add} neue Partien importiert, ${r.tot-r.add} waren schon da.`:'In diesem Text wurde keine Partie gefunden.';
  if(r.tot&&user&&!mine)m+=` Keine Partie von «${user}» gefunden. Stimmt der Name oben?`;
  msg(m);renderAll();
}
function msg(t){$('msg').textContent=t}

/* ---------- Abruf von Chess.com ---------- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getText(url){for(let k=0;k<2;k++){try{const r=await fetch(url);if(r.ok)return await r.text();if(r.status===404)return'';throw new Error('http '+r.status)}catch(e){if(k)throw e;await sleep(3000)}}}
async function syncDirect(u){
  const base='https://api.chess.com/pub/player/'+encodeURIComponent(u.toLowerCase())+'/games/';
  const mine=G.filter(g=>col(g));let months=[];
  if(mine.length){
    const a=new Date(mine[mine.length-1].t),n=new Date();
    for(let y=a.getUTCFullYear(),m=a.getUTCMonth();y*12+m<=n.getUTCFullYear()*12+n.getUTCMonth();m++){if(m>11){m=0;y++}months.push(base+y+'/'+String(m+1).padStart(2,'0'))}
  }else{
    const t=await getText(base+'archives');let j={};try{j=JSON.parse(t||'{}')}catch(e){}
    months=(j.archives||[]).filter(x=>typeof x==='string'&&x.startsWith('https://api.chess.com/'));
  }
  let add=0,tot=0;
  for(let i=0;i<months.length;i++){const p=months[i].split('/');
    if(months.length>2)msg(`Lade Monat ${i+1} von ${months.length} (${p[p.length-1]}/${p[p.length-2]}) …`);
    const q=await importText(await getText(months[i]+'/pgn'));add+=q.add;tot+=q.tot;
    if(months.length>2&&i<months.length-1)await sleep(1200)}
  LS.set('sc_lastsync',Date.now());
  return{add,tot};
}
let syncing=false;
const inClaude=/claude/i.test(location.hostname);
async function autoSync(manual){
  if(syncing)return;if(!user){if(manual)msg('Bitte zuerst deinen Chess.com-Namen eingeben.');return}
  if(!manual&&Date.now()-LS.get('sc_lastsync',0)<10*60e3)return;
  syncing=true;if(manual)msg('Suche neue Partien …');let r=null,err=null;
  try{r=await syncDirect(user)}catch(e){err=e}finally{syncing=false}
  if(r){msg(r.add?`${r.add} neue Partien geladen.`:'Alles aktuell, keine neuen Partien.');if(r.add)renderAll(true);return}
  if(!manual)return;
  if(inClaude){go('partien');$('impd').open=true;msg('Innerhalb von Claude darf die Seite Chess.com nicht direkt abrufen. Hol die Datei in Schritt 1 und lade sie in Schritt 2.')}
  else msg('Chess.com lässt gerade keine Abrufe zu. Das passiert nach vielen Anfragen kurz hintereinander. Deine Partien sind gespeichert, versuch es in 10 bis 15 Minuten nochmals.');
}
function apiLink(y,m){return`https://api.chess.com/pub/player/${encodeURIComponent((user||'').toLowerCase())}/games/${y}/${String(m).padStart(2,'0')}/pgn`}
function renderLinks(){
  if(!user){$('links').innerHTML='<p class="sm mut">Zuerst oben deinen Namen eingeben.</p>';$('monl').removeAttribute('href');return}
  const n=new Date(),p=new Date(n.getFullYear(),n.getMonth()-1,1),f=d=>d.toLocaleDateString('de-CH',{month:'long',year:'numeric'});
  $('links').innerHTML=`<a href="${esc(apiLink(n.getFullYear(),n.getMonth()+1))}">${esc(f(n))}</a><a href="${esc(apiLink(p.getFullYear(),p.getMonth()+1))}">${esc(f(p))}</a>`;
  const v=$('mon').value||`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}`;const[y,m]=v.split('-');$('monl').href=apiLink(y,+m);
}

/* ---------- Speichern lokal + Cloud ---------- */
async function persist(a){const t=Date.now();a.forEach(g=>{g.up=t;g.dirty=1});await saveMany(a);if(UID)await pushList(a)}
async function pushList(a){try{await cloudPush(a);a.forEach(g=>g.dirty=0);await saveMany(a);setCloud()}catch(e){setCloud('Speichern in der Cloud fehlgeschlagen ('+(e.code||e.message)+')')}}
const CFG=window.FIREBASE_CONFIG,HAS_CLOUD=!!(CFG&&CFG.apiKey&&!/^DEIN/.test(CFG.apiKey));
let FB=null,UID=null,pulling=false,metaT=0;
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
async function cloudInit(){
  if(!HAS_CLOUD)return;setCloud();
  try{if(!window.firebase){const b='https://www.gstatic.com/firebasejs/10.12.2/';await loadScript(b+'firebase-app-compat.js');await loadScript(b+'firebase-auth-compat.js');await loadScript(b+'firebase-firestore-compat.js')}
    firebase.initializeApp(CFG);FB={auth:firebase.auth(),db:firebase.firestore()};
    $('where').textContent='Deine Daten liegen auf diesem Gerät und, wenn du angemeldet bist, in deiner Firebase-Datenbank. So siehst du auf Handy und PC dasselbe.';
    FB.auth.onAuthStateChanged(u=>{UID=u?u.uid:null;setCloud();if(u)cloudPull(true)});
  }catch(e){FB=null;setCloud('Firebase konnte nicht geladen werden. Die App läuft trotzdem lokal.')}
}
const gcol=()=>FB.db.collection('schach').doc(UID).collection('games');
const metaRef=()=>FB.db.collection('schach').doc(UID);
async function cloudPush(a){
  if(!FB||!UID||!a.length)return;const ts=firebase.firestore.FieldValue.serverTimestamp();
  for(let i=0;i<a.length;i+=400){const b=FB.db.batch();a.slice(i,i+400).forEach(g=>{const o=JSON.parse(JSON.stringify(g));delete o.dirty;o.su=ts;b.set(gcol().doc(docId(g.id)),o)});await b.commit()}
}
async function saveMeta(){if(!FB||!UID)return;try{await metaRef().set({name:user||'',srs:SRS},{merge:true})}catch(e){}}
function saveMetaSoon(){clearTimeout(metaT);metaT=setTimeout(saveMeta,1500)}
function mergeSrs(r){if(!r)return;for(const k in r){const a=SRS[k],b=r[k];if(b&&(!a||(b.u||0)>(a.u||0)))SRS[k]=b}LS.set('sc_srs',SRS)}
async function cloudPull(first){
  if(!FB||!UID||pulling)return;pulling=true;setCloud('Synchronisiere …');
  try{
    const m=await metaRef().get();
    if(m.exists){const d=m.data()||{};if(d.name&&!user)setUser(d.name,true);mergeSrs(d.srs)}
    const key='sc_sync_'+UID,since=LS.get(key,0);
    const snap=await gcol().where('su','>',firebase.firestore.Timestamp.fromMillis(since)).get();
    let mx=since;const rem=[];
    snap.forEach(d=>{const r=d.data();const su=r.su&&r.su.toMillis?r.su.toMillis():0;mx=Math.max(mx,su);r.su=su;r.dirty=0;rem.push(r)});
    const by=new Map(G.map(g=>[g.id,g])),ch=[];
    rem.forEach(r=>{const l=by.get(r.id);if(!l||!(l.dirty===1&&(l.up||0)>=(r.up||0))){by.set(r.id,r);ch.push(r)}});
    if(ch.length)G=[...by.values()].sort((a,b)=>a.t-b.t);
    if(ch.length)await saveMany(ch);
    LS.set(key,mx);
    const dirty=G.filter(g=>g.dirty!==0);
    if(dirty.length){dirty.forEach(g=>{if(!g.up)g.up=Date.now()});await cloudPush(dirty);dirty.forEach(g=>g.dirty=0);await saveMany(dirty)}
    await saveMeta();setCloud();
    if(ch.length||first){if(G.length)$('impd').open=false;msg(`${G.filter(g=>col(g)).length} Partien gespeichert${ch.length?`, ${ch.length} aus der Cloud übernommen`:''}.`);renderAll(true)}
  }catch(e){setCloud('Synchronisieren fehlgeschlagen ('+(e.code||e.message)+')')}
  finally{pulling=false}
}
async function cloudWipe(){
  if(!FB||!UID)return;try{const s=await gcol().get(),d=s.docs;for(let i=0;i<d.length;i+=400){const b=FB.db.batch();d.slice(i,i+400).forEach(x=>b.delete(x.ref));await b.commit()}await metaRef().delete();LS.set('sc_sync_'+UID,0)}catch(e){setCloud('Löschen in der Cloud fehlgeschlagen ('+(e.code||e.message)+')')}
}
function setCloud(info){
  const c=$('cloud');if(!HAS_CLOUD){c.innerHTML='';return}
  if(!FB){c.innerHTML=`<span class="mut">${esc(info||'Cloud wird geladen …')}</span>`;return}
  if(!UID){c.innerHTML=`<button class="p" data-a="in">Mit Google anmelden</button><span class="mut">damit Handy und PC dieselben Partien, Analysen und Trainingsstände haben</span>${info?`<span class="mut">${esc(info)}</span>`:''}`;return}
  const u=FB.auth.currentUser||{};c.innerHTML=`<span>☁︎ ${esc(info||'Synchronisiert')} · ${esc(u.email||u.displayName||'')}</span><button data-a="out">Abmelden</button>`;
}
$('cloud').addEventListener('click',async e=>{
  const a=e.target.closest('[data-a]');if(!a||!FB)return;
  if(a.dataset.a==='out'){await FB.auth.signOut();return}
  const p=new firebase.auth.GoogleAuthProvider();
  try{await FB.auth.signInWithPopup(p)}catch(x){const c=x.code||'';
    if(c==='auth/popup-blocked'||c==='auth/operation-not-supported-in-this-environment'){try{await FB.auth.signInWithRedirect(p)}catch(y){setCloud('Anmeldung fehlgeschlagen ('+(y.code||y.message)+')')}}
    else if(c==='auth/unauthorized-domain')setCloud('Diese Adresse ist in Firebase noch nicht freigegeben (Authentication → Einstellungen → Autorisierte Domains).');
    else if(c!=='auth/popup-closed-by-user'&&c!=='auth/cancelled-popup-request')setCloud('Anmeldung fehlgeschlagen ('+(c||x.message)+')')}
});

/* ---------- Auswertung ---------- */
const col=g=>{const u=(user||'').toLowerCase();return g.w.toLowerCase()===u?'w':g.b.toLowerCase()===u?'b':null};
const sc=g=>{const c=col(g);if(g.res==='1-0')return c==='w'?1:0;if(g.res==='0-1')return c==='b'?1:0;if(g.res==='1/2-1/2')return .5;return null};
const myElo=g=>col(g)==='w'?g.we:g.be,opp=g=>col(g)==='w'?g.b:g.w,oppElo=g=>col(g)==='w'?g.be:g.we;
const avgS=a=>a.length?a.reduce((s,g)=>s+sc(g),0)/a.length:0;
function lossCat(t){t=t.toLowerCase();return t.includes('checkmate')?'Schachmatt':t.includes('resign')?'Aufgegeben':t.includes('time')?'Zeit abgelaufen':t.includes('abandon')?'Partie verlassen':'Andere'}
function filtered(){const lim={all:0,365:365,90:90,30:30}[per]||0,now=Date.now();return G.filter(g=>col(g)&&sc(g)!==null&&(tc==='alle'||g.cls===tc)&&(!lim||g.t>=now-lim*864e5))}
function mainCls(F){if(tc!=='alle')return tc;const c={};F.forEach(g=>c[g.cls]=(c[g.cls]||0)+1);return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]}
function bars(rows){return rows.map(r=>`<div class="br"><div class="bl"><span>${esc(r.l)}</span><b>${esc(r.t)}</b></div><div class="bt"><i style="width:${Math.max(1.5,Math.min(100,r.v*100)).toFixed(1)}%;background:${r.c||'var(--co)'}"></i></div></div>`).join('')}
const sCol=s=>s<.45?'var(--bad)':s>.55?'var(--good)':'var(--co)';
const none=t=>`<p class="mut">${esc(t)}</p>`;
function phaseStats(A){const p={o:[0,0],m:[0,0],e:[0,0]},z=[0,0];let n=0,e=0,bl=0;A.forEach(g=>{for(const k in p){p[k][0]+=g.an.ph[k][0];p[k][1]+=g.an.ph[k][1]}z[0]+=g.an.zn[0];z[1]+=g.an.zn[1];n+=g.an.n;e+=g.an.mis+g.an.bl;bl+=g.an.bl});return{p,z,n,e,bl}}
function tilt(F){const a=[...F].sort((x,y)=>x.t-y.t),L=[],W=[];for(let i=1;i<a.length;i++){if(a[i].t-a[i-1].t>3600e3)continue;const s=sc(a[i-1]);if(s===0)L.push(a[i]);else if(s===1)W.push(a[i])}return{L,W}}
const TOD=[['Morgen (6–12 Uhr)',h=>h>=6&&h<12],['Nachmittag (12–18 Uhr)',h=>h>=12&&h<18],['Abend (18–23 Uhr)',h=>h>=18&&h<23],['Nacht (23–6 Uhr)',h=>h>=23||h<6]];

function renderPills(){
  const all=G.filter(g=>col(g)),c={};all.forEach(g=>c[g.cls]=(c[g.cls]||0)+1);
  if(tc!=='alle'&&!c[tc])tc='alle';
  const o=[['alle','Alle',all.length],...['bullet','blitz','rapid','daily'].filter(k=>c[k]).map(k=>[k,TCN[k],c[k]])];
  $('tcs').innerHTML=o.map(([k,l,n])=>`<button role="tab" aria-selected="${k===tc}" data-tc="${k}">${l} <span>${n}</span></button>`).join('');
}
function renderKpi(F){
  const n=F.length,w=F.filter(g=>sc(g)===1).length,d=F.filter(g=>sc(g)===.5).length,l=n-w-d;
  const mc=mainCls(F),E=F.filter(g=>g.cls===mc),cur=E.length?myElo(E[E.length-1]):0,ref=E.find(g=>g.t>=Date.now()-30*864e5),dl=ref&&cur?cur-myElo(ref):null;
  const A=F.filter(g=>g.an&&g.an.n),acc=A.length?A.reduce((s,g)=>s+g.an.acc,0)/A.length:null;
  const k=[['Partien',n||'–',n?'in dieser Auswahl':'noch keine importiert'],['Bilanz',n?pct((w+d/2)/n):'–',`${w} ${w===1?'Sieg':'Siege'} · ${d} Remis · ${l} ${l===1?'Niederlage':'Niederlagen'}`],['Elo '+(TCN[mc]||''),cur||'–',dl==null?'':(dl>=0?'+':'')+dl+' in 30 Tagen'],['Genauigkeit',acc==null?'–':Math.round(acc)+' %',A.length?`Schnitt aus ${A.length} analysierten Partien`:'noch nichts analysiert']];
  $('kpi').innerHTML=k.map(([a,b,c])=>`<div><div class="sm mut">${esc(a)}</div><b>${esc(b)}</b><div class="sm mut">${esc(c)}</div></div>`).join('');
}
function insights(F){
  const out=[],avg=avgS(F);if(F.length<5)return out;
  const L=F.filter(g=>sc(g)===0),tl=L.filter(g=>lossCat(g.term)==='Zeit abgelaufen').length;
  if(L.length>=5&&tl/L.length>=.2)out.push({s:tl/L.length*100,k:pct(tl/L.length),h:'deiner Niederlagen gehen auf Zeit',t:`${tl} von ${L.length} Niederlagen verlierst du, weil die Uhr abläuft. Spiel die Eröffnung zügiger und rechne nicht jede ruhige Stellung durch.`});
  const gr={};F.forEach(g=>{const k=col(g)+'|'+g.fam;(gr[k]=gr[k]||[]).push(g)});
  let worst=null;for(const k in gr){const a=gr[k];if(a.length<5)continue;const s=avgS(a);if(s<=avg-.1&&(!worst||s<worst.s))worst={k,s,n:a.length}}
  if(worst){const[c,f]=worst.k.split('|');out.push({s:(avg-worst.s)*220,k:pct(worst.s),h:`${f} mit ${c==='w'?'Weiss':'Schwarz'}`,t:`Nur ${pct(worst.s)} aus ${worst.n} Partien, sonst holst du ${pct(avg)}. Schau dir im Reiter Eröffnungen an, wo du abweichst, oder lern eine Linie aus der Bibliothek.`})}
  const T=tilt(F);if(T.L.length>=8&&T.W.length>=8){const a=avgS(T.L),b=avgS(T.W);if(b-a>=.08)out.push({s:(b-a)*220,k:pct(a),h:'direkt nach einer Niederlage',t:`Nach einem Sieg holst du ${pct(b)}. Nach einer Niederlage lieber kurz Pause machen statt sofort die Revanche zu spielen.`})}
  let wt=null;TOD.forEach(([l,f])=>{const a=F.filter(g=>f(new Date(g.t).getHours()));if(a.length>=10){const s=avgS(a);if(s<=avg-.08&&(!wt||s<wt.s))wt={l,s,n:a.length}}});
  if(wt)out.push({s:(avg-wt.s)*200,k:pct(wt.s),h:wt.l,t:`${wt.n} Partien zu dieser Tageszeit, insgesamt holst du ${pct(avg)}. Zu dieser Zeit spielst du schlechter.`});
  const A=F.filter(g=>g.an);if(A.length>=3){const P=phaseStats(A);const r=k=>P.p[k][0]>=15?P.p[k][1]/P.p[k][0]*100:null;
    const rs=['o','m','e'].map(k=>[k,r(k)]).filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]);
    if(rs.length>=2&&rs[0][1]>=rs[rs.length-1][1]*1.3)out.push({s:40+rs[0][1]*3,k:rs[0][1].toFixed(1),h:`Fehler pro 100 Züge im ${PHN[rs[0][0]]}`,t:rs.map(([k,v])=>`${PHN[k]} ${v.toFixed(1)}`).join(' · ')+'. Übe genau diese Phase im Training mit dem Filter «Nur '+PHN[rs[0][0]]+'».'});
    const zr=P.z[0]>=20?P.z[1]/P.z[0]:null,nr=(P.n-P.z[0])>=20?(P.e-P.z[1])/(P.n-P.z[0]):null;
    if(zr!=null&&nr&&zr>=nr*1.5)out.push({s:30+zr/nr*10,k:(zr/nr).toFixed(1)+'×',h:'mehr Fehler in Zeitnot',t:`Mit wenig Zeit auf der Uhr machst du ${(zr*100).toFixed(1)} Fehler pro 100 Züge, sonst ${(nr*100).toFixed(1)}. Teil deine Bedenkzeit besser ein.`});
    const bpg=P.bl/A.length;if(bpg>=.8)out.push({s:25+bpg*15,k:bpg.toFixed(1),h:'Patzer pro Partie',t:'Bevor du ziehst, kurz prüfen: Was greift der Gegner an, und welche Figur steht ungedeckt?'})}
  return out.sort((a,b)=>b.s-a.s).slice(0,4);
}
function renderIns(F){const I=insights(F);$('ins').innerHTML=I.length?I.map(x=>`<div class="ic"><b>${esc(x.k)}</b><div><h3>${esc(x.h)}</h3><p>${esc(x.t)}</p></div></div>`).join(''):none(F.length<5?'Ab fünf Partien zeigt dir der Coach hier deine Schwachstellen.':'Bisher keine klaren Schwachstellen. Analysiere im Reiter Training mehr Partien mit Stockfish, dann wird es genauer.')}
function renderPhase(F){
  const A=F.filter(g=>g.an);if(!A.length){$('phase').innerHTML=none('Noch keine Partie analysiert. Starte im Reiter Training die Stockfish-Analyse.');return}
  const P=phaseStats(A),rows=['o','m','e'].map(k=>{const r=P.p[k][0]?P.p[k][1]/P.p[k][0]*100:0;return{l:PHN[k],t:P.p[k][0]?`${r.toFixed(1)} pro 100 Züge`:'–',v:r/12,c:r>=6?'var(--bad)':'var(--co)'}});
  const zr=P.z[0]?P.z[1]/P.z[0]*100:0,nr=P.n-P.z[0]?(P.e-P.z[1])/(P.n-P.z[0])*100:0;
  rows.push({l:'In Zeitnot',t:P.z[0]?`${zr.toFixed(1)} pro 100 Züge`:'–',v:zr/12,c:'var(--bad)'},{l:'Mit genug Zeit',t:`${nr.toFixed(1)} pro 100 Züge`,v:nr/12});
  $('phase').innerHTML=bars(rows)+`<p class="note">Fehler und Patzer aus ${A.length} analysierten Partien (${P.n} eigene Züge). Zeitnot heisst: weniger als 10 % der Bedenkzeit oder unter 15 Sekunden.</p>`;
}
function renderLoss(F){
  const L=F.filter(g=>sc(g)===0);if(!L.length){$('loss').innerHTML=none('Keine Niederlagen in dieser Auswahl.');return}
  const c={};L.forEach(g=>{const k=lossCat(g.term);c[k]=(c[k]||0)+1});
  $('loss').innerHTML=bars(Object.keys(c).sort((a,b)=>c[b]-c[a]).map(k=>({l:k,t:`${c[k]} · ${pct(c[k]/L.length)}`,v:c[k]/L.length,c:'var(--bad)'})))+`<p class="note">${L.length} ${L.length===1?'Niederlage':'Niederlagen'} insgesamt.</p>`;
}
function renderOpen(F){
  for(const c of['w','b']){const gr={};F.filter(g=>col(g)===c).forEach(g=>(gr[g.fam]=gr[g.fam]||[]).push(g));
    const rows=Object.keys(gr).filter(k=>gr[k].length>=2).sort((a,b)=>gr[b].length-gr[a].length).slice(0,7).map(k=>{const s=avgS(gr[k]);return{l:k,t:`${pct(s)} · ${gr[k].length} Partien`,v:s,c:sCol(s)}});
    $(c==='w'?'opw':'opb').innerHTML=rows.length?bars(rows)+'<p class="note">Balken = Punkteausbeute. Rot unter 45 %, grün über 55 %.</p>':none('Noch zu wenige Partien.')}
}
let eloPts=[];
function renderElo(F){const mc=mainCls(F);$('eloh').textContent='Elo-Verlauf'+(mc?' · '+TCN[mc]:'');eloPts=F.filter(g=>g.cls===mc&&myElo(g)).map(g=>[g.t,myElo(g)]);drawElo()}
function drawElo(){
  const s=$('elo'),W=s.clientWidth||600,H=240;s.setAttribute('viewBox',`0 0 ${W} ${H}`);
  if(eloPts.length<2){s.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle">Zu wenige Partien für einen Verlauf</text>`;return}
  const xs=eloPts.map(p=>p[0]),ys=eloPts.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs);let lo=Math.min(...ys),hi=Math.max(...ys);const pd=Math.max(10,(hi-lo)*.12);
  const L=44,R=14,T=14,B=26,X=t=>L+(t-x0)/((x1-x0)||1)*(W-L-R),Y=v=>T+(1-(v-lo+pd)/((hi-lo+2*pd)||1))*(H-T-B);
  const d=eloPts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(''),lp=eloPts[eloPts.length-1],f=t=>new Date(t).toLocaleDateString('de-CH',{month:'short',year:'2-digit'});
  s.innerHTML=`<line class="gl" x1="${L}" x2="${W-R}" y1="${Y(hi)}" y2="${Y(hi)}"/><line class="gl" x1="${L}" x2="${W-R}" y1="${Y(lo)}" y2="${Y(lo)}"/><text x="${L-6}" y="${Y(hi)+4}" text-anchor="end">${hi}</text><text x="${L-6}" y="${Y(lo)+4}" text-anchor="end">${lo}</text><text x="${L}" y="${H-6}">${esc(f(x0))}</text><text x="${W-R}" y="${H-6}" text-anchor="end">${esc(f(x1))}</text><path class="ln" d="${d}"/><circle class="dot" r="4.5" cx="${X(lp[0])}" cy="${Y(lp[1])}"/><text class="lv" x="${X(lp[0])-8}" y="${Y(lp[1])-9}" text-anchor="end">${lp[1]}</text>`;
}
function renderTod(F){
  if(F.length<5){$('tod').innerHTML=none('Noch zu wenige Partien.');return}
  const rows=TOD.map(([l,f])=>{const a=F.filter(g=>f(new Date(g.t).getHours()));const s=avgS(a);return{l,t:a.length?`${pct(s)} · ${a.length} Partien`:'–',v:a.length?s:0,c:sCol(s)}});
  const T=tilt(F);if(T.W.length)rows.push({l:'Direkt nach einem Sieg',t:`${pct(avgS(T.W))} · ${T.W.length} Partien`,v:avgS(T.W),c:sCol(avgS(T.W))});
  if(T.L.length)rows.push({l:'Direkt nach einer Niederlage',t:`${pct(avgS(T.L))} · ${T.L.length} Partien`,v:avgS(T.L),c:sCol(avgS(T.L))});
  $('tod').innerHTML=bars(rows)+'<p class="note">Punkteausbeute nach Uhrzeit (deine Ortszeit). «Direkt danach» heisst: die nächste Partie innerhalb einer Stunde.</p>';
}
function renderList(F){
  const a=[...F].reverse().slice(0,40);
  $('lb').innerHTML=a.length?a.map(g=>{const s=sc(g),r=s===1?'<span class="S">Sieg</span>':s===0?'<span class="N">Niederlage</span>':'Remis';
    return`<tr><td>${esc(new Date(g.t).toLocaleDateString('de-CH'))} <span class="mut sm">${esc(TCN[g.cls])}</span></td><td>${col(g)==='w'?'⚪':'⚫'} ${esc(opp(g))} <span class="mut sm">${esc(oppElo(g)||'')}</span></td><td>${r}</td><td>${esc(g.op)}</td><td>${g.an?Math.round(g.an.acc)+' % · '+g.an.bl+' Patzer':'–'}</td><td>${g.link?`<a href="${esc(g.link)}">Auf Chess.com</a>`:''}</td></tr>`}).join(''):`<tr><td colspan="6" class="mut">Noch keine Partien.</td></tr>`;
}
function renderAStat(F){const s=F.filter(g=>g.std&&g.san),a=s.filter(g=>g.an).length;if(!busy)$('ast').textContent=s.length?`${a} von ${s.length} Partien dieser Auswahl sind analysiert. Stockfish läuft direkt auf deinem Gerät, eine Partie dauert etwa 5 bis 30 Sekunden.`:'Sobald Partien importiert sind, kann Stockfish sie hier analysieren.'}

/* ---------- Brett ---------- */
const cgCol=c=>c==='w'?'white':'black';
function dests(ch){const m=new Map();ch.moves({verbose:true}).forEach(x=>{if(!m.has(x.from))m.set(x.from,[]);m.get(x.from).push(x.to)});return m}
function mkBoard(el,onMove){return CG.Chessground(el,{coordinates:true,animation:{enabled:true,duration:180},highlight:{lastMove:true,check:true},movable:{free:false,showDests:true,events:{after:onMove}},premovable:{enabled:false},draggable:{enabled:true,showGhost:true},drawable:{enabled:true,visible:true},fen:START})}
function setPos(cg,fen,o){const ch=new Chess(fen),t=cgCol(ch.turn());cg.set({fen,orientation:o.orient||'white',turnColor:t,check:ch.in_check(),lastMove:o.last,movable:{color:o.movable?t:undefined,dests:o.movable?dests(ch):new Map()}});cg.setAutoShapes(o.shapes||[])}
const uciMove=(fen,u)=>{try{return new Chess(fen).move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})}catch(e){return null}};
function pvSan(fen,pv,max){const ch=new Chess(fen);const out=[];let n=+fen.split(' ')[5],w=ch.turn()==='w';for(const u of(pv||[]).slice(0,max||6)){const m=ch.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});if(!m)break;out.push((w?n+'. ':out.length?'':n+'... ')+de(m.san));if(!w)n++;w=!w}return out.join(' ')}
addEventListener('resize',()=>{TB&&TB.redrawAll();OB&&OB.redrawAll();drawElo()});

/* ---------- Stockfish ---------- */
let SF=null,cur=null,chain=Promise.resolve();
let useW=(()=>{try{return typeof WebAssembly==='object'&&WebAssembly.validate(Uint8Array.of(0,97,115,109,1,0,0,0))}catch(e){return false}})();
function eng(){if(SF)return SF;
  if(useW){try{SF=new Worker('stockfish.wasm.js')}catch(e){useW=false}}
  if(!SF)SF=new Worker('stockfish.js');
  SF.onerror=()=>{if(!useW)return;useW=false;try{SF.terminate()}catch(e){}SF=null;const w=eng();if(cur)cur.cmd.forEach(c=>w.postMessage(c))};
  SF.onmessage=ev=>{const l=String(ev.data);if(!cur)return;
    if(l.startsWith('info')&&l.includes(' score ')){const m=l.match(/score (cp|mate) (-?\d+)/);if(m)cur.s={t:m[1],v:+m[2]};const p=l.match(/ pv (.+)$/);if(p)cur.pv=p[1].trim().split(/\s+/)}
    else if(l.startsWith('bestmove')){const c=cur;cur=null;c.r({s:c.s,best:l.split(' ')[1],pv:c.pv||[]})}};
  ['uci','setoption name Hash value 16','isready','ucinewgame'].forEach(c=>SF.postMessage(c));return SF}
function rawEval(fen,d){return new Promise(r=>{cur={r,s:null,pv:null,cmd:['position fen '+fen,'go depth '+d]};const w=eng();cur.cmd.forEach(c=>w.postMessage(c))})}
function engEval(fen,d){const p=chain.then(()=>rawEval(fen,d));chain=p.catch(()=>{});return p}
function winW(fen,r){let s=0;if(r&&r.s)s=r.s.t==='mate'?(r.s.v>0?1e4-r.s.v:-1e4-r.s.v):r.s.v;if(fen.split(' ')[1]==='b')s=-s;return s>=9e3?100:s<=-9e3?0:wp(Math.max(-1e3,Math.min(1e3,s)))}
function phase(fen){const[pos,,,,,fm]=fen.split(' ');let n=0;for(const ch of pos){const v={q:9,r:5,b:3,n:3}[ch.toLowerCase()];if(v)n+=v}return n<=20?'e':+fm<=10?'o':'m'}
async function analyzeGame(g,d,cb){
  const c=col(g),ch=new Chess(),fens=[ch.fen()],mv=[];
  for(const s of g.san.split(' ')){const m=ch.move(s,{sloppy:true});if(!m)break;mv.push(m);fens.push(ch.fen())}
  const W=[],B=[],P=[];
  for(let i=0;i<fens.length;i++){
    if(stop)return null;cb(i,fens.length);const p=new Chess(fens[i]);
    if(p.in_checkmate()){W[i]=p.turn()==='w'?0:100;continue}
    if(p.in_stalemate()||p.insufficient_material()){W[i]=50;continue}
    const r=await engEval(fens[i],d);W[i]=winW(fens[i],r);B[i]=r.best;P[i]=r.pv;
  }
  const ph={o:[0,0],m:[0,0],e:[0,0]},zn=[0,0],err=[];let n=0,as=0,inc=0,mis=0,bl=0;
  for(let i=0;i<mv.length;i++){
    if(mv[i].color!==c)continue;
    const wB=c==='w'?W[i]:100-W[i],wA=c==='w'?W[i+1]:100-W[i+1],u=mv[i].from+mv[i].to+(mv[i].promotion||'');
    let loss=Math.max(0,wB-wA);if(B[i]&&B[i].slice(0,4)===u.slice(0,4))loss=0;
    n++;as+=Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*loss)-3.1669));
    const q=phase(fens[i]);ph[q][0]++;
    const bf=i>=2?g.clk[i-2]:g.base,z=g.cls!=='daily'&&bf!=null&&bf<Math.max(15,g.base*.1);if(z)zn[0]++;
    const cl=loss>=30?3:loss>=20?2:loss>=10?1:0;
    if(cl===1)inc++;
    if(cl>=2){cl===3?bl++:mis++;ph[q][1]++;if(z)zn[1]++;err.push({p:i,san:mv[i].san,mu:u,bu:B[i]||'',fen:fens[i],wB:Math.round(wB),wA:Math.round(wA),c:cl,ph:q,z,pv:(P[i]||[]).slice(0,6),rf:(P[i+1]||[]).slice(0,5)})}
  }
  return{d,acc:n?as/n:0,n,inc,mis,bl,ph,zn,err};
}
async function analyze(){
  if(busy)return;if(!user){msg('Bitte zuerst deinen Chess.com-Namen eingeben.');return}
  const d=+$('depth').value,N=+$('cnt').value,todo=filtered().filter(g=>g.std&&g.san&&!g.an).sort((a,b)=>b.t-a.t).slice(0,N);
  if(!todo.length){$('apl').textContent='Alle Partien in dieser Auswahl sind schon analysiert.';return}
  try{eng()}catch(e){$('apl').textContent='Stockfish konnte in diesem Browser nicht starten.';return}
  busy=true;stop=false;$('arun').hidden=true;$('astop').hidden=false;$('ast').textContent=`Analysiere ${todo.length} Partien … Du kannst währenddessen weiter üben.`;
  for(let k=0;k<todo.length&&!stop;k++){const g=todo[k];
    const an=await analyzeGame(g,d,(i,n)=>{$('aprog').style.width=((k+i/n)/todo.length*100).toFixed(1)+'%';$('apl').textContent=`Partie ${k+1} von ${todo.length} gegen ${opp(g)} · Stellung ${i+1} von ${n}`});
    if(an){g.an=an;await persist([g]);renderAll(true)}}
  busy=false;$('arun').hidden=false;$('astop').hidden=true;$('apl').textContent=stop?'Gestoppt. Was schon analysiert ist, bleibt gespeichert.':'Fertig. Neue Fehler sind im Training.';if(!stop)$('aprog').style.width='100%';
  renderAll(true);if(T.st==='none'){buildPool();renderTrain()}else renderTStat();
}
$('arun').addEventListener('click',analyze);
$('astop').addEventListener('click',()=>{stop=true;try{SF&&SF.postMessage('stop')}catch(e){}});

/* ---------- Fehler-Training ---------- */
let TB=null,TP=[],ti=0;const T={st:'none',graded:false,pc:null,tok:0};
const cid=(g,e)=>'e_'+docId(g.id)+'_'+e.p;
function allErrs(){const F=filtered(),out=[];F.filter(g=>g.an).sort((a,b)=>b.t-a.t).forEach(g=>g.an.err.forEach(e=>out.push({g,e,id:cid(g,e)})));return out}
function buildPool(){
  const m=$('tmode').value,all=allErrs().filter(x=>!'ome'.includes(m)||x.e.ph===m);
  if(m==='due'){const due=all.filter(x=>isDue(x.id)).sort((a,b)=>SRS[a.id].d-SRS[b.id].d),nw=all.filter(x=>!SRS[x.id]).slice(0,15);TP=due.concat(nw)}
  else TP=all.slice().sort((a,b)=>(isDue(b.id)-isDue(a.id))||(box(a.id)-box(b.id)));
  ti=0;
}
function renderTStat(){
  const all=allErrs(),due=all.filter(x=>isDue(x.id)).length,nw=all.filter(x=>!SRS[x.id]).length,ok=all.filter(x=>box(x.id)>=3).length;
  const lines=(window.OPENINGS||[]).flatMap(o=>o.lines).filter(l=>isDue('o_'+l.id)).length;
  $('tstat').innerHTML=[['Fällig',due],['Neu',nw],['Sitzt',ok],['Eröffnungslinien fällig',lines]].map(([a,b])=>`<div><b>${b}</b><span class="sm mut">${a}</span></div>`).join('');
}
function trainBoard(){if(!TB)TB=mkBoard($('tb'),onTrainMove);return TB}
function renderTrain(){
  if(!TB&&curTab!=='training')return;trainBoard();renderTStat();T.tok++;
  $('tview').hidden=true;$('tlines').innerHTML='';$('tres').textContent='';$('tres').className='';$('tback').hidden=true;
  if(!TP.length){setPos(TB,START,{orient:'white'});T.st='none';$('tq').textContent='';
    const any=allErrs().length;$('tprompt').textContent=!G.length?'Importiere zuerst deine Partien.':!any?'Analysiere unten ein paar Partien mit Stockfish. Danach erscheinen hier deine Fehler zum Üben.':'Für heute ist alles erledigt. Wähle oben «Alle meine Fehler», wenn du weiterüben willst.';
    $('tsol').disabled=$('tnext').disabled=$('tplay').disabled=true;return}
  $('tsol').disabled=$('tnext').disabled=false;$('tplay').disabled=true;
  const{g,e,id}=TP[ti],side=e.fen.split(' ')[1];
  T.st='ask';T.graded=false;T.pc=null;
  setPos(TB,e.fen,{orient:cgCol(side),movable:true});
  const b=box(id);
  $('tq').textContent=`Gegen ${opp(g)} (${oppElo(g)||'?'}) · ${new Date(g.t).toLocaleDateString('de-CH')} · ${TCN[g.cls]} · Zug ${Math.floor(e.p/2)+1} · ${PHN[e.ph]}${e.z?' · Zeitnot':''}`;
  $('tprompt').textContent=`${b<0?'Neue Stellung. ':isDue(id)?'Wiederholung. ':''}Hier hast du einen ${e.c===3?'Patzer':'Fehler'} gespielt. ${side==='w'?'Weiss':'Schwarz'} am Zug: Finde den besten Zug.`;
}
function failOnce(id){if(!T.graded){T.graded=true;grade(id,false)}}
async function onTrainMove(orig,dest){
  if(T.st==='play')return playMove(orig,dest);
  if(T.st!=='ask'||!TP.length)return;
  const{e,id}=TP[ti],tok=T.tok,u=orig+dest,m=uciMove(e.fen,u);
  if(!m){setPos(TB,e.fen,{orient:TB.state.orientation,movable:true});return}
  if(e.bu&&u===e.bu.slice(0,4))return solved(id,`Richtig! ${de(m.san)} ist der beste Zug.`);
  if(u===e.mu.slice(0,4)){failOnce(id);return retry(`${de(m.san)} hast du in der Partie gespielt, genau das war der Fehler. Versuch es nochmal.`,tok)}
  TB.set({movable:{color:undefined}});$('tres').className='';$('tres').textContent='Stockfish prüft deinen Zug …';
  const after=new Chess(e.fen);after.move({from:orig,to:dest,promotion:'q'});
  const r=await engEval(after.fen(),12);if(tok!==T.tok)return;
  const W=winW(after.fen(),r),mine=e.fen.split(' ')[1]==='w'?W:100-W;
  if(mine>=e.wB-7)return solved(id,`Auch gut! ${de(m.san)} hält deine Gewinnchance bei ${Math.round(mine)} %. Stockfish spielt ${e.best?de(e.best):de(uciMove(e.fen,e.bu)?.san||'')}.`);
  failOnce(id);retry(`${de(m.san)} ist nicht gut: Deine Gewinnchance fällt auf ${Math.round(mine)} %. Versuch es nochmal.`,tok);
}
function retry(t,tok){$('tres').className='no';$('tres').textContent=t;setTimeout(()=>{if(tok!==T.tok||T.st!=='ask')return;const{e}=TP[ti];setPos(TB,e.fen,{orient:TB.state.orientation,movable:true})},900)}
function solved(id,t){if(!T.graded){T.graded=true;grade(id,true)}reveal(t,'ok')}
async function reveal(t,cls){
  const{e,id}=TP[ti],tok=++T.tok;failOnce(id);T.st='done';
  $('tres').className=cls||'';$('tres').textContent=t||'';$('tplay').disabled=false;$('tview').hidden=false;
  showView('pos');renderTStat();
  const bestSan=e.bu?de(uciMove(e.fen,e.bu)?.san||e.bu):'–';
  const after=new Chess(e.fen);after.move({from:e.mu.slice(0,2),to:e.mu.slice(2,4),promotion:e.mu[4]||'q'});const af=after.fen();
  const box2=(a,b)=>`<div><b>${a}</b>${b}</div>`;
  const fill=(pv,rf)=>{if(tok!==T.tok)return;e._pv=pv;e._rf=rf;
    $('tlines').innerHTML=box2('In der Partie',`${esc(pvSan(e.fen,[e.mu],1))} · Gewinnchance ${e.wB} % → ${e.wA} %`)+box2('Was du übersehen hast: die Antwort des Gegners',esc(pvSan(af,rf,5)||'–'))+box2('Besser war',esc(pvSan(e.fen,pv,6)||bestSan));};
  fill(e.pv&&e.pv.length?e.pv:[e.bu].filter(Boolean),e.rf||[]);
  if(!e.rf||!e.rf.length||!e.pv||e.pv.length<2){$('tlines').insertAdjacentHTML('beforeend','<p class="sm mut">Stockfish rechnet die Varianten …</p>');
    const[a,b]=await Promise.all([engEval(e.fen,12),engEval(af,12)]);fill(a.pv&&a.pv.length?a.pv:[e.bu],b.pv||[])}
}
function showView(v){
  if(!TP.length)return;const{e}=TP[ti];
  document.querySelectorAll('#tview button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tv===v)));
  const o=TB.state.orientation,arrow=(u,brush)=>u?[{orig:u.slice(0,2),dest:u.slice(2,4),brush}]:[];
  if(v==='pos')setPos(TB,e.fen,{orient:o,shapes:[...arrow(e.mu,'red'),...arrow(e.bu,'green')]});
  if(v==='mine'){const a=new Chess(e.fen);a.move({from:e.mu.slice(0,2),to:e.mu.slice(2,4),promotion:e.mu[4]||'q'});const rf=e._pv?e._rf:e.rf;setPos(TB,a.fen(),{orient:o,last:[e.mu.slice(0,2),e.mu.slice(2,4)],shapes:arrow(rf&&rf[0],'red').concat(arrow(rf&&rf[2],'yellow'))})}
  if(v==='best'){const pv=e._pv||e.pv||[e.bu];const a=new Chess(e.fen);a.move({from:pv[0].slice(0,2),to:pv[0].slice(2,4),promotion:pv[0][4]||'q'});setPos(TB,a.fen(),{orient:o,last:[pv[0].slice(0,2),pv[0].slice(2,4)],shapes:arrow(pv[1],'blue').concat(arrow(pv[2],'green'))})}
}
$('tview').addEventListener('click',ev=>{const b=ev.target.closest('[data-tv]');if(b&&T.st==='done')showView(b.dataset.tv)});
$('tsol').addEventListener('click',()=>{if(T.st==='ask')reveal('Hier die Lösung. Die Stellung kommt bald wieder.','')});
$('tnext').addEventListener('click',()=>{if(!TP.length)return;ti++;if(ti>=TP.length)buildPool();renderTrain()});
$('tmode').addEventListener('change',()=>{buildPool();renderTrain()});
$('tplay').addEventListener('click',()=>{if(T.st!=='done')return;const{e}=TP[ti];T.st='play';T.tok++;T.pc=new Chess(e.fen);$('tview').hidden=true;$('tback').hidden=false;$('tplay').disabled=true;
  setPos(TB,e.fen,{orient:TB.state.orientation,movable:true});$('tres').className='';$('tres').textContent='Du spielst die Stellung gegen Stockfish weiter. Zieh einfach.'});
$('tback').addEventListener('click',()=>{if(T.st!=='play')return;T.st='done';$('tback').hidden=true;$('tview').hidden=false;$('tplay').disabled=false;$('tres').textContent='';showView('pos')});
async function playMove(orig,dest){
  const pc=T.pc,tok=T.tok;const m=pc.move({from:orig,to:dest,promotion:'q'});if(!m)return;
  if(pc.game_over())return endPlay();
  TB.set({movable:{color:undefined}});
  const r=await engEval(pc.fen(),10);if(tok!==T.tok||T.st!=='play')return;
  const em=pc.move({from:r.best.slice(0,2),to:r.best.slice(2,4),promotion:r.best[4]||'q'});
  setPos(TB,pc.fen(),{orient:TB.state.orientation,movable:!pc.game_over(),last:em?[em.from,em.to]:undefined});
  const W=winW(pc.fen(),await engEval(pc.fen(),8)),me=TB.state.orientation==='white'?W:100-W;
  if(tok!==T.tok)return;if(pc.game_over())return endPlay();
  $('tres').textContent=`Stockfish spielte ${de(em.san)}. Deine Gewinnchance: ${Math.round(me)} %.`;
}
function endPlay(){const pc=T.pc;setPos(TB,pc.fen(),{orient:TB.state.orientation});$('tres').textContent=pc.in_checkmate()?(pc.turn()===TB.state.orientation[0]?'Schachmatt, Stockfish hat gewonnen.':'Schachmatt, du hast gewonnen!'):'Die Partie ist remis.'}

/* ---------- Eröffnungen ---------- */
let OB=null;const O={sub:'mine',c:'w',path:[],op:null,line:null,mode:'view',idx:0,errs:0,tok:0};
const mvCache=new WeakMap();const mvs=g=>{let a=mvCache.get(g);if(!a){a=g.san?g.san.split(' '):[];mvCache.set(g,a)}return a};
const strip=s=>s.replace(/[+#]/g,'');
function openBoard(){if(!OB)OB=mkBoard($('ob'),onOpenMove);return OB}
function fenOf(path){const ch=new Chess();for(const s of path)if(!ch.move(s,{sloppy:true}))break;return ch}
function theoryNext(path){const s=new Set();(window.OPENINGS||[]).forEach(o=>o.lines.forEach(l=>{const m=l.moves.split(' ');if(m.length>path.length&&path.every((x,i)=>strip(x)===strip(m[i])))s.add(strip(m[path.length]))}));return s}
function renderOpenings(){if(curTab!=='eroeffnungen')return;openBoard();
  document.querySelectorAll('[data-os]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.os===O.sub)));
  $('omine').hidden=O.sub!=='mine';$('olearn').hidden=O.sub!=='learn';
  if(O.sub==='mine')renderMine();else if(O.line)renderLine();else renderLearnList();
}
function clearLineUi(){$('onav').hidden=$('oagain').hidden=$('onextline').hidden=true;$('ostat').textContent='';$('ostat').className=''}
function renderMine(){clearLineUi();
  document.querySelectorAll('[data-oc]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.oc===O.c)));
  const ply=O.path.length,F=filtered().filter(g=>col(g)===O.c&&g.san),node=F.filter(g=>{const m=mvs(g);return m.length>=ply&&O.path.every((x,i)=>m[i]===x)});
  const nx={};node.forEach(g=>{const m=mvs(g)[ply];if(!m)return;const r=nx[m]||(nx[m]={n:0,s:0,e:0});r.n++;r.s+=sc(g);if(g.an&&g.an.err.some(x=>x.p===ply&&x.san===m))r.e++});
  const th=theoryNext(O.path);th.forEach(t=>{if(!Object.keys(nx).some(k=>strip(k)===t))nx[t]={n:0,s:0,e:0,only:true}});
  const ch=fenOf(O.path),myTurn=(ch.turn()===O.c),num=Math.floor(ply/2)+1,pre=ply%2===0?num+'. ':num+'... ';
  const rows=Object.keys(nx).sort((a,b)=>nx[b].n-nx[a].n);
  $('oinfo').textContent=node.length?`${node.length} deiner Partien mit ${O.c==='w'?'Weiss':'Schwarz'} erreichen diese Stellung · Ausbeute ${pct(avgS(node))} · ${myTurn?'du bist am Zug':'der Gegner ist am Zug'}`:'Keine eigenen Partien in dieser Stellung.';
  $('opath').innerHTML=`<button data-pi="0">Start</button>`+O.path.map((s,i)=>`<button data-pi="${i+1}">${i%2===0?(i/2+1)+'. ':''}${esc(de(s))}</button>`).join('');
  const top=rows.filter(k=>!nx[k].only)[0];
  let hint='';if(myTurn&&top&&th.size&&!th.has(strip(top)))hint=`<p class="sm" style="color:var(--bad);font-weight:600">Du spielst hier meistens ${esc(pre+de(top))}, die Theorie spielt ${esc([...th].map(t=>de(t)).join(' oder '))}.</p>`;
  $('onext').innerHTML=hint+(rows.length?rows.map(k=>{const r=nx[k],s=r.n?r.s/r.n:0;return`<button class="xr" data-mv="${esc(k)}"><b>${esc(pre+de(k))}</b><span>${r.n?`${r.n} ${r.n===1?'Partie':'Partien'} · ${pct(s)}<span class="bt" style="display:block"><i style="width:${Math.max(2,s*100)}%;background:${sCol(s)}"></i></span>`:'<span class="mut">noch nie gespielt</span>'}</span><span>${th.has(strip(k))?'<span class="tag tg">Theorie</span>':''}${r.e?` <span class="tag tb">${r.e}× Fehler</span>`:''}</span></button>`}).join(''):none('Hier endet deine Datenlage.'));
  const shapes=[];rows.slice(0,3).forEach(k=>{const m=ch.move(k,{sloppy:true});if(m){ch.undo();shapes.push({orig:m.from,dest:m.to,brush:th.has(strip(k))?'green':nx[k].e?'red':'blue'})}});
  const last=O.path.length?(()=>{const c=fenOf(O.path.slice(0,-1));const m=c.move(O.path[O.path.length-1],{sloppy:true});return m?[m.from,m.to]:undefined})():undefined;
  setPos(OB,ch.fen(),{orient:cgCol(O.c),movable:true,last,shapes});
}
$('opath').addEventListener('click',e=>{const b=e.target.closest('[data-pi]');if(b){O.path=O.path.slice(0,+b.dataset.pi);renderMine()}});
$('onext').addEventListener('click',e=>{const b=e.target.closest('[data-mv]');if(b){O.path.push(b.dataset.mv);renderMine()}});
document.querySelectorAll('[data-oc]').forEach(b=>b.addEventListener('click',()=>{O.c=b.dataset.oc;O.path=[];renderMine()}));
document.querySelectorAll('[data-os]').forEach(b=>b.addEventListener('click',()=>{O.sub=b.dataset.os;O.tok++;renderOpenings()}));
function lineState(l){const id='o_'+l.id,b=box(id);return b<0?{t:'neu',c:'mut'}:isDue(id)?{t:'fällig',c:'no'}:b>=3?{t:'sitzt',c:'ok'}:{t:'gelernt',c:'ok'}}
function renderLearnList(){clearLineUi();
  $('oline').hidden=true;$('olist').hidden=false;
  const grp=c=>(window.OPENINGS||[]).filter(o=>o.color===c).map(o=>{const n=o.lines.length,ok=o.lines.filter(l=>box('o_'+l.id)>=1).length,due=o.lines.filter(l=>isDue('o_'+l.id)).length;
    return`<button class="ocard" data-op="${esc(o.id)}"><h3>${esc(o.name)}</h3><p>${esc(o.desc)}</p><span class="pr">${ok} von ${n} Linien gelernt${due?` · ${due} fällig`:''}</span></button>`}).join('');
  $('olist').innerHTML=`<h3>Mit Weiss</h3><div class="oc">${grp('w')}</div><h3 style="margin-top:20px">Mit Schwarz</h3><div class="oc">${grp('b')}</div>`;
  setPos(OB,START,{orient:'white'});
}
function renderOpList(o){clearLineUi();
  $('olist').innerHTML=`<button id="oback2">← Alle Eröffnungen</button><h3 style="margin-top:14px">${esc(o.name)}</h3><p class="mut" style="margin:0 0 8px">${esc(o.desc)}</p>`+o.lines.map(l=>{const s=lineState(l);return`<div class="lrow"><div><b>${esc(l.name)}</b> <span class="tag ${s.c==='ok'?'tg':s.c==='no'?'tb':''}" style="font-size:13px">${s.t}</span><p>${esc(pvLine(l.moves))}</p></div><div class="row"><button data-lv="${esc(l.id)}">Ansehen</button><button class="p" data-ld="${esc(l.id)}">Üben</button></div></div>`}).join('');
  setPos(OB,START,{orient:cgCol(o.color)});
}
const pvLine=mv=>mv.split(' ').map((s,i)=>(i%2===0?(i/2+1)+'. ':'')+de(s)).join(' ');
$('olist').addEventListener('click',e=>{const c=e.target.closest('[data-op]');if(c){O.op=OPENINGS.find(o=>o.id===c.dataset.op);renderOpList(O.op);return}
  if(e.target.closest('#oback2')){O.op=null;renderLearnList();return}
  const v=e.target.closest('[data-lv],[data-ld]');if(v){O.line=O.op.lines.find(l=>l.id===(v.dataset.lv||v.dataset.ld));startLine(v.dataset.ld?'drill':'view')}});
function startLine(mode){O.mode=mode;O.idx=0;O.errs=0;O.tok++;$('olist').hidden=true;$('oline').hidden=false;$('oagain').hidden=$('onextline').hidden=true;$('ostat').textContent='';$('ostat').className='';renderLine();if(mode==='drill')autoReply()}
function renderLine(){
  const l=O.line,mv=l.moves.split(' '),c=O.op.color;
  $('oname').textContent=O.op.name+' · '+l.name;$('onote').textContent=l.note||'';
  document.querySelectorAll('[data-om]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.om===O.mode)));
  $('onav').hidden=O.mode!=='view';
  $('omoves').innerHTML=mv.map((s,i)=>`<button data-mi="${i+1}" class="${i+1===O.idx?'on':''}${O.mode==='drill'&&i>=O.idx?' hid':''}">${i%2===0?(i/2+1)+'. ':''}${esc(de(s))}</button>`).join('');
  const ch=fenOf(mv.slice(0,O.idx)),hist=ch.history({verbose:true}),lm=hist[hist.length-1];
  const myTurn=O.mode==='drill'&&O.idx<mv.length&&ch.turn()===c;
  setPos(OB,ch.fen(),{orient:cgCol(c),movable:myTurn,last:lm?[lm.from,lm.to]:undefined});
  if(O.mode==='view'){$('ostat').className='';$('ostat').textContent=O.idx===mv.length?'Ende der Linie. Wechsle zu «Üben», um sie auswendig zu lernen.':`Zug ${O.idx} von ${mv.length}. Mit ▶ weiter.`}
  else if(myTurn&&!$('ostat').textContent)$('ostat').textContent='Du bist am Zug: Spiel den Zug aus der Linie.';
}
function autoReply(){
  const l=O.line,mv=l.moves.split(' '),tok=O.tok;
  if(O.idx>=mv.length)return finishLine();
  const ch=fenOf(mv.slice(0,O.idx));if(ch.turn()===O.op.color)return;
  setTimeout(()=>{if(tok!==O.tok)return;O.idx++;renderLine();if(O.idx>=mv.length)finishLine()},450);
}
function finishLine(){const id='o_'+O.line.id,ok=O.errs===0;grade(id,ok);$('ostat').className=ok?'ok':'no';
  $('ostat').textContent=ok?'Linie geschafft, ohne Fehler! Sie kommt in ein paar Tagen wieder.':`Linie geschafft, mit ${O.errs} ${O.errs===1?'Fehler':'Fehlern'}. Sie kommt bald wieder dran.`;
  $('oagain').hidden=false;$('onextline').hidden=false;setPos(OB,fenOf(O.line.moves.split(' ')).fen(),{orient:cgCol(O.op.color)});renderTStat()}
function onOpenMove(orig,dest){
  if(O.sub==='mine'){const ch=fenOf(O.path);const m=ch.move({from:orig,to:dest,promotion:'q'});if(m){O.path.push(m.san);renderMine()}return}
  if(!O.line||O.mode!=='drill')return;
  const mv=O.line.moves.split(' '),ch=fenOf(mv.slice(0,O.idx)),m=ch.move({from:orig,to:dest,promotion:'q'}),want=mv[O.idx];
  if(m&&strip(m.san)===strip(want)){O.idx++;$('ostat').className='ok';$('ostat').textContent=`Richtig: ${de(want)}`;renderLine();autoReply();return}
  O.errs++;const w=fenOf(mv.slice(0,O.idx)),wm=w.move(want,{sloppy:true});
  $('ostat').className='no';$('ostat').textContent=`${m?de(m.san):'Dieser Zug'} ist nicht die Linie. Hier spielt man ${de(want)}, spiel ihn nach.`;
  setPos(OB,fenOf(mv.slice(0,O.idx)).fen(),{orient:cgCol(O.op.color),movable:true,shapes:wm?[{orig:wm.from,dest:wm.to,brush:'green'}]:[]});
}
$('oback').addEventListener('click',()=>{O.line=null;O.tok++;$('oline').hidden=true;$('olist').hidden=false;O.op?renderOpList(O.op):renderLearnList()});
document.querySelectorAll('[data-om]').forEach(b=>b.addEventListener('click',()=>{if(O.line)startLine(b.dataset.om)}));
$('omoves').addEventListener('click',e=>{const b=e.target.closest('[data-mi]');if(b&&O.mode==='view'){O.idx=+b.dataset.mi;renderLine()}});
$('ofirst').addEventListener('click',()=>{O.idx=0;renderLine()});
$('oprev').addEventListener('click',()=>{O.idx=Math.max(0,O.idx-1);renderLine()});
$('onextb').addEventListener('click',()=>{O.idx=Math.min(O.line.moves.split(' ').length,O.idx+1);renderLine()});
$('oagain').addEventListener('click',()=>startLine('drill'));
$('onextline').addEventListener('click',()=>{const L=O.op.lines,i=L.indexOf(O.line);const due=L.find(l=>l!==O.line&&(isDue('o_'+l.id)||box('o_'+l.id)<0));O.line=due||L[(i+1)%L.length];startLine('drill')});
addEventListener('keydown',e=>{if(curTab!=='eroeffnungen'||!O.line||O.mode!=='view'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight')$('onextb').click();if(e.key==='ArrowLeft')$('oprev').click()});

/* ---------- Reiter ---------- */
const TABS=['uebersicht','training','eroeffnungen','partien'];let curTab='uebersicht';
function go(t){if(location.hash!=='#'+t)location.hash=t;else show(t)}
function show(t){if(!TABS.includes(t))t='uebersicht';curTab=t;
  document.querySelectorAll('[data-v]').forEach(s=>s.hidden=s.dataset.v!==t);
  document.querySelectorAll('#tabs [data-t]').forEach(b=>{if(b.dataset.t===t)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(t==='training'){const first=!TB;trainBoard();if(first||T.st==='none'){buildPool();renderTrain()}else TB.redrawAll();renderTStat()}
  if(t==='eroeffnungen'){const first=!OB;openBoard();if(first)renderOpenings();else{OB.redrawAll();if(O.sub==='mine')renderMine()}}
  if(t==='uebersicht')drawElo();
}
document.querySelectorAll('#tabs [data-t]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.t)));
addEventListener('hashchange',()=>show(location.hash.slice(1)));

/* ---------- Alles zeichnen ---------- */
function renderAll(keep){
  renderPills();const F=filtered();renderKpi(F);renderIns(F);renderPhase(F);renderLoss(F);renderOpen(F);renderElo(F);renderTod(F);renderList(F);renderAStat(F);
  if(TB){if(keep&&T.st!=='none')renderTStat();else{buildPool();renderTrain()}}
  if(OB&&O.sub==='mine'&&curTab==='eroeffnungen')renderMine();
}
$('tcs').addEventListener('click',e=>{const b=e.target.closest('[data-tc]');if(b){tc=b.dataset.tc;renderAll()}});
$('per').addEventListener('change',()=>{per=$('per').value;renderAll()});
$('mon').addEventListener('input',renderLinks);
$('uf').addEventListener('submit',async e=>{
  e.preventDefault();const u=$('user').value.trim();if(!u){msg('Bitte zuerst deinen Chess.com-Namen eingeben.');$('user').focus();return}
  if(u!==user){setUser(u);renderAll()}
  await autoSync(true);
});
$('file').addEventListener('change',async e=>{const fs=[...e.target.files];if(!fs.length)return;let r={add:0,tot:0};for(const f of fs){const q=await importText(await f.text());r.add+=q.add;r.tot+=q.tot}e.target.value='';afterImport(r)});
$('pbtn').addEventListener('click',async()=>{const t=$('paste').value;if(!t.trim())return;const r=await importText(t);$('paste').value='';afterImport(r)});
let rs=0;$('reset').addEventListener('click',async()=>{if(!rs){rs=1;$('reset').classList.add('warn');$('reset').textContent='Wirklich alles löschen? Nochmal tippen';setTimeout(()=>{rs=0;$('reset').classList.remove('warn');$('reset').textContent='Alle Daten löschen'},5000);return}
  rs=0;await cloudWipe();await clearAll();G=[];SRS={};LS.set('sc_srs',{});$('reset').classList.remove('warn');$('reset').textContent='Alle Daten löschen';msg(UID?'Alle Partien gelöscht, auf diesem Gerät und in der Cloud.':'Alle Partien auf diesem Gerät gelöscht.');renderAll()});
addEventListener('claude:export',e=>e.detail.setRows('#list',filtered().reverse().map(g=>({Datum:new Date(g.t).toLocaleDateString('de-CH'),Zeitkontrolle:TCN[g.cls],Farbe:col(g)==='w'?'Weiss':'Schwarz',Gegner:opp(g),'Elo Gegner':oppElo(g),Ergebnis:sc(g)===1?'Sieg':sc(g)===0?'Niederlage':'Remis',Eröffnung:g.op,Genauigkeit:g.an?Math.round(g.an.acc)+' %':'',Patzer:g.an?g.an.bl:'',Link:g.link}))));
const ro=new ResizeObserver(()=>drawElo());ro.observe($('elo'));

renderLinks();show(location.hash.slice(1));
loadAll().then(a=>{G=a.sort((x,y)=>x.t-y.t);$('impd').open=!G.length;if(G.length)msg(`${G.filter(g=>col(g)).length} Partien gespeichert.`);renderAll();if(curTab==='training'){buildPool();renderTrain()}cloudInit();autoSync(false)});
let lastVis=Date.now();document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||Date.now()-lastVis<120e3)return;lastVis=Date.now();autoSync(false);cloudPull()});
}
