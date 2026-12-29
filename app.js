'use strict';
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const N=83,START=[2027,0,4];
const WD=['nedelja','ponedeljek','torek','sreda','četrtek','petek','sobota'],MG=['januarja','februarja','marca'];
const SP={3:'sveti trije kralji',30:'svečnica',38:'pepelnica',39:'lurška Mati Božja',75:'sveti Jožef',77:'cvetna nedelja',81:'veliki četrtek',82:'veliki petek',83:'velika sobota'};
// id, skupina, ime, opis, dnevi v tednu (0 = nedelja), cilj, obdobje cilja, kratko ime
const D=[['vecerna','Molitev','Večerna molitev','Vsak večer'],
['omrezja','Srce in odnosi','Brez družbenih omrežij','Aplikacije so izbrisane'],['film','Srce in odnosi','Največ en film na teden','Ali ena epizoda'],['vsebine','Srce in odnosi','Vsebine, ki vodijo k Bogu','Kar poslušam in gledam'],['nakupi','Srce in odnosi','Brez nepotrebnih nakupov',''],['jezik','Srce in odnosi','Brez opravljanja in pritoževanja',''],['prisotnost','Srce in odnosi','Prisotna v pogovoru','Brez telefona v roki'],
['obroki','Telo','Trije obroki in dve malici',''],['alarm','Telo','Vstanem ob prvem alarmu',''],['zmernost','Telo','Brez prenajedanja',''],['post','Telo','Post od sladkorja in alkohola','Vsak dan razen nedelje',[1,2,3,4,5,6]],['spanec','Telo','Vsaj 7 ur spanja',''],
['masa','Ta teden','Maša','Dvakrat na teden, enkrat v nedeljo',null,2,'teden','maša'],['rozni','Ta teden','Rožni venec','Enkrat na teden, v nedeljo',[0],1,'teden','rožni venec'],['vadba','Ta teden','Vadba','Trikrat na teden',null,3,'teden','vadba'],['spoved','Ta mesec','Spoved','Enkrat na mesec',null,1,'mesec','spoved ta mesec']].map(([id,g,ime,op,dn,cilj,obd,kr])=>({id,g,ime,op,dn,cilj,obd,kr}));
const ZNANE=new Set([...D.map(d=>d.id),'tmasa']);
const date=n=>new Date(START[0],START[1],START[2]+n-1),lep=n=>{const d=date(n);return `${WD[d.getDay()]}, ${d.getDate()}. ${MG[d.getMonth()]}`},kr=n=>{const d=date(n);return `${d.getDate()}. ${d.getMonth()+1}.`};
const raw=()=>{const a=new Date();return Math.round((Date.UTC(a.getFullYear(),a.getMonth(),a.getDate())-Date.UTC(...START))/864e5)+1},danes=()=>Math.min(N,Math.max(1,raw()));
const ned=n=>date(n).getDay()===0;
// Maša ima v tabeli dve oznaki: v nedeljo »masa«, med tednom »tmasa«
const oznaka=(d,n)=>d.id==='masa'&&!ned(n)?'tmasa':d.id;
// Nedeljska maša in rožni venec sta na vrsti točno v nedeljo, zato takrat štejeta tudi v dnevni odstotek
const obNedeljah=d=>d.id==='masa'||d.id==='rozni';
const dnevna=(d,n)=>d.cilj?obNedeljah(d)&&ned(n):!d.dn||d.dn.includes(date(n).getDay());
const plan=n=>D.filter(d=>d.cilj?cilj(d,n)>0:dnevna(d,n));
// Obdobje cilja, v katerem je dan n: teden od ponedeljka do nedelje ali koledarski mesec
const obdobje=(d,n)=>{if(d.obd==='teden'){const z=Math.floor((n-1)/7)*7+1;return[z,Math.min(N,z+6)]}const v=rg(1,N).filter(i=>date(i).getMonth()===date(n).getMonth());return[v[0],v[v.length-1]]};
const nedelja=(d,n)=>{const [z,k]=obdobje(d,n);return rg(z,k).find(ned)||0};
// Zadnji teden se konča v soboto, zato v njem ni nedeljskega dela cilja. Enako, če nedeljski del osebi ne velja.
const cilj=(d,n,p)=>{if(!obNedeljah(d))return d.cilj;const q=nedelja(d,n);return d.cilj-(!q||(p&&get(p,q).x.includes(d.id))?1:0)};
// Od maš med tednom šteje samo ena, druga mora biti nedeljska
const stej=(p,d,n,do_=N)=>{const [z,k]=obdobje(d,n),v=id=>rg(z,Math.min(k,do_)).filter(i=>get(p,i).y.includes(id)).length;return d.id==='masa'?Math.min(1,v('tmasa'))+v('masa'):v(d.id)};

