{
/*DATA*/
const {SEC,TOP,SECV,MX}=DATA;
const RN={E:'I',G:'II',L:'III',R:'IV',Q:'V'};
const GUEST='clat-board-v2';let LK=GUEST;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const url=id=>'https://www.youtube.com/watch?v='+id;
const ys=q=>'https://www.youtube.com/@OriginCLAT/search?query='+encodeURIComponent(q);
const dur=s=>s<120?'':s>=3600?Math.floor(s/3600)+'h '+String(Math.round(s%3600/60)).padStart(2,'0')+'m':Math.max(1,Math.round(s/60))+' min';
const code=id=>id.replace(/^GS/,'G').replace(/^(\D)(\d+)$/,'$1.$2');
const ALLV=[...new Set(TOP.flatMap(t=>t.v.map(v=>v[1])).concat(Object.values(SECV).flat().map(v=>v[1])))];
const load=k=>{try{const o=JSON.parse(localStorage.getItem(k));if(o&&o.done&&typeof o.done==='object')return{...o.done}}catch(e){}return{}};
let S={done:{}};
let hide=false,open=new Set();
const seen=id=>!!S.done['v:'+id];
const fin=t=>!!S.done[t.id];
const inSec=s=>TOP.filter(t=>t.s===s);
const app=document.getElementById('app'),qEl=document.getElementById('q');
const hl=(txt,q)=>{const e=esc(txt);if(!q)return e;const i=txt.toLowerCase().indexOf(q);return i<0?e:esc(txt.slice(0,i))+'<mark>'+esc(txt.slice(i,i+q.length))+'</mark>'+esc(txt.slice(i+q.length))};
const CHECK='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4L16 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PART={E:'Part I',G:'Part II',L:'Part III',R:'Part IV',Q:'Part V'};
// Topics store the day they were finished (days since 1970) so the stamp can carry a date; old ticks are just `true`.
const today=()=>Math.floor((Date.now()+5.5*3600e3)/864e5);
const stampDate=v=>typeof v==='number'?new Date(v*864e5).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).toUpperCase():'CLAT 2028';
let justStamped=null;
const lec=([n,id,sec,ch],q,first)=>`<li class="lec ${seen(id)?'seen':''}"><button class="chk ring" data-v="${id}" aria-pressed="${seen(id)}" aria-label="Watched: ${esc(n)}"><span>${CHECK}</span></button><a href="${url(id)}" target="_blank" rel="noopener" data-ch="${esc(ch||'')}"><span class="lt">${hl(n,q)}</span>${sec<120?'<span class="tag">1-min short</span>':''}<span class="dur">${dur(sec)}</span></a>${first||ch?`<div class="by">${first?'<span class="core">Start here</span>':''}${first&&ch?' · ':''}${ch?esc(ch):''}</div>`:''}</li>`;
const metaOf=t=>{const w=t.v.filter(v=>seen(v[1])).length,tot=t.v.reduce((a,v)=>a+v[2],0);return `<span>${w} of ${t.v.length} lectures</span><span>${dur(tot)}</span>`};
const match=(t,q)=>!q||(t.t+' '+t.sub.join(' ')+' '+t.v.map(v=>v[0]).join(' ')).toLowerCase().includes(q);
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
function render(){
  for(const d of app.querySelectorAll('details[open]'))open.add(d.dataset.id);
  const nt=TOP.filter(fin).length,nv=ALLV.filter(seen).length;
  drawScore();
  drawPace();
  drawStanding(false);
  document.getElementById('tot').innerHTML=`<b>${nt} of ${TOP.length}</b> topics finished and <b>${nv} of ${ALLV.length}</b> lectures watched.`;
  const q=qEl.value.trim().toLowerCase();
  app.innerHTML=Object.keys(SEC).map(s=>{
    const l=inSec(s).filter(t=>(!hide||!fin(t))&&match(t,q));
    if(!l.length)return'';
    return`<section class="part" id="sec-${s}"><div class="phero"><div class="phimg" style="background-image:url(img/part-${s.toLowerCase()}.webp)" aria-hidden="true"></div><div class="phtext"><div class="phead"><span class="rn">${PART[s]}</span><h2>${esc(SEC[s][0])}</h2><span class="ct">${inSec(s).filter(fin).length} of ${plural(inSec(s).length,'topic')} done</span></div><p class="pmeta">${esc(SEC[s][1].replace(/ · /g,', '))}</p></div></div>
    ${l.map(t=>`<div class="topic ${fin(t)?'done':''} ${justStamped===t.id?'shake':''}"><button class="chk box" data-t="${t.id}" aria-pressed="${fin(t)}" aria-label="Finished: ${esc(t.t)}"><span>${CHECK}</span></button>
    <details data-id="${t.id}" ${open.has(t.id)||q?'open':''}><summary><span class="code">${code(t.id)}</span><span class="name">${hl(t.t,q)}</span>${fin(t)?`<span class="stamp ${justStamped===t.id?'thump':''}" aria-hidden="true"><b>DONE</b><i>${stampDate(S.done[t.id])}</i></span>`:''}<span class="meta">${metaOf(t)}</span></summary>
    <div class="body"><div class="covers"><div class="field">Covers</div><ul>${t.sub.map(x=>`<li>${hl(x,q)}</li>`).join('')}</ul></div>
    <div class="lects"><div class="field">Lectures</div><ol>${t.v.map((v,i)=>lec(v,q,i===0)).join('')}</ol><a class="more" href="${ys(t.q.replace(/^CLAT /,''))}" target="_blank" rel="noopener">Search Origin CLAT for “${esc(t.q.replace(/^CLAT /,''))}”</a></div></div></details></div>`).join('')}
    ${q||hide?'':`<div class="whole"><div class="field">Lectures covering the whole part</div><ol class="lects">${SECV[s].map(v=>lec(v,'')).join('')}</ol></div>`}</section>`}).join('')||`<p class="empty">Nothing matches “${esc(qEl.value)}”. Try a shorter word.</p>`;
  justStamped=null;
  if(window.__mxRefresh)__mxRefresh();
}
let remote=null,saving=false,dirty=false,tm;
const $=id=>document.getElementById(id);
const syncEl=$('sync');
const setSync=k=>syncEl.textContent={offline:'You’re offline. Your marks are saved on this device and will sync when you’re back online.',ok:'Your marks are saved to your account, so every device you sign in on shows the same progress.',claude:'Your marks are saved to your Claude account, so your phone and laptop show the same progress.',local:'Ticks are saved in this browser on this device.',err:'Couldn’t reach your account just now. Your marks are kept on this device and will save when the connection is back.',slow:'Connecting to your account…'}[k];
function persist(){try{localStorage.setItem(LK,JSON.stringify(S))}catch(e){}dirty=true;clearTimeout(tm);tm=setTimeout(flush,600);drawStanding(true)}

