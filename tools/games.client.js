// ---- games: Objection! (legal reasoning) and Vocab Duel ----
// Scores stay on this device. They never add to case points, so the merit list can't be gamed.
const GM=DATA.GAMES,ICO=DATA.ICONS;
const ico=(n,c='')=>`<svg class="ico ${c}" viewBox="0 0 ${ICO.w} ${ICO.w}" aria-hidden="true">${ICO.icons[n]}</svg>`;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const rec={
  all(){try{const o=JSON.parse(localStorage.getItem('clat-games'));return o&&typeof o==='object'?o:{}}catch(e){return{}}},
  get(k){return +this.all()[k]||0},
  put(k,v){const o=this.all();o[k]=v;try{localStorage.setItem('clat-games',JSON.stringify(o))}catch(e){}},
  best(k,v){if(v<=this.get(k))return false;this.put(k,v);return true},
};
// Small synthesised sounds (no audio files). Off switch is remembered.
const sfx={on:rec.all().sound!==0,ctx:null,
  play(kind){
    if(!this.on)return;
    try{
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      this.ctx=this.ctx||new AC();const c=this.ctx,t=c.currentTime+.01;
      const N={good:[[523,0],[784,.08]],bad:[[220,0],[156,.13]],hit:[[150,0]],slam:[[95,0]],win:[[523,0],[659,.11],[784,.22],[1047,.33]],lose:[[392,0],[330,.15],[262,.3]],tick:[[1200,0]],fumble:[[330,0],[300,.06]]}[kind];
      const thud=kind==='hit'||kind==='slam';
      for(const[f,d]of N){
        const o=c.createOscillator(),g=c.createGain();o.type=thud?'square':'triangle';
        o.frequency.setValueAtTime(f,t+d);if(thud)o.frequency.exponentialRampToValueAtTime(38,t+d+.18);
        const v=kind==='tick'?.025:thud?.09:.11,len=kind==='tick'?.05:.24;
        g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(v,t+d+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d+len);
        o.connect(g).connect(c.destination);o.start(t+d);o.stop(t+d+len+.02);
      }
    }catch(e){}
  },
  toggle(){this.on=!this.on;rec.put('sound',this.on?1:0)},
};
const RIVALS=[
  {id:'jr',name:'Counsel Mehra',title:'Junior counsel',acc:.55,min:5500,max:9000},
  {id:'sr',name:'Counsel Kapoor',title:'Senior counsel',acc:.72,min:4000,max:7000},
  {id:'ag',name:'Advocate General Rao',title:'Advocate General',acc:.88,min:2800,max:5000},
];
const game={mode:null,timers:[],me:'You',built:false,
  later(fn,ms){const t=setTimeout(fn,ms);this.timers.push(t);return t},
  clearT(){for(const t of this.timers)clearTimeout(t);this.timers=[]},
  stop(){this.clearT();this.mode=null},
  open(){if(!this.mode)this.home()},
  leave(){if(this.mode)this.home()},
  el(){return $('gm')},
  say(msg){$('gmsay').textContent='';requestAnimationFrame(()=>{$('gmsay').textContent=msg})},
  sfxBtn(){return `<button class="sfx" type="button" data-act="sfx" aria-pressed="${sfx.on}" aria-label="Sound effects">${ico(sfx.on?'speaker-high-fill':'speaker-slash-fill')}</button>`},
  home(){
    this.stop();const ob=rec.get('obj'),w=rec.get('dw'),l=rec.get('dl');
    this.el().className='gm';
    this.el().innerHTML=`<div class="gmhead"><div><h2 id="gmh">Courtroom games</h2><p>Two quick games for the skills the paper tests. About three minutes a round, and they run offline too.</p></div>${this.sfxBtn()}</div>
<div class="gcards">
<article class="gcard gobj"><div class="gart" aria-hidden="true">${ico('gavel-fill','gav')}<span class="gstamp">Objection!</span></div>
<h3>Objection!</h3><p>Read the legal principle, then rule on the facts before the fuse burns out. Ten cases, three lives. Answer fast and keep a streak for more points.</p>
<p class="gbest">${ob?`${ico('trophy-fill')} Best score <b>${ob}</b>`:'Legal reasoning · 10 cases'}</p>
<button class="btn gplay" type="button" data-act="obj">${ico('play-fill')} Take the case</button></article>
<article class="gcard gduel"><div class="gart" aria-hidden="true">${ico('sword-fill','sw1')}${ico('sword-fill','sw2')}<span class="spark"></span></div>
<h3>Vocab Duel</h3><p>Race a rival advocate to the meaning of each word. A right answer lands a hit. A wrong one, or a slow one, and you take the hit.</p>
<p class="gbest">${w||l?`${ico('crown-simple-fill')} Won <b>${w}</b> · Lost <b>${l}</b>`:'Choose your rival'}</p>
<div class="rivals" role="group" aria-label="Choose your rival">${RIVALS.map((r,i)=>`<button type="button" class="rival" data-act="duel" data-r="${i}"><b>${r.title}</b><span>${['Easy','Medium','Hard'][i]}</span></button>`).join('')}</div></article>
</div>`;
    this.built=true;
  },
  // ---------- Objection! ----------
  obj(){
    this.stop();this.mode='obj';
    const by=l=>shuffle(GM.cases.filter(c=>c[6]===l));
    const list=[...by(1).slice(0,4),...by(2).slice(0,4),...by(3).slice(0,2)];
    this.o={list,i:0,score:0,lives:3,streak:0,top:0,right:0};
    this.el().className='gm play-obj';
    this.el().innerHTML=`<div class="ghud"><button class="gback" type="button" data-act="home" aria-label="Back to games">${ico('arrow-left-bold')}</button><h2 class="gtitle">Objection!</h2>
<span class="streak" id="ostreak" title="Streak">${ico('fire-fill')}<b>0</b></span><span class="lives" id="olives" aria-label="3 lives left">${[0,1,2].map(()=>ico('heart-fill','hp')).join('')}</span>${this.sfxBtn()}</div>
<div class="ometa"><span id="ocase"></span><span>Score <b id="oscore">0</b></span></div>
<div class="fuse" id="fuse"><i id="fusei"></i>${ico('timer-fill','ft')}</div>
<article class="docket" id="docket"><span class="dtag">Principle</span><p class="pr" id="opr"></p><span class="dtag">Facts</span><p class="fx" id="ofx"></p><span class="ostamp" id="ostamp" aria-hidden="true"></span><span class="gain" id="ogain" aria-hidden="true"></span></article>
<div class="verdicts" id="overd" role="group" aria-label="Your verdict"></div>
<div class="why" id="owhy" hidden></div>
<div class="gnext" id="onext" hidden><button class="btn" type="button" data-act="onext"></button></div>`;
    this.oDraw();
  },
  oDraw(){
    this.clearT();const o=this.o,c=o.list[o.i],secs=[0,24,22,20][c[6]];
    $('ocase').textContent=`Case ${o.i+1} of ${o.list.length} · ${c[0]}`;
    $('opr').textContent=c[1];$('ofx').textContent=c[2];
    $('overd').innerHTML=c[3].map((v,k)=>`<button type="button" class="verdict" data-act="ov" data-k="${k}"><kbd>${k+1}</kbd><span>${esc(v)}</span></button>`).join('');
    $('owhy').hidden=true;$('onext').hidden=true;
    const st=$('ostamp');st.className='ostamp';st.textContent='';
    const d=$('docket');d.classList.remove('enter','shake');void d.offsetWidth;d.classList.add('enter');
    const f=$('fusei');f.classList.remove('burn','held');void f.offsetWidth;f.style.animationDuration=secs+'s';f.classList.add('burn');
    $('fuse').classList.remove('low');
    o.t0=performance.now();o.secs=secs;o.open=true;
    this.later(()=>{if(o.open){$('fuse').classList.add('low');sfx.play('tick')}},(secs-5)*1000);
    for(let s=4;s>0;s--)this.later(()=>{if(o.open)sfx.play('tick')},(secs-s)*1000);
    this.later(()=>{if(o.open)this.oRule(-1)},secs*1000);
    this.say(`Case ${o.i+1}. ${c[1]} Facts: ${c[2]}`);
    const b=$('overd').querySelector('button');if(b&&document.activeElement&&document.activeElement.closest('#gm'))b.focus();
  },
  oRule(k){
    const o=this.o,c=o.list[o.i];if(!o.open)return;o.open=false;
    $('fusei').classList.add('held');
    const left=Math.max(0,o.secs-(performance.now()-o.t0)/1000),ok=k===c[4];
    for(const b of $('overd').querySelectorAll('button')){const kk=+b.dataset.k;b.disabled=true;if(kk===c[4])b.classList.add('ok');else if(kk===k)b.classList.add('no')}
    const st=$('ostamp');st.textContent=ok?'Sustained':k<0?'Time’s up':'Overruled';st.className='ostamp '+(ok?'win':'lose')+' slam';
    let gain=0;
    if(ok){o.streak++;o.right++;o.top=Math.max(o.top,o.streak);gain=Math.round((100+left*10)*(1+Math.min(o.streak-1,5)*.2));o.score+=gain;sfx.play('slam');this.later(()=>sfx.play('good'),140)}
    else{o.streak=0;o.lives--;sfx.play('slam');this.later(()=>sfx.play('bad'),140);
      const d=$('docket');d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake');
      const hs=$('olives').querySelectorAll('.hp');const h=hs[o.lives];if(h)h.classList.add('lost');$('olives').setAttribute('aria-label',`${o.lives} ${o.lives===1?'life':'lives'} left`)}
    const g=$('ogain');g.className='gain';void g.offsetWidth;if(gain){g.textContent='+'+gain;g.className='gain pop'}
    const sk=$('ostreak');sk.querySelector('b').textContent=o.streak;sk.classList.toggle('hot',o.streak>=3);sk.classList.remove('bump');void sk.offsetWidth;if(ok)sk.classList.add('bump');
    this.count($('oscore'),o.score-gain,o.score);
    $('owhy').innerHTML=`<b>${ok?'Right.':k<0?'Time ran out.':'Not quite.'}</b> ${esc(c[5])}`;$('owhy').hidden=false;
    const last=o.lives<=0||o.i===o.list.length-1;
    const nb=$('onext');nb.hidden=false;nb.querySelector('button').textContent=last?'See the judgment':'Next case';
    this.say(`${ok?'Sustained. Right':k<0?'Time is up':'Overruled'}. ${ok?'Plus '+gain+' points. ':''}${c[5]}`);
    this.later(()=>nb.querySelector('button').focus({preventScroll:false}),350);
  },
  oNext(){const o=this.o;if(o.lives<=0||o.i===o.list.length-1)return this.oEnd();o.i++;this.oDraw()},
  oEnd(){
    const o=this.o;this.stop();this.mode='end';
    const nb=rec.best('obj',o.score),out=o.lives<=0;
    this.el().className='gm end';
    this.el().innerHTML=`<div class="judg"><p class="jk">Judgment</p><span class="bigstamp ${out?'lose':'win'}">${out?'Case lost':'Case won'}</span>
<p class="jscore"><b id="jsc">0</b> points</p>${nb&&o.score?`<p class="newbest">${ico('trophy-fill')} New best score</p>`:`<p class="jsub">Best score ${rec.get('obj')}</p>`}
<dl class="jstats"><div><dt>Right verdicts</dt><dd>${o.right} of ${o.i+1}</dd></div><div><dt>Best streak</dt><dd>${o.top}</dd></div><div><dt>Lives left</dt><dd>${Math.max(0,o.lives)}</dd></div></dl>
<div class="jacts"><button class="btn" type="button" data-act="obj">${ico('arrow-counter-clockwise-bold')} Play again</button><button class="gsec" type="button" data-act="home">Back to games</button></div></div>`;
    this.count($('jsc'),0,o.score,900);sfx.play(out?'lose':'win');if(!out||nb&&o.score)this.confetti();
    this.say(`${out?'Case lost':'Case won'}. ${o.score} points. ${o.right} right verdicts.${nb&&o.score?' New best score.':''}`);
    this.el().querySelector('.btn').focus();
  },
  // ---------- Vocab Duel ----------
  duel(ri){
    this.stop();this.mode='duel';const R=RIVALS[ri]||RIVALS[1];
    this.d={R,ri,list:shuffle(GM.words).slice(0,10),i:0,me:100,foe:100,combo:0,top:0,right:0,missed:[]};
    this.el().className='gm play-duel';
    this.el().innerHTML=`<div class="ghud"><button class="gback" type="button" data-act="home" aria-label="Back to games">${ico('arrow-left-bold')}</button><h2 class="gtitle">Vocab Duel</h2><span class="round" id="dround"></span>${this.sfxBtn()}</div>
<div class="arena" id="arena">
<div class="fighter me" id="fme"><div class="av">${ico('user-fill')}</div><b class="fname">${esc(this.me)}</b><div class="hpbar"><i id="hpme"></i></div><span class="hpn" id="hpmen">100</span><span class="dmg" id="dmgme"></span></div>
<div class="vs" aria-hidden="true">VS</div>
<div class="fighter foe" id="ffoe"><div class="av">${ico(ri===2?'crown-simple-fill':'scales-fill')}</div><b class="fname">${esc(R.name)}</b><div class="hpbar"><i id="hpfoe"></i></div><span class="hpn" id="hpfoen">100</span><span class="dmg" id="dmgfoe"></span><span class="think" id="think" aria-hidden="true"><i></i><i></i><i></i></span></div>
</div>
<p class="combo" id="combo" aria-hidden="true"></p>
<article class="wcard" id="wcard"><p class="wq">What does <mark id="wword"></mark> mean here?</p><p class="ws" id="wsent"></p></article>
<div class="opts" id="dopts" role="group" aria-label="Meanings"></div>
<p class="dline" id="dline"></p>`;
    this.dDraw();
  },
  dDraw(){
    this.clearT();const d=this.d,w=d.list[d.i];
    $('dround').textContent=`Round ${d.i+1} / ${d.list.length}`;
    $('wword').textContent=w[0];
    const s=w[1],at=s.toLowerCase().indexOf(w[0].toLowerCase());
    $('wsent').innerHTML=at<0?esc(s):esc(s.slice(0,at))+'<mark>'+esc(s.slice(at,at+w[0].length))+'</mark>'+esc(s.slice(at+w[0].length));
    d.opts=shuffle([0,1,2,3]);
    $('dopts').innerHTML=d.opts.map((k,j)=>`<button type="button" class="opt" data-act="da" data-k="${k}"><kbd>${j+1}</kbd><span>${esc(w[2+k])}</span></button>`).join('');
    $('dline').textContent='';$('think').className='think on';
    const c=$('wcard');c.classList.remove('enter');void c.offsetWidth;c.classList.add('enter');
    d.open=true;d.foeOut=false;
    const R=d.R,wait=R.min+Math.random()*(R.max-R.min);
    this.later(()=>this.dFoe(),wait);
    this.later(()=>{if(d.open)this.dEnd(-2)},15000);
    this.say(`Round ${d.i+1}. ${s} What does ${w[0]} mean here?`);
    const b=$('dopts').querySelector('button');if(b&&document.activeElement&&document.activeElement.closest('#gm'))b.focus();
  },
  dFoe(){
    const d=this.d;if(!d.open||d.foeOut)return;
    if(Math.random()<d.R.acc){this.dEnd(-1);return}
    d.foeOut=true;$('think').className='think';sfx.play('fumble');
    const b=$('ffoe');b.classList.remove('fumble');void b.offsetWidth;b.classList.add('fumble');
    this.dLine(`${d.R.name} answered wrong. Your move.`,'');
  },
  dLine(t,cls){const l=$('dline');l.textContent=t;l.className='dline '+cls},
  // who: 0..3 = your pick, -1 = rival got it first, -2 = nobody answered in time
  dEnd(who){
    const d=this.d,w=d.list[d.i];if(!d.open)return;d.open=false;$('think').className='think';
    for(const b of $('dopts').querySelectorAll('button')){b.disabled=true;if(+b.dataset.k===0)b.classList.add('ok');else if(+b.dataset.k===who)b.classList.add('no')}
    if(who===0){d.right++;d.combo++;d.top=Math.max(d.top,d.combo);const crit=d.combo>=3,dm=crit?30:20;d.foe=Math.max(0,d.foe-dm);this.hit('me','foe',dm,crit);
      this.dLine(`${crit?'Critical hit!':'Hit!'} “${w[0]}” means ${w[2].toLowerCase()}.`,'good');sfx.play('hit');this.later(()=>sfx.play('good'),90)}
    else{d.combo=0;d.missed.push(w);const dm=who===-2?10:20;d.me=Math.max(0,d.me-dm);this.hit('foe','me',dm,false);
      this.dLine(`${who===-1?d.R.name+' got there first.':who===-2?'Too slow.':'Wrong.'} “${w[0]}” means ${w[2].toLowerCase()}.`,'bad');sfx.play('hit');this.later(()=>sfx.play('bad'),90)}
    const cb=$('combo');cb.className='combo';void cb.offsetWidth;if(d.combo>=2){cb.textContent=`${d.combo} in a row`;cb.className='combo pop'}
    this.say($('dline').textContent+` You ${d.me}, ${d.R.name} ${d.foe}.`);
    const over=d.me<=0||d.foe<=0||d.i===d.list.length-1;
    this.later(()=>{if(over)this.dOver();else{d.i++;this.dDraw()}},over?1400:1900);
  },
  hit(from,to,dm,crit){
    const a=$(from==='me'?'fme':'ffoe'),b=$(to==='me'?'fme':'ffoe'),d=this.d;
    a.classList.remove('lunge');b.classList.remove('struck');void a.offsetWidth;a.classList.add('lunge');b.classList.add('struck');
    $('hpme').style.width=d.me+'%';$('hpfoe').style.width=d.foe+'%';
    $('hpme').classList.toggle('low',d.me<=30);$('hpfoe').classList.toggle('low',d.foe<=30);
    $('hpmen').textContent=d.me;$('hpfoen').textContent=d.foe;
    const n=$(to==='me'?'dmgme':'dmgfoe');n.className='dmg';void n.offsetWidth;n.textContent='−'+dm;n.className='dmg go'+(crit?' crit':'');
    if(crit){const ar=$('arena');ar.classList.remove('quake');void ar.offsetWidth;ar.classList.add('quake')}
  },
  dOver(){
    const d=this.d;this.stop();this.mode='end';
    const res=d.me>d.foe?'win':d.me<d.foe?'lose':'draw';
    if(res==='win')rec.put('dw',rec.get('dw')+1);if(res==='lose')rec.put('dl',rec.get('dl')+1);
    this.el().className='gm end duelend';
    const miss=d.missed.map(w=>`<li><b>${esc(w[0])}</b> ${esc(w[2].toLowerCase())}</li>`).join('');
    this.el().innerHTML=`<div class="judg"><p class="jk">Vocab Duel · against ${esc(d.R.name)}</p><span class="bigstamp ${res==='lose'?'lose':'win'}">${{win:'You win',lose:'You lose',draw:'Draw'}[res]}</span>
<dl class="jstats"><div><dt>Words right</dt><dd>${d.right} of ${d.i+1}</dd></div><div><dt>Best run</dt><dd>${d.top}</dd></div><div><dt>Your health</dt><dd>${d.me}</dd></div></dl>
${miss?`<div class="revise"><h3>Words to revise</h3><ul>${miss}</ul></div>`:`<p class="newbest">${ico('shield-check-fill')} A clean sweep: every word right</p>`}
<div class="jacts"><button class="btn" type="button" data-act="duel" data-r="${d.ri}">${ico('arrow-counter-clockwise-bold')} Rematch</button><button class="gsec" type="button" data-act="home">Back to games</button></div></div>`;
    sfx.play(res==='lose'?'lose':'win');if(res==='win')this.confetti();
    this.say(`${{win:'You win',lose:'You lose',draw:'Draw'}[res]}. ${d.right} words right.`);
    this.el().querySelector('.btn').focus();
  },
  // ---------- shared ----------
  count(el,from,to,ms=500){
    if(calm()||from===to){el.textContent=to;return}
    const t0=performance.now(),step=now=>{const p=Math.min(1,(now-t0)/ms);el.textContent=Math.round(from+(to-from)*(1-Math.pow(1-p,3)));if(p<1&&el.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step);
  },
  confetti(){
    if(calm())return;
    const box=document.createElement('div');box.className='confetti';box.setAttribute('aria-hidden','true');
    const cols=['#5a2d91','#c8203a','#ffe24a','#1f7a4d','#bb9ef2'];
    for(let i=0;i<46;i++){const p=document.createElement('i');p.style.left=Math.random()*100+'%';p.style.background=cols[i%cols.length];p.style.animationDelay=Math.random()*.35+'s';p.style.animationDuration=1.4+Math.random()*1.2+'s';p.style.setProperty('--dx',(Math.random()*160-80)+'px');p.style.setProperty('--r',(Math.random()*900-450)+'deg');box.append(p)}
    this.el().append(box);setTimeout(()=>box.remove(),3200);
  },
};
$('gm').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  const a=b.dataset.act;
  if(a==='sfx'){sfx.toggle();b.setAttribute('aria-pressed',sfx.on);b.innerHTML=ico(sfx.on?'speaker-high-fill':'speaker-slash-fill');if(sfx.on)sfx.play('good');return}
  if(a==='home')return game.home();
  if(a==='obj')return game.obj();
  if(a==='duel')return game.duel(+b.dataset.r);
  if(a==='ov')return game.oRule(+b.dataset.k);
  if(a==='onext')return game.oNext();
  if(a==='da'&&game.d&&game.d.open)return game.dEnd(+b.dataset.k);
});
document.addEventListener('keydown',e=>{
  if(tab!=='gm'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea'))return;
  const n=+e.key;if(!(n>=1&&n<=4))return;
  if(game.mode==='obj'&&game.o.open){const b=$('overd').querySelectorAll('button')[n-1];if(b){e.preventDefault();game.oRule(+b.dataset.k)}}
  else if(game.mode==='duel'&&game.d.open){const b=$('dopts').querySelectorAll('button')[n-1];if(b){e.preventDefault();game.dEnd(+b.dataset.k)}}
});