// ---- Podatki na tej napravi: aplikacija zato dela tudi brez interneta ----
const shrani=(k,v)=>{try{v==null?localStorage.removeItem('fiat-'+k):localStorage.setItem('fiat-'+k,JSON.stringify(v))}catch{}};
const nalozi=k=>{try{return JSON.parse(localStorage.getItem('fiat-'+k))}catch{return null}};
let dostop=nalozi('dostop'),kdo=nalozi('kdo'),cak=nalozi('cak')||{};   // cak: spremembe, ki še niso v tabeli
let P=[],LJ={},vnosi={},dan=danes(),pogled='kljuke',neMod=false,odklenjen=false;

// Imena in vnosi pridejo iz tabele skupine. V javnih datotekah jih ni.
function sprejmi(s){
 const o=(Array.isArray(s?.osebe)?s.osebe:[]).filter(q=>/^[a-z0-9]{1,20}$/.test(q?.id)&&typeof q.ime==='string');
 if(!o.length)return false;
 P=o.map(q=>q.id);LJ=Object.fromEntries(o.map(q=>[q.id,q.ime.slice(0,30)||q.id]));vnosi={};
 const c=q=>(Array.isArray(q)?q:[]).filter(i=>ZNANE.has(i));
 for(const [k,v] of Object.entries(s.vnosi||{}))vnosi[k]={y:c(v?.y),x:c(v?.x)};
 if(!LJ[kdo])kdo=null;
 return true}
const key=(p,n)=>p+'-'+n,PRAZEN={y:[],x:[]};
function get(p,n){const s=vnosi[key(p,n)]||PRAZEN,c=cak[key(p,n)];if(!c)return s;
 const y=new Set(s.y),x=new Set(s.x);for(const id in c){y.delete(id);x.delete(id);if(c[id]===1)y.add(id);if(c[id]===2)x.add(id)}return{y:[...y],x:[...x]}}
const ocena=(p,n)=>{const e=get(p,n),a=D.filter(d=>dnevna(d,n)&&!e.x.includes(d.id)),u=a.filter(d=>e.y.includes(d.id)).length,t=a.length;return u?u/t:null};
const pr=v=>v==null?'–':Math.round(v*100)+' %',avg=a=>{a=a.filter(v=>v!=null);return a.length?a.reduce((s,v)=>s+v,0)/a.length:null},rg=(a,b)=>Array.from({length:Math.max(0,b-a+1)},(_,i)=>a+i);
const stanje=t=>{$('stanje').textContent=t};