// ---- advocate ranks ----
const RANKS=[{key:'intern',name:'Law Intern',min:0},{key:'junior',name:'Junior Advocate',min:150},{key:'senior',name:'Senior Advocate',min:400},{key:'judge',name:'Judge',min:700}];
const EMBLEM={
  intern:'<path d="M32 74q14-6 28 0q14-6 28 0V52q-14-6-28 0q-14-6-28 0z"/><path d="M60 52v22"/><path d="M60 28l-6 12 6 7 6-7z"/><path d="M60 36v8"/>',
  junior:'<path d="M46 36q14 9 28 0"/><path d="M36 46l10-10 14 14 14-14 10 10"/><path d="M55 50v26h5V50M60 50v26h5V50"/>',
  senior:'<path d="M60 22l1.8 4 4.2.4-3.2 2.8 1 4.2L60 31l-3.8 2.4 1-4.2-3.2-2.8 4.2-.4z"/><path d="M50 40l10 6 10-6 12 8 6 30H32l6-30z"/><path d="M57 46v14M63 46v14"/><path d="M44 54l-4 24M76 54l4 24"/>',
  judge:'<path d="M60 30v48M48 80h24M36 40h48"/><circle cx="60" cy="29" r="2"/><path d="M36 40l-8 18M36 40l8 18M84 40l-8 18M84 40l8 18"/><path d="M27 58q9 8 18 0M75 58q9 8 18 0"/>'};
const DOTS=Array.from({length:40},(_,i)=>{const a=i/40*Math.PI*2;return `<circle cx="${(60+46.5*Math.cos(a)).toFixed(2)}" cy="${(60+46.5*Math.sin(a)).toFixed(2)}" r="0.9" fill="currentColor" stroke="none"/>`}).join('');
function seal(key,sw=2.2){
  let rings='<circle cx="60" cy="60" r="56"/>';
  if(key!=='intern')rings+='<circle cx="60" cy="60" r="51" stroke-width="1"/>';
  if(key==='senior')rings+='<circle cx="60" cy="60" r="46" stroke-width="1.2" stroke-dasharray="0.1 4.2"/>';
  if(key==='judge')rings+=DOTS+'<circle cx="60" cy="60" r="42" stroke-width="1"/>';
  return `<svg class="seal" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${rings}<g>${EMBLEM[key]}</g></svg>`;
}
const casePoints=d=>Object.keys(d||{}).reduce((p,k)=>p+(k.startsWith('v:')?2:k.startsWith('m:')?3:10),0);
const rankFor=p=>{let r=RANKS[0];for(const x of RANKS)if(p>=x.min)r=x;return r};
const rankTag=p=>{const r=rankFor(p||0),t=document.createElement('span');t.className='rtag rk-'+r.key;t.innerHTML=seal(r.key,5)+esc(r.name);return t};
let shownRank=null,topRank=-1,promoT=0;
function drawStanding(acted){
  const box=$('standing');if(!box||remote?.kind!=='ok'){if(box)box.hidden=true;return}
  const p=casePoints(S.done),r=rankFor(p),i=RANKS.indexOf(r),next=RANKS[i+1];
  box.hidden=false;
  // A promotion note appears only the first time a rank is reached, and only from the student's own action.
  const promoted=acted&&topRank>=0&&i>topRank;
  const nx=$('snext');
  if(shownRank!==r){box.className='standing rk-'+r.key+(promoted?' up':'');$('sseal').innerHTML=seal(r.key);$('sname').textContent=r.name;if(!promoted){clearTimeout(promoT);nx.classList.remove('promo')}}
  shownRank=r;topRank=Math.max(topRank,i);
  $('spts').textContent=plural(p,'case point');
  $('sbar').style.width=(next?Math.min(100,(p-r.min)/(next.min-r.min)*100):100)+'%';
  const rest=next?`${next.min-p} more to ${next.name}`:'The highest rank on the board';
  if(promoted){clearTimeout(promoT);nx.classList.add('promo');nx.textContent=`Promoted to ${r.name}.`;promoT=setTimeout(()=>{nx.classList.remove('promo');nx.textContent=rest},5000)}
  else if(!nx.classList.contains('promo'))nx.textContent=rest;
}


