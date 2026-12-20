// ---- study timer + lecture player ----
// Today's study time lives in this browser (it is not progress, so the server never sees it).
// The timer runs from Start (or from pressing play in the board's player) until Pause; it survives reloads.
const SK='clat-study';
const studyDay=()=>new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10);
const ST=(()=>{try{const o=JSON.parse(localStorage.getItem(SK))||{};const same=o.day===studyDay();
  return{day:studyDay(),ms:same&&o.ms>0?o.ms:0,on:same&&o.on>0&&o.on<=Date.now()?o.on:0}}catch(e){return{day:studyDay(),ms:0,on:0}}})();
const saveST=()=>{try{localStorage.setItem(SK,JSON.stringify(ST))}catch(e){}};
const studied=()=>ST.ms+(ST.on?Date.now()-ST.on:0);
const clock=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const baseTitle=document.title;
let pip=null,tickId=0;
function rollDay(){if(ST.day===studyDay())return;if(ST.on){ST.ms=0;ST.on=Date.now()}else ST.ms=0;ST.day=studyDay();saveST()}
function timerStart(){rollDay();if(!ST.on){ST.on=Date.now();saveST()}stTick()}
function timerPause(){if(ST.on){ST.ms+=Date.now()-ST.on;ST.on=0;saveST()}stTick()}
const timerToggle=()=>ST.on?timerPause():timerStart();
function stTick(){
  rollDay();
  const t=clock(studied()),run=!!ST.on;
  $('sttime').textContent=t;$('sttog').textContent=run?'Pause':'Start';$('sttog').setAttribute('aria-pressed',run);
  $('studypill').classList.toggle('run',run);
  document.title=run?t+' studying · '+baseTitle:baseTitle;
  if(pip){pip.document.getElementById('pt').textContent=t;const b=pip.document.getElementById('pb');b.textContent=run?'Pause':'Start';pip.document.body.classList.toggle('run',run)}
  clearTimeout(tickId);if(run)tickId=setTimeout(stTick,1000-(studied()%1000));
}
// Pop-out: an always-on-top mini window (Chrome/Edge desktop) that floats over YouTube or any other app.
const PIPCSS=`*{box-sizing:border-box}body{margin:0;height:100vh;display:grid;place-items:center;background:#0b0e1a;color:#f1e7d8;font:500 11px "Instrument Sans",system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase}
.pp{display:flex;align-items:center;gap:14px;padding:0 14px;width:100%}.pp div{flex:1;display:flex;align-items:baseline;gap:10px}
#pt{font:italic 400 36px/1 "Instrument Serif",Georgia,serif;letter-spacing:-.02em;text-transform:none;font-variant-numeric:tabular-nums}
span{color:#8e94aa}body.run #pt{color:#e8452c}
button{font:500 11px "Instrument Sans",system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#fff;background:#e8452c;border:1px solid #e8452c;padding:9px 14px;cursor:pointer}
body.run button{background:transparent;color:#e8e3d7;border-color:#3a3934}`;
async function popOut(){
  if(pip){pip.focus();return}
  try{pip=await documentPictureInPicture.requestWindow({width:320,height:130})}catch(e){pip=null;return}
  const st=pip.document.createElement('style');st.textContent=PIPCSS;const fl=pip.document.createElement('link');fl.rel='stylesheet';fl.href='https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@500;600&family=Instrument+Serif:ital@1&display=swap';pip.document.head.append(fl,st);
  pip.document.title='Study timer';
  pip.document.body.innerHTML='<div class="pp"><div><b id="pt"></b><span>studied today</span></div><button id="pb" type="button"></button></div>';
  pip.document.getElementById('pb').addEventListener('click',timerToggle);
  pip.addEventListener('pagehide',()=>{pip=null});
  timerStart();
}
$('sttog').addEventListener('click',timerToggle);
if('documentPictureInPicture' in window){$('stpop').hidden=false;$('stpop').addEventListener('click',popOut)}
addEventListener('storage',e=>{if(e.key!==SK)return;try{Object.assign(ST,JSON.parse(e.newValue))}catch(err){}stTick()});
stTick();

// Lectures open in the board's own player; the video ending ticks it as watched.
let yt=null,ytLoad=null,curVid=null;
const loadYT=()=>ytLoad||(ytLoad=new Promise((ok,no)=>{window.onYouTubeIframeAPIReady=ok;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{ytLoad=null;no()};document.head.append(s)}));
function markWatched(id){
  $('plnote').textContent='Marked as watched';
  if(S.done['v:'+id])return;
  S={done:{...S.done,['v:'+id]:true}};persist();render();
}
async function openPlayer(id,title,ch){
  const d=$('player');curVid=id;
  $('pltitle').textContent=title;$('plby').textContent=ch||'Origin CLAT';$('plyt').href=url(id);
  $('plnote').textContent=S.done['v:'+id]?'Already watched':'Ticks itself off once you’ve watched it.';$('plerr').hidden=true;
  if(!d.open)d.showModal();
  try{await loadYT()}catch(e){$('plerr').hidden=false;return}
  if(curVid!==id)return;
  if(yt&&yt.loadVideoById){yt.loadVideoById(id);return}
  yt=new YT.Player('plframe',{videoId:id,host:'https://www.youtube-nocookie.com',playerVars:{playsinline:1,rel:0,autoplay:1},
    events:{onStateChange:e=>{if(e.data===YT.PlayerState.PLAYING){timerStart();pollWatch()}else if(e.data===YT.PlayerState.ENDED)markWatched(curVid)},onError:()=>{$('plerr').hidden=false}}});
}
// 92% watched counts: shorts loop inside embeds and never "end", and nobody should have to sit through the outro.
let watchPoll=0;
function pollWatch(){clearInterval(watchPoll);watchPoll=setInterval(()=>{try{const d=yt.getDuration(),t=yt.getCurrentTime();if(d>0&&t/d>=.92){markWatched(curVid);clearInterval(watchPoll)}}catch(e){}},2000)}
function closePlayer(){const d=$('player');clearInterval(watchPoll);try{yt&&yt.pauseVideo&&yt.pauseVideo()}catch(e){}if(d.open)d.close()}
document.addEventListener('click',e=>{
  const a=e.target.closest('.lec a');
  if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const id=new URL(a.href).searchParams.get('v');if(!id)return;
  e.preventDefault();openPlayer(id,a.querySelector('.lt').textContent,a.dataset.ch);
});
$('plclose').addEventListener('click',closePlayer);
$('player').addEventListener('click',e=>{if(e.target===e.currentTarget)closePlayer()});
$('player').addEventListener('cancel',e=>{e.preventDefault();closePlayer()});
$('plyt').addEventListener('click',()=>{try{yt&&yt.pauseVideo&&yt.pauseVideo()}catch(e){}});