// ---- Pogledi ----
function glava(){$('kdo').textContent=kdo?LJ[kdo]:'Kdo si?';const r=raw();$('pot').style.width=Math.max(0,Math.min(100,(r-1)/(N-1)*100))+'%';$('kje').textContent=r<1?`Še ${1-r} ${1-r===1?'dan':1-r===2?'dneva':1-r<5?'dnevi':'dni'} do začetka`:r>N?'Pot je končana':`Dan ${r} od ${N}`}
function datum(){$('dd').textContent=dan+'. dan'+(dan===raw()?', danes':'');$('dt').textContent=lep(dan)+(SP[dan]?' · '+SP[dan]:'');$('prej').disabled=dan<=1;$('nasl').disabled=dan>=N;$('nazaj').hidden=dan===danes()}
function seznam(){let g='';$('sez').innerHTML=plan(dan).map(d=>(d.g!==g?`<h3>${g=d.g}</h3>`:'')+`<div class="vrsta" data-id="${oznaka(d,dan)}" data-d="${d.id}"><button type="button" id="k-${d.id}"${d.cilj&&d.dn&&!ned(dan)?' disabled':''}><i><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9.5 4 4 8-9"/></svg></i><span><b>${d.ime}</b><small>${d.op}</small></span></button><button type="button" class="nv" aria-label="${d.ime}: ne velja">ne velja</button></div>`).join('');osvezi()}
function osvezi(){const e=kdo?get(kdo,dan):PRAZEN;for(const r of $('sez').querySelectorAll('.vrsta')){const id=r.dataset.id,[a,b]=r.children,d=D.find(q=>q.id===r.dataset.d);a.setAttribute('aria-pressed',e.y.includes(id));b.setAttribute('aria-pressed',e.x.includes(id));b.hidden=!neMod||!dnevna(d,dan);r.classList.toggle('ne',e.x.includes(id));if(d.cilj){const c=cilj(d,dan,kdo);a.querySelector('small').textContent=(obNedeljah(d)&&!nedelja(d,dan)?'Ta teden enkrat':d.op)+(kdo&&c?` · ${stej(kdo,d,dan)} od ${c}`:'')}}
 $('pct').textContent=kdo?pr(ocena(kdo,dan)):'–';const all=dnevne(e).every(id=>e.y.includes(id));$('vse').textContent=all?'Počisti kljukice':'Vse mi je uspelo';$('vse').dataset.all=all?1:''}
const dnevne=e=>D.filter(d=>dnevna(d,dan)&&!e.x.includes(d.id)).map(d=>d.id);
const opis=(q,n)=>q!=null?pr(q):n<raw()?'ni vnosa':n===raw()?'danes še ni vnosa':'še pride';
let izbran=null;
function podrob(){for(const p of P){const j=izbran&&izbran.p===p?izbran.n:0;for(const b of $('osebe').querySelectorAll(`[data-p="${p}"]`))b.setAttribute('aria-pressed',+b.dataset.n===j);$('pd-'+p).textContent=j?`${lep(j)}: ${opis(j<=Math.min(N,raw())?ocena(p,j):null,j)}`:''}}
function sestre(){const fo=document.activeElement?.closest?.('.kol button')?.dataset;const t=raw(),h=Math.min(N,t),w=Math.max(1,Math.floor((danes()-1)/7)*7+1);$('bdan').textContent=t<1?'Začnete '+lep(1)+'. Napredek se šteje od takrat.':t>N?'Vseh 83 dni':lep(h);
 $('osebe').innerHTML=P.map(p=>{const s=n=>n<=h?ocena(p,n):null,v=rg(1,N).map(s);
 return `<div class="oseba"><div><h3>${esc(LJ[p])}</h3><span class="st">${t>=1&&t<=N?pr(v[t-1]):pr(avg(v))}</span></div><dl><div><dt>včeraj</dt><dd>${pr(t>1?v[t-2]:null)}</dd></div><div><dt>teden</dt><dd>${pr(avg(v.slice(w-1,w+6)))}</dd></div><div><dt>skupaj</dt><dd>${pr(avg(v))}</dd></div></dl><dl class="cilji">${D.filter(d=>d.cilj).map(d=>{const c=cilj(d,danes(),p);return `<div><dt>${d.kr}</dt><dd>${c?stej(p,d,danes(),h)+'/'+c:'–'}</dd></div>`}).join('')}</dl><div class="kol">${['pon','tor','sre','čet','pet','sob','ned'].map(q=>`<span aria-hidden="true">${q}</span>`).join('')}${v.map((q,i)=>`<button type="button" data-p="${p}" data-n="${i+1}" aria-pressed="false" aria-label="${esc(LJ[p])}, ${lep(i+1)}, ${opis(q,i+1)}" class="${(q!=null?'l'+(q<.5?1:q<.8?2:q<1?3:4):i+1<t?'ni':'')+(i+1===t?' t':'')}">${kr(i+1)}</button>`).join('')}</div><p class="pd" id="pd-${p}" role="status"></p></div>`}).join('');
 $('tab').innerHTML='<thead><tr><th></th>'+P.map(p=>`<th>${esc(LJ[p])}</th>`).join('')+'</tr></thead><tbody>'+D.map(d=>`<tr><th>${d.ime}</th>`+P.map(p=>{let a=0,b=0;if(d.cilj){for(let i=1;i<=N;){const k=obdobje(d,i)[1],c=cilj(d,i,p);if(k<=t){b+=c;a+=Math.min(c,stej(p,d,i))}i=k+1}}else for(const n of rg(1,h))if(ocena(p,n)!=null&&dnevna(d,n)&&!get(p,n).x.includes(d.id)){b++;if(get(p,n).y.includes(d.id))a++}return `<td>${b?pr(a/b):'–'}</td>`}).join('')+'</tr>').join('')+'</tbody>';
 const u=new Date(zadnjic);$('sveze').textContent=poskus?'Brez povezave. Prikazano je zadnje znano stanje.':zadnjic?`Osveženo ob ${u.getHours()}:${String(u.getMinutes()).padStart(2,'0')}.`:'';
 podrob();if(fo)$('osebe').querySelector(`[data-p="${fo.p}"][data-n="${fo.n}"]`)?.focus({preventScroll:true})}