let offlineStart=false;
addEventListener('online',async()=>{
  if(offlineStart){offlineStart=false;try{await api('me')}catch(e){if(e.status===401)return signedOut('Your session ended. Sign in again.')}chat.poll(true)}
  flush();
});
addEventListener('offline',()=>{if(remote)setSync('offline')});
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('/sw.js').catch(()=>{});
// ---- install as an app ----
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(!standalone())$('install').hidden=false});
addEventListener('appinstalled',()=>{installEvt=null;$('install').hidden=true});
if(isIOS&&!standalone())$('install').hidden=false;
$('install').addEventListener('click',async()=>{
  if(installEvt){installEvt.prompt();const r=await installEvt.userChoice;if(r.outcome==='accepted')$('install').hidden=true;installEvt=null;return}
  $('ioshint').hidden=!$('ioshint').hidden;
});
$('iosclose').addEventListener('click',()=>{$('ioshint').hidden=true});
async function flush(){if(!remote||saving||!dirty)return;if(!navigator.onLine){setSync('offline');return}saving=true;dirty=false;try{await remote({...S.done});setSync(remote.kind)}catch(e){if(e.status===401){signedOut('You were signed out. Sign in again to keep saving your progress.');return}setSync('err');dirty=true}saving=false;if(dirty)tm=setTimeout(flush,3000)}
app.addEventListener('click',e=>{const b=e.target.closest('.chk');if(!b)return;const k=b.dataset.t||'v:'+b.dataset.v,d={...S.done};if(d[k])delete d[k];else{d[k]=b.dataset.t?today():true;if(b.dataset.t)justStamped=k}S={done:d};persist();render();
  const again=app.querySelector(b.dataset.t?`.box[data-t="${b.dataset.t}"]`:`.ring[data-v="${b.dataset.v}"]`);if(again)again.focus()});
app.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'&&!e.target.open)open.delete(e.target.dataset.id)},true);
qEl.addEventListener('input',render);
$('hide').addEventListener('change',e=>{hide=e.target.checked;render()});

