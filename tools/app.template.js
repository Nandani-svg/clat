{
/*DATA*/
const {SEC,TOP,SECV}=DATA;
const RN={E:'I',G:'II',L:'III',R:'IV',Q:'V'};
const TICK='<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M4 14.5c2.2 1.3 3.9 3.3 5.2 6.2C12 13.4 16.4 7.6 23 3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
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
const lec=([n,id,sec,ch],q)=>`<li class="lec ${seen(id)?'seen':''}"><button class="ring" data-v="${id}" aria-pressed="${seen(id)}" aria-label="Watched: ${esc(n)}"><span>${TICK}</span></button><a href="${url(id)}" target="_blank" rel="noopener"><span class="lt">${hl(n,q)}</span>${sec<120?'<span class="tag">1-min short</span>':''}<span class="lead"></span><span class="dur">${dur(sec)}</span></a>${ch?`<div class="by">${esc(ch)}</div>`:''}</li>`;
const metaOf=t=>{const w=t.v.filter(v=>seen(v[1])).length,tot=t.v.reduce((a,v)=>a+v[2],0);return `${w}/${t.v.length} watched · ${dur(tot)}`};
const match=(t,q)=>!q||(t.t+' '+t.sub.join(' ')+' '+t.v.map(v=>v[0]).join(' ')).toLowerCase().includes(q);
function render(){
  for(const d of app.querySelectorAll('details[open]'))open.add(d.dataset.id);
  const nt=TOP.filter(fin).length;
  document.getElementById('tot').innerHTML=`<b>${nt}</b> of ${TOP.length} topics finished · <b>${ALLV.filter(seen).length}</b> of ${ALLV.length} lectures watched`;
  document.getElementById('toc').innerHTML=Object.keys(SEC).map(s=>`<a class="crow" href="#sec-${s}"><span class="rn">${RN[s]}</span><span class="nm">${esc(SEC[s][0])}</span><span class="lead"></span><span class="ct">${inSec(s).filter(fin).length} / ${inSec(s).length}</span></a>`).join('');
  const q=qEl.value.trim().toLowerCase();
  app.innerHTML=Object.keys(SEC).map(s=>{
    const l=inSec(s).filter(t=>(!hide||!fin(t))&&match(t,q));
    if(!l.length)return'';
    return`<section class="part" id="sec-${s}"><div class="phead"><span class="rn">${RN[s]}</span><h2>${esc(SEC[s][0])}</h2><span class="ct">${inSec(s).filter(fin).length} / ${inSec(s).length} done</span></div><p class="pmeta">${esc(SEC[s][1])}</p>
    ${l.map(t=>`<div class="topic ${fin(t)?'done':''}"><button class="box" data-t="${t.id}" aria-pressed="${fin(t)}" aria-label="Finished: ${esc(t.t)}"><span>${TICK}</span></button>
    <details data-id="${t.id}" ${open.has(t.id)||q?'open':''}><summary><span class="code">${code(t.id)}</span><span class="name">${hl(t.t,q)}</span><span class="meta">${metaOf(t)}</span></summary>
    <div class="body"><div class="covers"><h4>Covers</h4><ul>${t.sub.map(x=>`<li>${hl(x,q)}</li>`).join('')}</ul></div>
    <div class="lects"><h4>Lectures</h4><ol>${t.v.map(v=>lec(v,q)).join('')}</ol><a class="more" href="${ys(t.q.replace(/^CLAT /,''))}" target="_blank" rel="noopener">Search Origin CLAT for “${esc(t.q.replace(/^CLAT /,''))}”&nbsp;↗</a></div></div></details></div>`).join('')}
    ${q||hide?'':`<div class="whole"><h4>Whole-part lectures</h4><ol class="lects">${SECV[s].map(v=>lec(v,'')).join('')}</ol></div>`}</section>`}).join('')||`<p class="empty">Nothing matches “${esc(qEl.value)}”.</p>`;
}
let remote=null,saving=false,dirty=false,tm;
const $=id=>document.getElementById(id);
const syncEl=$('sync');
const setSync=k=>syncEl.textContent={ok:'Ticks are saved to your account, so every device you sign in on shows the same marks.',claude:'Ticks are saved to your Claude account, so your phone and laptop show the same marks.',local:'Ticks are saved in this browser on this device.',err:'Couldn’t reach your account just now — ticks are saved on this device and will sync next time.',slow:'Connecting to your account…'}[k];
function persist(){try{localStorage.setItem(LK,JSON.stringify(S))}catch(e){}dirty=true;clearTimeout(tm);tm=setTimeout(flush,600)}
async function flush(){if(!remote||saving||!dirty)return;saving=true;dirty=false;try{await remote({...S.done});setSync(remote.kind)}catch(e){if(e.status===401){signedOut('You were signed out. Sign in again to keep saving — your ticks are kept on this device.');return}setSync('err');dirty=true}saving=false;if(dirty)tm=setTimeout(flush,3000)}
app.addEventListener('click',e=>{const b=e.target.closest('.box,.ring');if(!b)return;const k=b.dataset.t||'v:'+b.dataset.v,d={...S.done};d[k]?delete d[k]:d[k]=true;S={done:d};persist();render();
  const again=app.querySelector(b.dataset.t?`.box[data-t="${b.dataset.t}"]`:`.ring[data-v="${b.dataset.v}"]`);if(again)again.focus()});
app.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'&&!e.target.open)open.delete(e.target.dataset.id)},true);
qEl.addEventListener('input',render);
$('hide').addEventListener('change',e=>{hide=e.target.checked;render()});

// ---- accounts ----
async function api(path,method='GET',body){
  const r=await fetch('/api/'+path,{method,credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw Object.assign(new Error(j.error||'Couldn’t reach the server. Check your connection and try again.'),{status:r.status});
  return j;
}
function showBoard(who){
  $('auth').hidden=true;$('board').hidden=false;
  $('acct').hidden=!who;if(who){$('who').textContent='Signed in as ';const b=document.createElement('b');b.textContent=who;$('who').append(b)}
  render();
}
function startGuest(){remote=null;LK=GUEST;S={done:load(LK)};setSync('local');showBoard(null);$('acct').hidden=false;$('who').textContent='Not signed in';$('logout').textContent='Sign in';}
async function startUser(user){
  LK='clat-board-v3:'+user;S={done:load(LK)};remote=d=>api('progress','PUT',{done:d});remote.kind='ok';
  $('logout').textContent='Log out';showBoard(user);setSync('slow');
  try{
    const r=await api('progress');
    if(r.done){if(!dirty){S={done:r.done};try{localStorage.setItem(LK,JSON.stringify(S))}catch(e){}render()}}
    else{const g=load(GUEST);const merged={...g,...S.done};if(Object.keys(merged).length){S={done:merged};persist();render()}}
    setSync('ok');
  }catch(e){if(e.status===401)return signedOut('Your session ended. Sign in again.');setSync('err')}
}
let mode='in';
function setMode(m){
  mode=m;const up=m==='up';
  $('authh').textContent=up?'Create an account':'Sign in';
  $('asub').textContent=up?'Create account':'Sign in';
  $('aswap').textContent=up?'Already have an account? Sign in':'New here? Create an account';
  $('pw2l').hidden=!up;$('pwhint').hidden=!up;
  $('pw').autocomplete=up?'new-password':'current-password';
  $('aerr').textContent='';
}
function signedOut(msg){
  remote=null;clearTimeout(tm);dirty=false;saving=false;
  $('board').hidden=true;$('acct').hidden=true;$('auth').hidden=false;
  $('pw').value='';$('pw2').value='';$('aerr').textContent=msg||'';
  $('un').focus();
}
$('aswap').addEventListener('click',()=>{setMode(mode==='up'?'in':'up');$('un').focus()});
$('guest').addEventListener('click',startGuest);
$('authf').addEventListener('submit',async e=>{
  e.preventDefault();
  const username=$('un').value.trim(),password=$('pw').value,err=$('aerr');
  if(!username||!password){err.textContent='Enter your username and password.';return}
  if(mode==='up'){
    if(!/^[A-Za-z0-9_.-]{3,32}$/.test(username)){err.textContent='Usernames are 3–32 characters: letters, numbers, dot, dash or underscore.';return}
    if(password.length<8){err.textContent='Use a password of at least 8 characters.';return}
    if(password!==$('pw2').value){err.textContent='The two passwords don’t match.';return}
  }
  const b=$('asub');b.disabled=true;err.textContent='';
  try{const r=await api(mode==='up'?'signup':'login','POST',{username,password});$('pw').value='';$('pw2').value='';await startUser(r.user)}
  catch(x){err.textContent=x.message}
  finally{b.disabled=false}
});
$('logout').addEventListener('click',async()=>{
  if(!remote){signedOut();return}
  await flush();
  try{await api('logout','POST',{})}catch(e){}
  try{localStorage.removeItem(LK)}catch(e){} // don't leave this account's ticks on a shared device
  LK=GUEST;S={done:{}};setMode('in');signedOut('You’re signed out.');
});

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
  try{const r=await api('me');await startUser(r.user)}
  catch(e){
    if(e.status===401){signedOut();return}
    // Accounts unavailable (not configured or offline): let people use the board on this device.
    signedOut(e.status===503?'Accounts aren’t available on this site yet. You can still use the board on this device.':e.message);
  }
})();
}