function vsi(){const t=raw();$('sezn').innerHTML=rg(1,N).map(n=>(n%7===1?`<h3>${(n+6)/7}. teden</h3>`:'')+`<button type="button" data-n="${n}"${n===t?' class="zd"':''}><span>${n}.</span><span><b>${lep(n)}</b>${SP[n]?`<small>${SP[n]}</small>`:''}</span><span>${kdo&&ocena(kdo,n)!=null?pr(ocena(kdo,n)):''}</span></button>`).join('')}
function pokazi(v,vrh=true){pogled=v;const d=v==='kljuke';$('danes').hidden=!d;$('sestre').hidden=v!=='sestre';$('vsi').hidden=v!=='vsi';for(const b of document.querySelectorAll('nav button'))b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');if(v==='sestre')sestre();if(v==='vsi')vsi();if(vrh)scrollTo(0,d?Math.min(scrollY,document.querySelector('main').offsetTop):0)}
const prikazi=()=>{glava();osvezi();if(pogled==='sestre')sestre();if(pogled==='vsi')vsi()};
const naDan=n=>{dan=Math.min(N,Math.max(1,n));datum();seznam();stanje('')};
function izbira(){$('izbira').hidden=false;$('zakleni').textContent='Zakleni to napravo';$('zakleni').dataset.res='';$('imena').innerHTML=P.map(p=>`<button type="button" data-p="${p}">${esc(LJ[p])}</button>`).join('');$('izbira').scrollIntoView({block:'center'})}

// ---- Povabilo in zaklep ----
// Povabilo je naslov aplikacije, za znakom # pa oznaka Google skripte, pika in skupna koda.
// Del za # brskalnik nikoli ne pošlje strežniku, na katerem je stran.
function povabilo(t){const m=/^([\w-]{20,200})\.(\S+)$/.exec(String(t||'').trim().split('#').pop());if(!m)return null;try{return{s:m[1],k:decodeURIComponent(m[2])}}catch{return null}}
const povezava=()=>`${location.origin}${location.pathname}#${dostop.s}.${encodeURIComponent(dostop.k)}`;
function vstopi(p){if(nalozi('skripta')!==p.s){shrani('stanje',null);shrani('kdo',null);kdo=null;cak={};shrani('cak',null)}dostop=p;shrani('dostop',p);shrani('skripta',p.s)}
function zakleni(t){odklenjen=false;document.title='Zasebna aplikacija';document.body.classList.add('zaklenjeno');$('vsebina').hidden=true;$('zaklep').hidden=false;$('zsp').textContent=t||''}
function odkleni(){odklenjen=true;document.title='Fiat';document.body.classList.remove('zaklenjeno');$('zaklep').hidden=true;$('povab').value='';$('vsebina').hidden=false;glava();datum();seznam();pokazi(pogled,false);if(!kdo)izbira();namesti();scrollTo(0,0)}

// ---- Usklajevanje z Google tabelo: vedno teče samo en zahtevek ----
let tece=false,poskus=0,ura=0,zadnjic=0;
const caka=()=>Object.keys(cak).length>0;
async function uskladi(){
 clearTimeout(ura);if(!dostop||tece)return;tece=true;
 const z=dostop,posl=JSON.parse(JSON.stringify(cak)),spremembe=Object.entries(posl).map(([k,d])=>{const i=k.lastIndexOf('-');return{p:k.slice(0,i),n:+k.slice(i+1),d}});
 let o=null;const prek=new AbortController(),rok=setTimeout(()=>prek.abort(),30000);
 try{const r=await fetch(`https://script.google.com/macros/s/${z.s}/exec`,{method:'POST',body:JSON.stringify({koda:z.k,spremembe}),credentials:'omit',referrerPolicy:'no-referrer',keepalive:document.hidden,signal:prek.signal});if(r.ok)o=await r.json()}catch{}
 clearTimeout(rok);tece=false;
 if(z!==dostop)return uskladi();   // medtem je prišlo drugo povabilo
 if(o?.ok&&sprejmi(o)){
  for(const k in posl){for(const id in posl[k])if(cak[k]?.[id]===posl[k][id])delete cak[k][id];if(cak[k]&&!Object.keys(cak[k]).length)delete cak[k]}
  shrani('cak',caka()?cak:null);shrani('stanje',{osebe:o.osebe,vnosi:o.vnosi});poskus=0;zadnjic=Date.now();
  odklenjen?prikazi():odkleni();
  if(spremembe.length)stanje(caka()?'Shranjujem …':'Shranjeno.');
  if(caka())uskladi();
  return}
 if(o?.napaka==='koda'){dostop=null;shrani('dostop',null);shrani('stanje',null);zakleni('To povabilo ne velja. Prosi za novo povezavo.');return}
 poskus++;
 if(!odklenjen)$('zsp').textContent=navigator.onLine===false?'Ni internetne povezave.':o?.ok?'V Google tabeli ni nobenega imena.':'Google skripta se ne odzove. Če aplikacijo šele postavljaš, preveri, da je pri skripti dostop nastavljen na »Anyone«.';
 else{if(caka())stanje('Brez povezave. Shranjeno je na tej napravi, v tabelo pošljem pozneje.');if(pogled==='sestre')sestre()}
 ura=setTimeout(uskladi,Math.min(300,5*2**Math.min(poskus,6))*1000)}
function spremeni(d){if(!kdo)return izbira();const k=key(kdo,dan);cak[k]={...cak[k],...d};shrani('cak',cak);stanje('Shranjujem …');osvezi();clearTimeout(ura);ura=setTimeout(uskladi,700)}

// ---- Namestitev na telefon ----
const samostojna=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),android=/Android/.test(navigator.userAgent);
const tuje=/FBAN|FBAV|FB_IAB|Instagram|Messenger|; wv\)/.test(navigator.userAgent);
let ponudba=null;
function namesti(){$('namesti').hidden=samostojna||!odklenjen||!!nalozi('brez-namestitve')||!(ponudba||ios||android||tuje);
 $('npo').textContent=tuje?'To je okno druge aplikacije, kjer namestitev ni mogoča. Kopiraj povabilo in ga prilepi v Chrome, na iPhonu v Safari.':ponudba?'Dobiš svojo ikono, aplikacija pa se odpre brez brskalnika.':ios?'Kopiraj povabilo, pritisni gumb za deljenje in izberi »Dodaj na domači zaslon« (Add to Home Screen). Ko aplikacijo prvič odpreš, vanjo prilepi povabilo.':'V meniju ⋮ izberi »Dodaj na začetni zaslon« in nato »Namesti«.';
 $('ngu').hidden=!ponudba&&!ios&&!tuje;$('ngu').textContent=ponudba?'Namesti':'Kopiraj povabilo'}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ponudba=e;namesti()});