// ---- accounts ----
async function api(path,method='GET',body){
  const r=await fetch('/api/'+path,{method,credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw Object.assign(new Error(j.error||'Couldn’t reach the server. Check your connection and try again.'),{status:r.status,pending:!!j.pending});
  return j;
}
function setCase(who){
  const h=$('case');h.textContent='';
  h.append((who?who.charAt(0).toUpperCase()+who.slice(1):'You')+' ');
  const v=document.createElement('span');v.className='v';v.textContent='v.';h.append(v,' CLAT 2028');
}
// CLAT is usually held on the first Sunday of December; the 2028 date isn't announced yet.
const EXAM=Date.UTC(2027,11,5)-5.5*3600e3;
function drawDue(){
  const d=Math.ceil((EXAM-Date.now())/864e5);
  $('due').hidden=d<1;if(d<1)return;
  $('days').textContent=d===1?'1 day to go':d+' days to go';
  $('duetxt').textContent='Exam expected Sunday 5 December 2027 (date not announced yet)';
}
// An installed app or a tab left open is never reloaded, so recount on return and every minute (it turns over at midnight).
setInterval(drawDue,60e3);
for(const ev of ['visibilitychange','focus','pageshow'])addEventListener(ev,()=>{if(!document.hidden){drawDue();drawPace()}});
function showBoard(who){
  $('auth').hidden=true;$('board').hidden=false;$('facts').hidden=true;$('explore').hidden=true;document.body.classList.add('in');setCase(who);drawDue();
  $('tabs').hidden=!who;if(!who)showTab('syl');
  $('acct').hidden=!who;if(who){game.me=who;$('who').textContent='Signed in as ';const b=document.createElement('b');b.textContent=who;$('who').append(b)}
  render();
}
async function startUser(user){
  LK='clat-board-v3:'+user;S={done:load(LK)};remote=d=>api('progress','PUT',{done:d});remote.kind='ok';
  showBoard(user);setSync('slow');
  try{
    const r=await api('progress');
    if(r.done){if(!dirty){S={done:r.done};try{localStorage.setItem(LK,JSON.stringify(S))}catch(e){}render()}}
    else{const g=load(GUEST);const merged={...g,...S.done};if(Object.keys(merged).length){S={done:merged};persist();render()}}
    setSync('ok');
  }catch(e){if(e.status===401)return signedOut('Your session ended. Sign in again.');setSync('err')}
  shownRank=null;topRank=-1;drawStanding(false);
  try{localStorage.setItem('clat-last-user',user)}catch(e){}
  $('delacct').hidden=false;
  chat.poll(true);
}
// ---- sign-in: Google only; new students choose a public username ----
const SIGNIN={unavailable:'Google sign-in isn’t set up on this site yet. Try again later.',busy:'Too many sign-in attempts from here. Wait a few minutes and try again.',cancelled:'Google sign-in was cancelled. Try again whenever you’re ready.',expired:'That sign-in took too long. Continue with Google again.',unverified:'That Google account’s email isn’t verified. Verify it with Google, or use a different account.',error:'Google sign-in didn’t work. Try again.'};
function signedOut(msg){
  remote=null;clearTimeout(tm);dirty=false;saving=false;
  $('board').hidden=true;$('acct').hidden=true;$('auth').hidden=false;$('facts').hidden=false;$('explore').hidden=false;document.body.classList.remove('in');setCase(null);drawDue();landing.run();
  $('standing').hidden=true;shownRank=null;topRank=-1;
  showTab('syl');chat.msgs=[];chat.seen=null;chat.drawnMax=0;clearTimeout(chat.timer);$('msgs').textContent='';$('newc').hidden=true;
  $('gstep').hidden=false;$('pick').hidden=true;$('aerr').textContent=msg||'';$('delacct').hidden=true;
}
function showPick(){
  remote=null;$('board').hidden=true;$('acct').hidden=true;$('auth').hidden=false;$('facts').hidden=true;
  $('gstep').hidden=true;$('pick').hidden=false;$('perr').textContent='';$('un').focus();
}
$('pick').addEventListener('submit',async e=>{
  e.preventDefault();
  const username=$('un').value.trim(),err=$('perr');err.textContent='';
  if(!/^[A-Za-z0-9_.-]{3,32}$/.test(username)){err.textContent='Usernames are 3–32 characters: letters, numbers, dot, dash or underscore.';return}
  const b=$('psub');b.disabled=true;
  try{const r=await api('google-finish','POST',{action:'new',username});await startUser(r.user)}
  catch(x){if(x.status===401&&/timed out/.test(x.message)){signedOut(x.message);return}err.textContent=x.message}
  finally{b.disabled=false}
});
$('delacct').addEventListener('click',async()=>{
  const me=$('who').querySelector('b')?.textContent||'';
  const typed=prompt(`This deletes your account, all your progress, your rank and your study room messages for good.\n\nType your username (${me}) to confirm:`);
  if(typed===null)return;
  try{await api('account','POST',{action:'delete',confirm:typed});
    try{localStorage.removeItem(LK);localStorage.removeItem('clat-last-user')}catch(e){}
    LK=GUEST;S={done:{}};signedOut('Your account has been deleted.')}
  catch(x){alert(x.message)}
});
$('logout').addEventListener('click',async()=>{
  await flush();
  try{await api('logout','POST',{})}catch(e){}
  try{localStorage.removeItem(LK);localStorage.removeItem('clat-last-user')}catch(e){} // don't leave this account's ticks on a shared device
  LK=GUEST;S={done:{}};signedOut('You’re signed out.');
});

// ---- score rings ----
// ---- pace planner ----
// Hours left = the "start here" (first) lecture of every unfinished topic, at the chosen speed and hours a day.
// The two choices are device preferences, so they stay in this browser; the server only stores progress.
const HRS=[0.5,1,1.5,2,3,4],SPD=[1,1.25,1.5,2],PK='clat-pace';
const PACE=(()=>{try{const p=JSON.parse(localStorage.getItem(PK))||{};return{h:HRS.includes(p.h)?p.h:1.5,x:SPD.includes(p.x)?p.x:1}}catch(e){return{h:1.5,x:1}}})();
const hm=s=>{const m=Math.round(s/60);return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' m':m+' min'};
let paceBuilt=false,paceShown=null;
function drawPace(){
  const el=$('pace');if(!el)return;
  if(!paceBuilt){
    const chips=(name,list,cur,fmt)=>list.map((v,i)=>`<input type="radio" name="${name}" id="${name}${i}" value="${v}" ${cur===v?'checked':''}><label for="${name}${i}">${fmt(v)}</label>`).join('');
    el.innerHTML=`<div class="pacetop"><div><p class="field">Your pace</p><p class="pleft"><b id="phl" aria-live="polite"></b> <span>left to watch</span></p></div><p class="pfin" id="pfin"></p></div>
    <div class="pmeter" aria-hidden="true"><i id="pbar"></i></div><p class="pmlab"><span id="pdone"></span><span id="ptot"></span></p>
    <div class="pctrl"><fieldset><legend>I can study, per day</legend><div class="chips">${chips('ph',HRS,PACE.h,v=>v<1?'½ h':v+' h')}</div></fieldset>
    <fieldset><legend>I watch lectures at</legend><div class="chips">${chips('px',SPD,PACE.x,v=>v+'×')}</div></fieldset></div>
    <p class="pnote">Counts the lecture marked <span class="core">Start here</span> in each topic you haven’t finished. The other lectures are extra.</p>`;
    el.addEventListener('change',e=>{const v=Number(e.target.value);if(e.target.name==='ph')PACE.h=v;else if(e.target.name==='px')PACE.x=v;else return;try{localStorage.setItem(PK,JSON.stringify(PACE))}catch(err){}drawPace()});
    paceBuilt=true;
  }
  const all=TOP.reduce((a,t)=>a+t.v[0][2],0),left=TOP.reduce((a,t)=>a+(fin(t)||seen(t.v[0][1])?0:t.v[0][2]),0);
  const real=left/PACE.x,days=Math.ceil(real/3600/PACE.h);
  const end=new Date();end.setHours(0,0,0,0);end.setDate(end.getDate()+days);
  const wk=Math.floor((EXAM-end)/864e5/7);
  $('pfin').innerHTML=left===0?'Every topic is done. Spend the time left on past papers and revision.'
    :`At ${PACE.h} h a day${PACE.x>1?` at ${PACE.x}× speed`:''}, you’ll finish by <mark>${end.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'long',year:'numeric'})}</mark>. `+(wk>=1?`That leaves about ${plural(wk,'week')} for revision and mocks before CLAT.`:'<b class="late">That’s too close to CLAT. Add more time a day.</b>');
  const p=100-left/all*100;
  requestAnimationFrame(()=>{$('pbar').style.width=p.toFixed(1)+'%'});
  $('pdone').textContent=`${Math.round(p)}% of the start-here lectures watched`;
  $('ptot').textContent=`${hm(all)} in all at 1× speed`;
  const from=paceShown==null?real:paceShown;paceShown=real;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||from===real){$('phl').textContent=hm(real);return}
  const t0=performance.now(),step=t=>{const k=Math.min(1,(t-t0)/650),e=1-(1-k)**3;$('phl').textContent=hm(from+(real-from)*e);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step);
}
const SHORT={E:'English',G:'GK',L:'Legal',R:'Logical',Q:'Quant'};
const ringSvg=(size,w)=>{const r=(size-w)/2;return `<svg class="ringv" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle class="trk" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke-width="${w}"/><circle class="val" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke-width="${w}" pathLength="100" stroke-dasharray="0 100"/></svg>`};
let scoreBuilt=false;
function drawScore(){
  const el=$('score');
  if(!scoreBuilt){
    el.innerHTML=`<div class="big">${ringSvg(168,14)}<div class="pct"><b id="pall">0%</b><span>of the syllabus</span></div></div>
    <ul class="parts">${Object.keys(SEC).map((s,i)=>`<li><a href="#sec-${s}"><span class="pimg" style="background-image:url(img/part-${s.toLowerCase()}.webp)"></span><span class="pno">0${i+1}</span><span class="lbl">${SHORT[s]||esc(SEC[s][0])}</span><span class="pbar"><i data-b="${s}"></i></span><span class="prow"><span class="sub" data-n="${s}"></span><b data-p="${s}">0%</b></span></a></li>`).join('')}</ul>`;
    scoreBuilt=true;
  }
  const pct=(a,b)=>b?Math.round(a/b*100):0;
  const set=(ring,p)=>{ring.setAttribute('stroke-dasharray',`${p} 100`);ring.style.opacity=p?1:0};
  const all=pct(TOP.filter(fin).length,TOP.length);
  // Draw on the next frame so the rings sweep up from zero the first time, and on every change after.
  requestAnimationFrame(()=>{
    set(el.querySelector('.big .val'),all);$('pall').textContent=all+'%';
    for(const s of Object.keys(SEC)){const ts=inSec(s),d=ts.filter(fin).length,p=pct(d,ts.length);
      el.querySelector(`[data-b="${s}"]`).style.width=p+'%';el.querySelector(`[data-p="${s}"]`).textContent=p+'%';
      el.querySelector(`[data-n="${s}"]`).textContent=`${d} of ${ts.length}`;}
    el.querySelector('.big').setAttribute('aria-label',`${all}% of the syllabus done`);
  });
}

// ---- tabs ----
let tab='syl';
function showTab(t){
  tab=t;
  for(const b of document.querySelectorAll('#tabs [role=tab]')){const on=b.dataset.tab===t;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;$('p-'+b.dataset.tab).hidden=!on}
  if(t==='chat'){$('newc').hidden=true;chat.poll(true)}
  if(t==='lb')loadBoard();
  if(t==='mx')mx.open();
  if(t==='gm')game.open();else game.leave();
}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[role=tab]');if(b)showTab(b.dataset.tab)});
$('tabs').addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k)return;const bs=[...document.querySelectorAll('#tabs [role=tab]')];const i=(bs.findIndex(b=>b.dataset.tab===tab)+k+bs.length)%bs.length;showTab(bs[i].dataset.tab);bs[i].focus()});

/*GAMES*/

// ---- legal maxims: a 3D flashcard deck ----
const mx={cat:'all',queue:[],review:false,busy:false,last:null,built:false,
  card:id=>MX.cards.find(c=>c[0]===id),
  known:id=>!!S.done['m:'+id],
  pool(){return MX.cards.filter(c=>this.cat==='all'||c[1]===this.cat)},
  build(){
    const ids=this.pool().filter(c=>this.review||!this.known(c[0])).map(c=>c[0]);
    for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
    this.queue=ids;this.last=null;
  },
  open(){if(!this.built){this.build();this.built=true}this.draw(false)},
  progress(){
    const k=MX.cards.filter(c=>this.known(c[0])).length;
    $('mxknown').textContent=k;$('mxtotal').textContent=MX.cards.length;$('mxbar').style.width=(k/MX.cards.length*100)+'%';
    const counts={};for(const c of MX.cards)counts[c[1]]=(counts[c[1]]||0)+1;
    $('mxchips').innerHTML=[['all','All',MX.cards.length],...Object.entries(MX.cats).map(([k,v])=>[k,v,counts[k]||0])].map(([k,v,n])=>`<button type="button" data-cat="${k}" aria-pressed="${this.cat===k}">${esc(v)}<span>${n}</span></button>`).join('');
  },
  face(c,side){
    const cat=esc(MX.cats[c[1]]);
    return side==='front'
      ?`<div class="face front"><span class="ctag">${cat}</span><h3>${esc(c[2])}</h3><p class="lit">“${esc(c[3])}”</p><p class="hint">Tap to see the meaning</p></div>`
      :`<div class="face back"><span class="ctag">${esc(c[2])}</span><p class="mean">${esc(c[4])}</p><p class="lbl">Example</p><p class="ex">${esc(c[5])}</p>${c[6]?`<p class="lbl">Where it shows up</p><p class="src">${esc(c[6])}</p>`:''}<p class="hint2">Tap to flip back</p></div>`;
  },
  draw(enter){
    this.progress();
    const st=$('stage'),q=this.queue;
    const off=!q.length;
    for(const id of ['mxrev','mxflip','mxknow'])$(id).disabled=off;
    if(off){
      const all=this.pool(),left=all.filter(c=>!this.known(c[0])).length,name=this.cat==='all'?'every card':'every '+MX.cats[this.cat]+' card';
      st.innerHTML=`<div class="mxdone"><h3>${left?'Round complete':'You know '+esc(name)+'!'}</h3><p>${left?`${left} card${left===1?'':'s'} still marked to revise.`:'Run through them again to keep them fresh before the exam.'}</p><button class="btn" type="button" id="mxagain">${left?'Start the next round':'Review them again'}</button></div>`;
      $('mxagain').onclick=()=>{this.review=!left;this.build();this.draw(true)};
      return;
    }
    const jit=[0,2.2,-1.8,1.4];
    const behind=q.slice(1,4).map((_,i)=>`<div class="fcw behind" aria-hidden="true"><div class="fc" style="transform:translate3d(${(i+1)*7}px,${(i+1)*7}px,${-(i+1)*34}px) rotateZ(${jit[i+1]*1.6}deg)"><div class="face blank"></div></div></div>`).reverse().join('');
    const c=this.card(q[0]);
    st.innerHTML=behind+`<div class="fcw ${enter?'enter':''}" id="fcw"><div class="fc" id="fc" tabindex="0" role="button" aria-label="${esc(c[2])}. Press space to flip, 1 to revise again, 2 if you know it.">${this.face(c,'front')}${this.face(c,'back')}</div><span class="mstamp" id="mstamp">KNOWN</span></div>`;
    this.wire();
  },
  flip(){const fc=$('fc');if(!fc||this.busy)return;fc.classList.toggle('flipped');const c=this.card(this.queue[0]);$('mxread').textContent=fc.classList.contains('flipped')?c[2]+': '+c[4]+' Example: '+c[5]:c[2]},
  decide(action){
    if(this.busy||!this.queue.length)return;
    this.busy=true;
    const id=this.queue[0],c=this.card(id),w=$('fcw'),stamp=$('mstamp'),was=this.known(id);
    if(action==='know'){if(!was){const d={...S.done};d['m:'+id]=true;S={done:d};persist()}}
    stamp.textContent=action==='know'?'KNOWN':'AGAIN';stamp.classList.toggle('rev',action!=='know');
    w.classList.add('stamped');
    const dir=action==='know'?1:-1,cur=w.style.transform||'';
    setTimeout(()=>{
      w.style.transition='transform .45s cubic-bezier(.4,0,.6,1), opacity .45s';
      w.style.transform=`translate3d(${dir*130}%, -30px, 80px) rotateZ(${dir*16}deg) rotateY(${dir*28}deg)`;w.style.opacity='0';
      setTimeout(()=>{
        this.queue.shift();
        let at=-1;
        if(action!=='know'){at=Math.min(4,this.queue.length);this.queue.splice(at,0,id)}
        this.last={id,action,was,at};
        const k=MX.cards.filter(x=>this.known(x[0])).length;
        $('mxsay').textContent=action==='know'?`${c[2]} marked as known. ${k} of ${MX.cards.length} known.`:`${c[2]} will come back in a few cards.`;
        $('mxundo').hidden=false;
        this.busy=false;this.draw(true);
        $('fc')?.focus({preventScroll:true});
      },reduced()?0:430);
    },reduced()?0:240);
  },
  undo(){
    const l=this.last;if(!l||this.busy)return;
    if(l.at>=0)this.queue.splice(l.at,1);
    this.queue.unshift(l.id);
    if(l.action==='know'&&!l.was){const d={...S.done};delete d['m:'+l.id];S={done:d};persist()}
    this.last=null;$('mxundo').hidden=true;$('mxsay').textContent='Undone.';this.draw(true);$('fc')?.focus({preventScroll:true});
  },
  wire(){
    const w=$('fcw'),fc=$('fc'),stamp=$('mstamp'),st=$('stage');
    let x0=0,y0=0,dx=0,drag=false,down=false;
    const tilt=e=>{ // a gentle 3D tilt that follows the pointer while it hovers the card
      if(down||this.busy||e.pointerType!=='mouse')return;
      const r=st.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;
      w.style.transition='transform .15s';w.style.transform=`rotateY(${-9+px*16}deg) rotateX(${5-py*10}deg)`;
    };
    st.onpointermove=tilt;st.onpointerleave=()=>{if(!down&&!this.busy){w.style.transition='transform .4s';w.style.transform=''}};
    fc.onpointerdown=e=>{if(this.busy)return;down=true;drag=false;x0=e.clientX;y0=e.clientY;dx=0;fc.setPointerCapture(e.pointerId);w.style.transition='none'};
    fc.onpointermove=e=>{
      if(!down)return;dx=e.clientX-x0;const dy=e.clientY-y0;
      if(!drag&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy))drag=true;
      if(!drag)return;
      w.style.transform=`translate3d(${dx}px,${Math.abs(dx)*-.08}px,${Math.min(60,Math.abs(dx)*.3)}px) rotateX(5deg) rotateZ(${dx/18}deg) rotateY(${-9+dx/9}deg)`;
      const a=Math.min(1,Math.abs(dx)/120);stamp.textContent=dx>0?'KNOWN':'AGAIN';stamp.classList.toggle('rev',dx<0);stamp.style.opacity=a*.9;
    };
    const up=()=>{
      if(!down)return;down=false;stamp.style.opacity='';
      if(!drag){this.flip();return}
      if(Math.abs(dx)>110){this.decide(dx>0?'know':'rev');return}
      w.style.transition='transform .4s cubic-bezier(.3,1.4,.5,1)';w.style.transform='';
    };
    fc.onpointerup=up;fc.onpointercancel=up;
    fc.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();this.flip()}};
  },
};
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
$('mxchips').addEventListener('click',e=>{const b=e.target.closest('button[data-cat]');if(!b||mx.busy)return;mx.cat=b.dataset.cat;mx.review=false;mx.build();mx.draw(true)});
$('mxrev').onclick=()=>mx.decide('rev');$('mxknow').onclick=()=>mx.decide('know');$('mxflip').onclick=()=>mx.flip();$('mxundo').onclick=()=>mx.undo();
document.addEventListener('keydown',e=>{
  if(tab!=='mx'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,#tabs,.chips,dialog'))return;
  if(e.key==='1'||e.key==='ArrowLeft'){e.preventDefault();mx.decide('rev')}
  else if(e.key==='2'||e.key==='ArrowRight'){e.preventDefault();mx.decide('know')}
  else if((e.key===' '||e.key==='Enter')&&!e.target.closest('button,a,#fc')){e.preventDefault();mx.flip()}
});
// progress changes from another device keep the deck honest
window.__mxRefresh=()=>{if(tab!=='mx'||!mx.built||mx.busy)return;const top=mx.queue[0];if(!mx.review)mx.queue=mx.queue.filter(id=>!mx.known(id));if(mx.queue[0]!==top)mx.draw(false);else mx.progress()};

// ---- study room ----
const fmtTime=ts=>new Date(ts).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
const dayOf=ts=>{const d=new Date(ts),n=new Date(),y=new Date(Date.now()-864e5);const same=(a,b)=>a.toDateString()===b.toDateString();return same(d,n)?'Today':same(d,y)?'Yesterday':d.toLocaleDateString([], {day:'numeric',month:'long'})};
const chat={msgs:[],seen:null,me:'',admin:false,timer:null,busy:false,
  async poll(now){
    clearTimeout(this.timer);
    if(remote?.kind!=='ok'||$('board').hidden)return;
    if(!now&&document.hidden){this.timer=setTimeout(()=>this.poll(),30000);return}
    if(!this.busy){this.busy=true;try{const r=await api('chat');this.me=r.me;this.admin=r.admin;this.pts=r.pts||{};this.update(r.msgs);this.drawMuted(r.muted);if(tab==='chat'&&$('cerr').textContent.startsWith('Couldn’t load'))$('cerr').textContent=''}
      catch(e){if(e.status===401)return signedOut('Your session ended. Sign in again.');if(tab==='chat')$('cerr').textContent='Couldn’t load new messages. Retrying…'}
      this.busy=false}
    this.timer=setTimeout(()=>this.poll(),tab==='chat'?8000:60000);
  },
  update(msgs){
    const last=msgs.length?msgs[msgs.length-1].id:0;
    // The first load after sign-in only sets the starting point; after that, count what others posted while you were away.
    if(this.seen===null||tab==='chat')this.seen=last;
    else{const fresh=msgs.filter(m=>m.id>this.seen&&m.u!==this.me).length;if(fresh){$('newc').textContent=fresh>9?'9+':fresh;$('newc').hidden=false}}
    const sig=l=>l.map(m=>m.id+':'+(m.reports||0)+(m.hidden?'h':'')).join();
    const same=sig(msgs)===sig(this.msgs);
    this.msgs=msgs;if(!same)this.draw();
  },
  draw(){
    const box=$('msgs'),atEnd=box.scrollHeight-box.scrollTop-box.clientHeight<80;
    box.textContent='';
    if(!this.msgs.length){const li=document.createElement('li');li.className='roomempty';li.textContent='No messages yet. Say hello and tell everyone what you’re studying today.';box.append(li)}
    let day='';const prevMax=this.drawnMax||0;this.drawnMax=this.msgs.reduce((a,m)=>Math.max(a,m.id),prevMax);
    for(const m of this.msgs){
      const d=dayOf(m.ts);if(d!==day){day=d;const s=document.createElement('li');s.className='day';s.textContent=d;box.append(s)}
      const li=document.createElement('li');li.className='msg'+(m.u===this.me?' me':'')+(prevMax&&m.id>prevMax?' fresh':'');
      const h=document.createElement('div');h.className='mh';
      const u=document.createElement('span');u.className='mu';u.textContent=m.u===this.me?'You':m.u;
      const t=document.createElement('time');t.className='mt';t.dateTime=new Date(m.ts).toISOString();t.textContent=fmtTime(m.ts);
      h.append(u,rankTag(m.u===this.me?casePoints(S.done):this.pts[m.u]),t);
      const acts=document.createElement('span');acts.className='acts';
      if(this.admin&&m.reports){li.classList.add('reported');const f=document.createElement('span');f.className='flag';f.textContent=m.reports===1?'Reported once':`Reported ${m.reports} times`;h.append(f);acts.append(this.btn('Keep','dismiss',m))}
      if(m.u===this.me||this.admin)acts.append(this.btn('Delete','delete',m));
      if(this.admin&&m.u!==this.me)acts.append(this.btn('Mute '+m.u,'mute',m));
      if(!this.admin&&m.u!==this.me)acts.append(this.btn('Report','report',m));
      if(acts.childNodes.length)h.append(acts);
      const x=document.createElement('p');x.className='mx';x.textContent=m.t;
      li.append(h,x);box.append(li);
    }
    if(atEnd||this.justSent){box.scrollTop=box.scrollHeight;this.justSent=false}
  },
  drawMuted(list){
    const box=$('mutedbox');if(!this.admin||!list||!list.length){box.hidden=true;return}
    box.hidden=false;const l=$('mutedlist');l.textContent='';
    for(const u of list){const b=document.createElement('button');b.type='button';b.textContent='Unmute '+u;
      b.onclick=async()=>{try{await api('chat','POST',{action:'unmute',user:u});this.poll(true)}catch(e){$('cerr').textContent=e.message}};l.append(b)}
  },
  btn(label,action,m){const b=document.createElement('button');b.type='button';b.textContent=label;
    b.addEventListener('click',async()=>{
      if(action==='mute'&&!confirm(`Mute ${m.u}? They won’t be able to post, and their messages will be removed.`))return;
      if(action==='delete'&&!confirm('Delete this message?'))return;
      try{await api('chat','POST',{action,id:m.id});if(action==='report')$('cerr').textContent='Reported. It’s hidden for you, and the admin will review it.';this.poll(true)}catch(e){$('cerr').textContent=e.message}});
    return b}
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tab==='chat')chat.poll(true)});
const ct=$('ct');
if(matchMedia('(max-width: 640px)').matches)ct.placeholder='Ask a doubt…';
const fitCt=()=>{ct.style.height='auto';ct.style.height=Math.min(ct.scrollHeight+3,160)+'px';$('ccount').textContent=ct.value.length>400?`${500-ct.value.length} characters left`:''};
ct.addEventListener('input',fitCt);
ct.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('chatf').requestSubmit()}});
$('chatf').addEventListener('submit',async e=>{
  e.preventDefault();const text=ct.value.trim();if(!text)return;
  const b=$('csend');b.disabled=true;$('cerr').textContent='';
  try{await api('chat','POST',{text});ct.value='';fitCt();chat.justSent=true;await chat.poll(true)}
  catch(x){if(x.status===401)return signedOut('Your session ended. Sign in again.');$('cerr').textContent=x.message}
  finally{b.disabled=false;ct.focus()}
});