addEventListener('appinstalled',()=>{ponudba=null;shrani('brez-namestitve',1);namesti()});
$('ngu').onclick=async()=>{if(ponudba){const p=ponudba;ponudba=null;await p.prompt();namesti()}else try{await navigator.clipboard.writeText(povezava());$('ngu').textContent='Kopirano'}catch{$('ngu').textContent='Ni uspelo'}};
$('nne').onclick=()=>{shrani('brez-namestitve',1);namesti()};

// ---- Gumbi ----
$('zaklep').onsubmit=ev=>{ev.preventDefault();const p=povabilo($('povab').value);if(!p){$('zsp').textContent='To ni celo povabilo. Kopiraj celotno povezavo in jo prilepi sem.';return}$('zsp').textContent='Odklepam …';vstopi(p);uskladi()};
$('sez').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if(!kdo)return izbira();const id=b.parentNode.dataset.id,e=get(kdo,dan);spremeni({[id]:b.classList.contains('nv')?(e.x.includes(id)?0:2):(e.y.includes(id)?0:1)})};
$('vse').onclick=()=>{if(!kdo)return izbira();const c=$('vse').dataset.all?0:1;spremeni(Object.fromEntries(dnevne(get(kdo,dan)).map(id=>[id,c])))};
$('nev').onclick=()=>{neMod=!neMod;$('nev').setAttribute('aria-pressed',neMod);$('nev').textContent=neMod?'Končano':'Nekaj ta dan ne velja (praznik, bolezen)';osvezi()};
$('prej').onclick=()=>naDan(dan-1);$('nasl').onclick=()=>naDan(dan+1);$('nazaj').onclick=()=>naDan(danes());
$('kdo').onclick=()=>{$('izbira').hidden?izbira():$('izbira').hidden=!!kdo};
$('imena').onclick=ev=>{const p=ev.target.closest('button')?.dataset.p;if(!p)return;kdo=p;shrani('kdo',p);$('izbira').hidden=true;stanje('');glava();seznam();if(pogled==='vsi')vsi()};
$('zakleni').onclick=()=>{const g=$('zakleni');if(!g.dataset.res){g.dataset.res=1;g.textContent=caka()?'Res? Nekaj kljukic še ni v tabeli in se izgubi. Pritisni še enkrat.':'Res? Za vstop boš spet potrebovala povabilo. Pritisni še enkrat.';return}
 for(const k of ['dostop','skripta','stanje','cak','kdo'])shrani(k,null);dostop=null;kdo=null;cak={};$('izbira').hidden=true;zakleni('Naprava je zaklenjena.')};