// ---- leaderboard ----
async function loadBoard(){
  const box=$('lbody');if(!box.childNodes.length)box.textContent='Loading…';
  try{
    await flush(); // make sure your latest ticks are counted
    const r=await api('leaderboard');box.textContent='';
    if(!r.top.length){const p=document.createElement('p');p.className='sub';p.textContent='Nobody has finished a topic this week yet. Shade a topic bubble to get on the board.';box.append(p);return}
    const ol=document.createElement('ol');
    r.top.forEach((x,i)=>{const li=document.createElement('li');if(x.u===r.me.u)li.className='me';
      const rk=document.createElement('span');rk.className='rk';rk.textContent=i+1;
      const nm=document.createElement('span');nm.className='nm';const nn=document.createElement('span');nn.textContent=x.u===r.me.u?x.u+' (you)':x.u;nm.append(nn,rankTag(x.u===r.me.u?casePoints(S.done):(r.pts||{})[x.u]));
      const n=document.createElement('span');n.className='n';n.textContent=plural(x.n,'topic');
      li.append(rk,nm,n);ol.append(li)});
    box.append(ol);
    const you=document.createElement('p');you.className='you';
    you.innerHTML=r.me.rank?`You’re <b>#${r.me.rank}</b> this week with ${esc(plural(r.me.n,'topic'))}.`:'You haven’t finished a topic this week yet. Finish one to join the board.';
    box.append(you);
  }catch(e){if(e.status===401)return signedOut('Your session ended. Sign in again.');box.textContent=e.message}
}