document.querySelector('nav').onclick=ev=>{const b=ev.target.closest('button');if(b)pokazi(b.dataset.v)};
$('osebe').onclick=ev=>{const b=ev.target.closest('.kol button');if(!b)return;const p=b.dataset.p,n=+b.dataset.n;izbran=izbran&&izbran.p===p&&izbran.n===n?null:{p,n};podrob()};
$('sezn').onclick=ev=>{const b=ev.target.closest('button');if(b){naDan(+b.dataset.n);pokazi('kljuke')}};

let zadnji=raw();
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(caka())uskladi();return}
 if(raw()!==zadnji){const b=dan===Math.min(N,Math.max(1,zadnji));zadnji=raw();if(b)naDan(danes())}
 if(odklenjen)prikazi();uskladi()});
addEventListener('online',uskladi);
addEventListener('hashchange',()=>izNaslova()&&location.reload());
setInterval(()=>{if(!document.hidden&&!poskus)uskladi()},60000);

// ---- Začetek ----
function izNaslova(){const p=povabilo(location.hash);if(!p)return false;vstopi(p);if(!/FBAN|FBAV|FB_IAB|Instagram|Messenger|; wv\)/.test(navigator.userAgent))history.replaceState(null,'',location.pathname+location.search);return true}
izNaslova();
if(dostop&&sprejmi(nalozi('stanje')))odkleni();else zakleni(dostop?'Odklepam …':'');
uskladi();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