/*PLAYER*/
(async()=>{
  // Inside Claude, the Claude account is the login.
  if(window.claude&&claude.use){try{
    const db=await claude.use('db'),u=await claude.use('user'),uid=u&&await u.id();
    if(db&&uid){
      S={done:load(LK)};showBoard(null);
      const ref=db.doc('data/users/'+uid+'/syllabus');
      remote=d=>ref.set({done:d});remote.kind='claude';
      const timer=setTimeout(()=>setSync('slow'),10000);
      const g=await ref.get();
      if(!g.exists&&Object.keys(S.done).length)await ref.set({done:{...S.done}});
      ref.onSnapshot(s=>{if(!s.metadata.fromCache){clearTimeout(timer);setSync('claude')}
        if(s.metadata.hasPendingWrites||dirty||saving||!s.exists)return;
        const d=s.data().done;S={done:d&&typeof d==='object'?{...d}:{}};try{localStorage.setItem(LK,JSON.stringify(S))}catch(e){}
        if(document.activeElement!==qEl)render()},()=>{clearTimeout(timer);setSync('err')});
      return;
    }
  }catch(e){}}
  const qp=new URLSearchParams(location.search),why=qp.get('signin');
  if(why||qp.has('welcome'))history.replaceState(null,'',location.pathname);
  try{const r=await api('me');await startUser(r.user)}
  catch(e){
    if(e.status===401){if(e.pending)showPick();else signedOut(SIGNIN[why]||'');return}
    // No connection: open the board from this device for the last student who signed in here.
    let last=null;try{last=localStorage.getItem('clat-last-user')}catch(x){}
    if(!e.status&&last){LK='clat-board-v3:'+last;S={done:load(LK)};remote=d=>api('progress','PUT',{done:d});remote.kind='ok';showBoard(last);setSync('offline');offlineStart=true;return}
    signedOut(e.status===503?'Sign-in isn’t working on this site right now. Try again in a few minutes.':e.message);
  }
})();
}
