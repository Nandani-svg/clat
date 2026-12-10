// ---- games: Objection! (legal reasoning) and Vocab Duel ----
// Scores stay on this device. They never add to case points, so the merit list can't be gamed.
const GM=DATA.GAMES,ICO=DATA.ICONS;
const ico=(n,c='')=>`<svg class="ico ${c}" viewBox="0 0 ${ICO.w} ${ICO.w}" aria-hidden="true">${ICO.icons[n]}</svg>`;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad=n=>String(n).padStart(2,'0');
const LET='ABCD';
const fmtScore=x=>(x<0?'−':'')+String(Math.round(Math.abs(x)*100)/100);
const rec={
  all(){try{const o=JSON.parse(localStorage.getItem('clat-games'));return o&&typeof o==='object'?o:{}}catch(e){return{}}},
  get(k){const v=+this.all()[k];return Number.isFinite(v)&&v>0?Math.min(Math.floor(v),1e6):0},
  put(k,v){const o=this.all();o[k]=v;try{localStorage.setItem('clat-games',JSON.stringify(o))}catch(e){}},
  best(k,v){if(v<=this.get(k))return false;this.put(k,v);return true},
};
// Recorded sound effects (CC0, see /sfx/README.txt). On by default; the choice is remembered.
// Loaded on the first tap that starts a game, then played through Web Audio so they fire instantly on phones too.
const SFX={stamp:.9,right:.7,wrong:.8,turn:.55,hit:.8,win:.7,lose:.7,cheer:.45};
const sfx={on:rec.all().sound!==0,ctx:null,buf:{},loading:null,
  load(){
    if(this.loading||!this.on)return this.loading;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
    try{this.ctx=this.ctx||new AC()}catch(e){return null}
    this.loading=Promise.all(Object.keys(SFX).map(n=>fetch('/sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((ok,no)=>this.ctx.decodeAudioData(b,ok,no))).then(d=>{this.buf[n]=d}).catch(()=>{})));
    return this.loading;
  },
  play(n,delay=0){
    if(!this.on)return;this.load();const c=this.ctx,d=this.buf[n];if(!c||!d)return;
    if(c.state==='suspended')c.resume().catch(()=>{});
    try{const src=c.createBufferSource(),g=c.createGain();g.gain.value=SFX[n]||.7;src.buffer=d;src.connect(g).connect(c.destination);src.start(c.currentTime+delay/1000)}catch(e){}
  },
  toggle(){this.on=!this.on;rec.put('sound',this.on?1:0);if(this.on)this.load()},
};
// Questions you haven't seen come first; once a pool is used up, it starts over.
const fresh=(key,pool,id)=>{
  let seen=new Set(seenOf(key));
  if(pool.every(x=>seen.has(id(x)))){const ids=new Set(pool.map(id));seen=new Set([...seen].filter(i=>!ids.has(i)));rec.put(key,[...seen])}
  return[...shuffle(pool.filter(x=>!seen.has(id(x)))),...shuffle(pool.filter(x=>seen.has(id(x))))];
};
const seenOf=k=>{const a=rec.all()[k];return Array.isArray(a)?a.slice(-500):[]};
const markSeen=(key,v)=>{const a=seenOf(key);if(!a.includes(v)){a.push(v);rec.put(key,a)}};
const AREAS=['All',...new Set(GM.cases.map(c=>c[0]))];
const oarea=()=>{const a=rec.all().oarea;return AREAS.includes(a)?a:'All'};
const RIVALS=[
  {name:'S. Mehra',title:'Junior Counsel',level:'Easy',acc:.55,min:5500,max:9000},
  {name:'V. Kapoor',title:'Senior Counsel',level:'Medium',acc:.72,min:4000,max:7000},
  {name:'A. Rao',title:'Advocate General',level:'Hard',acc:.88,min:2800,max:5000},
];
const game={mode:null,timers:[],me:'You',
  later(fn,ms){const t=setTimeout(fn,ms);this.timers.push(t);return t},
  clearT(){for(const t of this.timers)clearTimeout(t);this.timers=[]},
  stop(){this.clearT();this.mode=null},
  open(){if(!this.mode)this.home()},
  leave(){if(this.mode)this.home()},
  el(){return $('gm')},
  say(msg){$('gmsay').textContent='';requestAnimationFrame(()=>{$('gmsay').textContent=msg})},
  set(cls,html){const g=this.el();g.className='gm '+cls;g.innerHTML=html},
  sfxBtn(){return `<button class="sfx" type="button" data-act="sfx" aria-pressed="${sfx.on}">${ico(sfx.on?'speaker-high-fill':'speaker-slash-fill')}<span>Sound ${sfx.on?'on':'off'}</span></button>`},
  bar(title,meta){return `<div class="gbar"><button class="gback" type="button" data-act="home">${ico('arrow-left-bold')}<span>Games</span></button><span class="gbt">${title}</span><span class="gbm">${meta}</span></div>`},
  home(){
    this.stop();const ob=rec.get('obj'),w=rec.get('dw'),l=rec.get('dl');
    this.set('home',`<header class="gmhead"><div><p class="eyebrow">Practice chambers</p><h2 id="gmh">Courtroom games</h2><p class="lede">Three short exercises for the skills the paper tests. Each takes about three minutes and works offline.</p></div>${this.sfxBtn()}</header>
<div class="glist">
<article class="gentry"><p class="gno">No. 1 <span>Legal reasoning</span></p><h3>Objection!</h3>
<p>Ten cases, each with a principle and a set of facts. Rule on each before the clock runs out. Three wrong rulings end the hearing.</p>
<div class="areas" role="group" aria-label="Choose the cases">${AREAS.map(a=>`<button type="button" data-act="area" data-a="${a}" aria-pressed="${a===oarea()}">${a==='All'?'All areas':a}</button>`).join('')}</div>
<p class="gcount">${GM.cases.length} cases in the bank</p>
<div class="gfoot"><span class="grec">${ob?`Best score <b>${ob}</b>`:'Not played yet'}</span><button class="gact" type="button" data-act="obj">Begin hearing <span aria-hidden="true">→</span></button></div></article>
<article class="gentry"><p class="gno">No. 2 <span>Vocabulary</span></p><h3>Vocab Duel</h3>
<p>Ten words, each in a sentence. Give the meaning before opposing counsel does. A right answer costs them 20 points of standing. A wrong or late one costs you.</p>
<p class="gcount">${GM.words.length} words in the bank</p>
<div class="gfoot"><span class="grec">${w||l?`Record <b>${w}–${l}</b>`:'Choose opposing counsel'}</span></div>
<div class="opp" role="group" aria-label="Choose opposing counsel">${RIVALS.map((r,i)=>`<button type="button" data-act="duel" data-r="${i}"><span class="on">${r.name}</span><span class="ot">${r.title}</span><span class="ol">${r.level}</span></button>`).join('')}</div></article>
<article class="gentry"><p class="gno">No. 3 <span>CLAT format</span></p><h3>Passages</h3>
<p>Read a CLAT-style passage and fill an OMR answer sheet, with 70 seconds a question. Your score and the answer key come at the end, marked like the paper.</p>
<p class="gcount">${GM.passages.length} passages in the bank</p>
<div class="gfoot"><span class="grec">${rec.get('pdone')?`Passages done <b>${rec.get('pdone')}</b>`:'Not played yet'}</span><button class="gact" type="button" data-act="psg">Start a passage <span aria-hidden="true">→</span></button></div></article>
</div>`);
  },
  // ---------- Objection! ----------
  obj(){
    this.stop();this.mode='obj';
    const area=oarea(),pool=GM.cases.filter(c=>area==='All'||c[0]===area);
    const order=fresh('os',pool,c=>GM.cases.indexOf(c)),list=[];
    const seen=new Set(seenOf('os')),unseen=order.filter(c=>!seen.has(GM.cases.indexOf(c)));
    for(const[l,n]of[[1,4],[2,4],[3,2]])list.push(...unseen.filter(c=>c[6]===l).slice(0,n));
    for(const c of[...unseen,...order])if(list.length<10&&!list.includes(c))list.push(c);
    // Easy to hard, but every unseen case comes before any repeat.
    const lv=(a,b)=>a[6]-b[6],nu=list.filter(c=>unseen.includes(c)).sort(lv),re=list.filter(c=>!unseen.includes(c)).sort(lv);list.length=0;list.push(...nu,...re);
    this.o={list,area,i:0,score:0,lives:3,streak:0,top:0,right:0,log:[]};
    this.set('play-obj',`${this.bar('Objection!','<span id="ocase"></span>')}
<div class="ostat"><div><span class="k">Score</span><b id="oscore">0</b><span class="gain" id="ogain" aria-hidden="true"></span></div><div><span class="k">Streak</span><b id="ostreak">0</b><span class="mult" id="omult"></span></div><div><span class="k">Strikes</span><span class="strikes" id="olives" aria-label="No strikes">${'<i></i>'.repeat(3)}</span></div></div>
<article class="docket" id="docket"><div class="clock" id="clock"><i id="clocki"></i></div>
<div class="dk"><p class="dlab">Principle</p><p class="pr" id="opr"></p><p class="dlab">Facts</p><p class="fx" id="ofx"></p></div>
<span class="seal2" id="ostamp" aria-hidden="true"></span></article>
<p class="ask">How do you rule? <span id="osecs"></span></p>
<div class="choices" id="overd" role="group" aria-label="Your ruling"></div>
<div class="note" id="owhy" hidden></div>
<div class="gnext" id="onext" hidden><button class="gact" type="button" data-act="onext"></button></div>`);
    this.oDraw();
  },
  oDraw(){
    this.clearT();const o=this.o,c=o.list[o.i],secs=[0,24,22,20][c[6]];markSeen('os',GM.cases.indexOf(c));if(o.i)sfx.play('turn');
    $('ocase').textContent=`Case ${pad(o.i+1)} of ${o.list.length} · ${c[0]}`;
    $('opr').textContent=c[1];$('ofx').textContent=c[2];
    $('overd').innerHTML=c[3].map((v,k)=>`<button type="button" class="choice" data-act="ov" data-k="${k}"><span class="cl">${LET[k]}</span><span class="ct">${esc(v)}</span><span class="cm" aria-hidden="true"></span></button>`).join('');
    $('owhy').hidden=true;$('onext').hidden=true;
    const st=$('ostamp');st.className='seal2';st.textContent='';
    const d=$('docket');d.classList.remove('turn');void d.offsetWidth;d.classList.add('turn');
    const ck=$('clock'),f=$('clocki');ck.classList.remove('late');f.classList.remove('run','held');void f.offsetWidth;f.style.animationDuration=secs+'s';f.classList.add('run');
    o.t0=performance.now();o.secs=secs;o.open=true;
    const tickS=()=>{if(!o.open)return;const left=Math.ceil(o.secs-(performance.now()-o.t0)/1000);$('osecs').textContent=left+'s';if(left<=5)ck.classList.add('late');if(left>0)this.later(tickS,250)};tickS();
    this.later(()=>{if(o.open)this.oRule(-1)},secs*1000);
    this.say(`Case ${o.i+1}. Principle: ${c[1]} Facts: ${c[2]}`);
    const b=$('overd').querySelector('button');if(b&&document.activeElement&&document.activeElement.closest('#gm'))b.focus();
  },
  oRule(k){
    const o=this.o,c=o.list[o.i];if(!o.open)return;o.open=false;
    $('clocki').classList.add('held');$('osecs').textContent='';
    const left=Math.max(0,o.secs-(performance.now()-o.t0)/1000),ok=k===c[4];
    for(const b of $('overd').querySelectorAll('button')){const kk=+b.dataset.k;b.disabled=true;if(kk===c[4])b.classList.add('ok');else if(kk===k)b.classList.add('no')}
    const st=$('ostamp');st.textContent=ok?'Sustained':'Overruled';st.className='seal2 '+(ok?'win':'lose')+' press';
    let gain=0;
    if(ok){o.streak++;o.right++;o.top=Math.max(o.top,o.streak);gain=Math.round((100+left*10)*(1+Math.min(o.streak-1,5)*.2));o.score+=gain;sfx.play('stamp');sfx.play('right',160)}
    else{o.streak=0;o.lives--;sfx.play('stamp');sfx.play('wrong',160);
      const s=$('olives').children[2-o.lives];if(s)s.classList.add('x');const n=3-o.lives;$('olives').setAttribute('aria-label',`${n} ${n===1?'strike':'strikes'} of 3`)}
    o.log.push([c,ok,k<0]);
    const g=$('ogain');g.className='gain';void g.offsetWidth;if(gain){g.textContent='+'+gain;g.className='gain show'}
    $('ostreak').textContent=o.streak;$('omult').textContent=o.streak>1?'×'+(1+Math.min(o.streak-1,5)*.2).toFixed(1):'';
    this.count($('oscore'),o.score-gain,o.score);
    $('owhy').innerHTML=`<p class="dlab">${ok?'Correct':k<0?'Time expired':'Incorrect'}</p><p>${esc(c[5])}</p>`;$('owhy').hidden=false;
    const last=o.lives<=0||o.i===o.list.length-1;
    const nb=$('onext');nb.hidden=false;nb.querySelector('button').innerHTML=(last?'Read the judgment':'Next case')+' <span aria-hidden="true">→</span>';
    this.say(`${ok?'Sustained':'Overruled'}. ${ok?'Plus '+gain+' points. ':''}${c[5]}`);
    this.later(()=>nb.querySelector('button').focus(),300);
  },
  oNext(){const o=this.o;if(o.lives<=0||o.i===o.list.length-1)return this.oEnd();o.i++;this.oDraw()},
  oEnd(){
    const o=this.o;this.stop();this.mode='end';
    const nb=rec.best('obj',o.score)&&o.score>0,out=o.lives<=0;
    const rows=o.log.map(([c,ok,late],i)=>`<li class="${ok?'ok':'no'}"><span class="rn">${pad(i+1)}</span><span class="rt">${esc(c[0])} · ${esc(c[3][c[4]])}</span><span class="rv">${ok?'Sustained':late?'Time':'Overruled'}</span></li>`).join('');
    this.set('end',`${this.bar('Objection!','Judgment')}
<div class="judg"><p class="eyebrow">${out?'Hearing ended after three strikes':`All ${o.list.length} cases heard`}${o.area!=='All'?' · '+esc(o.area):''}</p>
<p class="jscore"><b id="jsc">0</b><span>points</span></p>
<p class="jline">${o.right} of ${o.log.length} rulings correct · best streak ${o.top}${nb?' · <em>new personal best</em>':` · personal best ${rec.get('obj')}`}</p>
<ol class="ledger">${rows}</ol>
<div class="jacts"><button class="gact" type="button" data-act="obj">Hear ten more <span aria-hidden="true">→</span></button><button class="glink" type="button" data-act="home">Back to games</button></div></div>`);
    this.count($('jsc'),0,o.score,800);sfx.play(out?'lose':'win');if(nb)sfx.play('cheer',450);
    this.say(`Judgment. ${o.score} points. ${o.right} of ${o.log.length} rulings correct.${nb?' New personal best.':''}`);
    this.el().querySelector('.gact').focus();
  },
  // ---------- Vocab Duel ----------
  duel(ri){
    this.stop();this.mode='duel';const R=RIVALS[ri]||RIVALS[1];
    this.d={R,ri,list:fresh('ws',GM.words,w=>w[0]).slice(0,10),i:0,me:100,foe:100,combo:0,top:0,right:0,log:[]};
    this.set('play-duel',`${this.bar('Vocab Duel','<span id="dround"></span>')}
<div class="sheet2"><div class="side me"><span class="sn">${esc(this.me)}</span><span class="sr2">You</span><b class="sv" id="hpmen">100</b><span class="sd" id="dmgme"></span><div class="sb"><i id="hpme"></i></div></div>
<span class="sv2" aria-hidden="true">v.</span>
<div class="side foe"><span class="sn">${esc(R.name)}</span><span class="sr2">${R.title}</span><b class="sv" id="hpfoen">100</b><span class="sd" id="dmgfoe"></span><div class="sb"><i id="hpfoe"></i></div></div></div>
<p class="status" id="think"><i></i><span id="thinkt"></span></p>
<article class="entry" id="wcard"><p class="hw" id="wword"></p><p class="ex" id="wsent"></p></article>
<div class="choices grid" id="dopts" role="group" aria-label="Meanings"></div>
<p class="dline" id="dline" aria-hidden="true"></p>`);
    this.dDraw();
  },
  dDraw(){
    this.clearT();const d=this.d,w=d.list[d.i];markSeen('ws',w[0]);if(d.i)sfx.play('turn');
    $('dround').textContent=`Word ${pad(d.i+1)} of ${d.list.length}`;
    $('wword').textContent=w[0];
    const s=w[1],at=s.toLowerCase().indexOf(w[0].toLowerCase());
    $('wsent').innerHTML='“'+(at<0?esc(s):esc(s.slice(0,at))+'<u>'+esc(s.slice(at,at+w[0].length))+'</u>'+esc(s.slice(at+w[0].length)))+'”';
    d.opts=shuffle([0,1,2,3]);
    $('dopts').innerHTML=d.opts.map((k,j)=>`<button type="button" class="choice" data-act="da" data-k="${k}"><span class="cl">${LET[j]}</span><span class="ct">${esc(w[2+k])}</span><span class="cm" aria-hidden="true"></span></button>`).join('');
    $('dline').textContent='';this.dStatus(`${d.R.name} is considering`,'on');
    const c=$('wcard');c.classList.remove('turn');void c.offsetWidth;c.classList.add('turn');
    d.open=true;d.foeOut=false;
    this.later(()=>this.dFoe(),d.R.min+Math.random()*(d.R.max-d.R.min));
    this.later(()=>{if(d.open)this.dEnd(-2)},15000);
    this.say(`Word ${d.i+1}: ${w[0]}. ${s}`);
    const b=$('dopts').querySelector('button');if(b&&document.activeElement&&document.activeElement.closest('#gm'))b.focus();
  },
  dStatus(t,cls){$('thinkt').textContent=t;$('think').className='status '+cls},
  dFoe(){
    const d=this.d;if(!d.open||d.foeOut)return;
    if(Math.random()<d.R.acc){this.dEnd(-1);return}
    d.foeOut=true;this.dStatus(`${d.R.name} answered incorrectly. The floor is yours.`,'out');
    this.say(`${d.R.name} answered incorrectly.`);
  },
  // who: 0..3 = your pick, -1 = opposing counsel got it first, -2 = nobody answered in time
  dEnd(who){
    const d=this.d,w=d.list[d.i];if(!d.open)return;d.open=false;
    for(const b of $('dopts').querySelectorAll('button')){b.disabled=true;if(+b.dataset.k===0)b.classList.add('ok');else if(+b.dataset.k===who)b.classList.add('no')}
    const mean=`“${w[0]}” means ${w[2].toLowerCase()}.`;let msg;
    if(who===0){d.right++;d.combo++;d.top=Math.max(d.top,d.combo);const dm=d.combo>=3?30:20;d.foe=Math.max(0,d.foe-dm);this.hit('foe',dm);
      msg=(d.combo>=3?'Three in a row, 30 points. ':'Correct. ')+mean;this.dStatus('Point to you','you');sfx.play('hit');sfx.play('right',120)}
    else{d.combo=0;const dm=who===-2?10:20;d.me=Math.max(0,d.me-dm);this.hit('me',dm);
      msg=(who===-1?`${d.R.name} answered first. `:who===-2?'Time expired. ':'Incorrect. ')+mean;this.dStatus(`Point to ${d.R.name}`,'them');sfx.play('wrong')}
    d.log.push([w,who===0?'you':'them']);
    $('dline').textContent=msg;this.say(msg+` Standing: you ${d.me}, ${d.R.name} ${d.foe}.`);
    const over=d.me<=0||d.foe<=0||d.i===d.list.length-1;
    this.later(()=>{if(over)this.dOver();else{d.i++;this.dDraw()}},over?1500:2000);
  },
  hit(to,dm){
    const d=this.d,v=to==='me'?d.me:d.foe;
    $('hpme').style.width=d.me+'%';$('hpfoe').style.width=d.foe+'%';
    this.count($(to==='me'?'hpmen':'hpfoen'),v+dm,v,400);
    const n=$(to==='me'?'dmgme':'dmgfoe');n.className='sd';void n.offsetWidth;n.textContent='−'+dm;n.className='sd show';
  },
  dOver(){
    const d=this.d;this.stop();this.mode='end';
    const res=d.me>d.foe?'win':d.me<d.foe?'lose':'draw';
    if(res==='win')rec.put('dw',rec.get('dw')+1);if(res==='lose')rec.put('dl',rec.get('dl')+1);
    const rows=d.log.map(([w,who],i)=>`<li class="${who==='you'?'ok':'no'}"><span class="rn">${pad(i+1)}</span><span class="rt"><b>${esc(w[0])}</b> ${esc(w[2].toLowerCase())}</span><span class="rv">${who==='you'?'You':esc(d.R.name)}</span></li>`).join('');
    const head={win:'Decided in your favour',lose:`Decided for ${d.R.name}`,draw:'No decision: a draw'}[res];
    this.set('end',`${this.bar('Vocab Duel','Result')}
<div class="judg"><p class="eyebrow">Against ${esc(d.R.name)}, ${d.R.title}</p>
<p class="jhead ${res}">${head}</p>
<p class="jscore duo"><b>${d.me}</b><span>to</span><b>${d.foe}</b></p>
<p class="jline">${d.right} of ${d.log.length} words correct · longest run ${d.top} · record ${rec.get('dw')}–${rec.get('dl')}</p>
<ol class="ledger">${rows}</ol>
<div class="jacts"><button class="gact" type="button" data-act="duel" data-r="${d.ri}">Rematch <span aria-hidden="true">→</span></button><button class="glink" type="button" data-act="home">Back to games</button></div></div>`);
    sfx.play(res==='lose'?'lose':'win');if(res==='win')sfx.play('cheer',450);
    this.say(`${head}. ${d.me} to ${d.foe}. ${d.right} words correct.`);
    this.el().querySelector('.gact').focus();
  },
  // ---------- Passage practice, CLAT style: read the booklet, fill the OMR sheet, see the result at the end ----------
  psg(){
    this.stop();this.mode='psg';
    const pick=fresh('ps',GM.passages,x=>x.id)[0];markSeen('ps',pick.id);
    const n=pick.qs.length,total=70*n;
    // Options are shuffled for each attempt, so the answer letter changes from one attempt to the next.
    this.p={P:pick,orders:pick.qs.map(()=>shuffle([0,1,2,3])),marks:Array(n).fill(-1),total,t0:performance.now(),open:true,confirm:false};
    const P=this.p,mm=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
    this.set('play-psg omr-mode',`${this.bar('Passage practice','<span>'+esc(pick.area)+'</span>')}
<div class="omrgrid">
<section class="booklet" aria-label="Question booklet">
<p class="phead">Passage <span>(Questions 1 to ${n})</span></p><h3>${esc(pick.title)}</h3>
<div class="ptextb">${pick.text.map(t=>`<p>${esc(t)}</p>`).join('')}</div>
<ol class="bqs">${pick.qs.map((q,i)=>`<li id="bq${i}"><p class="pquestion"><b>${i+1}.</b> ${esc(q[0])}</p><ol class="bopts">${P.orders[i].map((k,j)=>`<li><span class="pl">(${LET[j]})</span> ${esc(q[1][k])}</li>`).join('')}</ol></li>`).join('')}</ol>
</section>
<aside class="omr" aria-label="Answer sheet">
<div class="omrhead"><b>Answer sheet</b><span class="etimer" id="ptimer" role="timer" aria-label="Time left"><i class="clock"><i id="pclocki"></i></i><b id="psecs">${mm(total)}</b></span></div>
<p class="omrnote">Fill one bubble for each question. Tap a filled bubble again to clear it.</p>
<ol class="omrrows">${pick.qs.map((q,i)=>`<li id="orow${i}"><button type="button" class="onum" data-act="pgo" data-q="${i}" aria-label="Go to question ${i+1}">${i+1}</button><span class="bubbles" role="radiogroup" aria-label="Question ${i+1}">${[0,1,2,3].map(j=>`<button type="button" class="bub" role="radio" aria-checked="false" aria-label="Question ${i+1}, option ${LET[j]}" data-act="pf" data-q="${i}" data-j="${j}"><span>${LET[j]}</span></button>`).join('')}</span></li>`).join('')}</ol>
<div class="omrbar" aria-hidden="true"><i id="pbar"></i></div><p class="omrcount" id="pcount">0 of ${n} answered</p><span class="omrstamp" id="pstamp" aria-hidden="true">Submitted</span>
<button class="gact psub" type="button" data-act="psub" id="omrsub">Submit answer sheet</button>
<p class="pmark">Marking: +1 right, −0.25 wrong, 0 for a blank.</p>
</aside></div>`);
    const f=$('pclocki');f.style.animationDuration=total+'s';f.classList.add('run');
    const tick=()=>{if(!P.open)return;const left=Math.max(0,Math.ceil(total-(performance.now()-P.t0)/1000));$('psecs').textContent=mm(left);$('ptimer').classList.toggle('late',left<=30);if(left>0)this.later(tick,250)};tick();
    this.later(()=>{if(P.open)this.pSubmit(true)},total*1000);
    this.say(`Passage practice. ${n} questions, ${mm(total)} minutes. Read the passage and fill the answer sheet.`);
  },
  pFill(i,j){
    const P=this.p;if(!P||!P.open)return;
    P.marks[i]=P.marks[i]===j?-1:j;P.confirm=false;
    for(const b of document.querySelectorAll(`.bub[data-q="${i}"]`)){const on=+b.dataset.j===P.marks[i];b.classList.toggle('on',on);b.setAttribute('aria-checked',on)}
    const done=P.marks.filter(m=>m>=0).length;$('pcount').textContent=`${done} of ${P.marks.length} answered`;$('omrsub').textContent='Submit answer sheet';
    $('pbar').style.width=(100*done/P.marks.length)+'%';$('orow'+i).classList.toggle('done',P.marks[i]>=0);
    const bq=$('bq'+i);bq.classList.remove('flash');void bq.offsetWidth;if(P.marks[i]>=0)bq.classList.add('flash');
    sfx.play('hit');
  },
  pSubmit(auto){
    const P=this.p;if(!P||!P.open)return;
    const blank=P.marks.filter(m=>m<0).length;
    if(!auto&&blank&&!P.confirm){P.confirm=true;$('omrsub').textContent=`${blank} left blank. Submit anyway?`;this.say(`${blank} questions are blank. Press submit again to submit anyway.`);return}
    P.open=false;this.clearT();
    $('pstamp').classList.add('press');sfx.play('stamp');for(const b of document.querySelectorAll('.bub,.onum,#omrsub'))b.disabled=true;
    this.later(()=>this.pResult(auto),calm()?150:850);
  },
  pResult(auto){
    const P=this.p;this.stop();this.mode='end';
    const qs=P.P.qs,n=qs.length,used=Math.min(P.total,Math.round((performance.now()-P.t0)/1000));
    let score=0,right=0,wrong=0;
    const res=qs.map((q,i)=>{const pos=P.orders[i].indexOf(q[2]),m=P.marks[i],ok=m===pos;if(m<0)return{q,i,pos,m,mark:0};if(ok){right++;score+=1}else{wrong++;score-=.25}return{q,i,pos,m,mark:ok?1:-.25}});
    rec.put('pdone',rec.get('pdone')+1);
    const bub=(j,cls)=>`<span class="kb ${cls}">${LET[j]}</span>`;
    const rows=res.map(r=>`<li class="${r.mark>0?'ok':'no'}"><span class="rn">${r.i+1}</span><span class="rt">${esc(r.q[0])}<span class="keyline">Your answer ${r.m<0?'<span class="kb blank">–</span>':bub(r.m,r.mark>0?'right':'wrong')} Correct ${bub(r.pos,'right')} <em>${esc(r.q[1][r.q[2]])}</em></span><small>${esc(r.q[3])}</small></span><span class="rv">${r.mark>0?'+1':r.mark<0?'−0.25':'0'}</span></li>`).join('');
    this.set('end',`${this.bar('Passage practice','Result')}
<div class="judg"><p class="eyebrow">${esc(P.P.title)}${auto?', submitted when time ran out':''}</p>
<div class="pres"><svg class="pring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="pr-bg"/><circle cx="60" cy="60" r="52" class="pr-fg" id="pring" style="--p:${right/n}"/></svg><div class="pres-t"><p class="jscore"><b id="psc">0</b><span>out of ${n}</span></p><p class="pacc">${Math.round(100*right/n)}% accuracy</p></div></div>
<p class="jline">${right} right, ${wrong} wrong, ${n-right-wrong} blank. Time used ${Math.floor(used/60)}:${String(used%60).padStart(2,'0')} of ${Math.floor(P.total/60)}:${String(P.total%60).padStart(2,'0')}.</p>
<h3 class="akey">Answer key</h3>
<ol class="ledger pledger">${rows}</ol>
<div class="jacts"><button class="gact" type="button" data-act="psg">Next passage <span aria-hidden="true">→</span></button><button class="glink" type="button" data-act="home">Back to games</button></div></div>`);
    sfx.play(score>=n*.75?'win':score>0?'right':'lose');if(score===n)sfx.play('cheer',400);
    const ps=$('psc');if(calm())ps.textContent=fmtScore(score);else{const t0=performance.now(),run=t=>{const k=Math.min(1,(t-t0)/900),v=score*(1-Math.pow(1-k,3));ps.textContent=fmtScore(Math.round(v*4)/4);if(k<1&&ps.isConnected)requestAnimationFrame(run)};requestAnimationFrame(run)}
    this.say(`Result: ${fmtScore(score)} out of ${n}. ${right} right, ${wrong} wrong, ${n-right-wrong} blank.`);
    this.el().querySelector('.gact').focus({preventScroll:true});this.el().scrollIntoView({behavior:calm()?'auto':'smooth',block:'start'});
  },
  count(el,from,to,ms=450){
    if(from===to){el.textContent=to;return}
    const t0=performance.now(),step=now=>{const p=Math.min(1,(now-t0)/ms);el.textContent=Math.round(from+(to-from)*(1-Math.pow(1-p,3)));if(p<1&&el.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step);
  },
};
$('gm').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  const a=b.dataset.act;
  if(a==='sfx'){sfx.toggle();b.outerHTML=game.sfxBtn();if(sfx.on)(sfx.load()||Promise.resolve()).then(()=>sfx.play('right'));return}
  if(a==='obj'||a==='duel'||a==='psg')sfx.load();
  if(a==='psg')return game.psg();
  if(a==='pf')return game.pFill(+b.dataset.q,+b.dataset.j);
  if(a==='psub')return game.pSubmit(false);
  if(a==='pgo'){const q=$('bq'+b.dataset.q);if(q){q.scrollIntoView({behavior:calm()?'auto':'smooth',block:'center'});q.classList.remove('flash');void q.offsetWidth;q.classList.add('flash')}return}
  if(a==='area'){rec.put('oarea',b.dataset.a);for(const x of b.parentNode.children)x.setAttribute('aria-pressed',x===b);return}
  if(a==='home')return game.home();
  if(a==='obj')return game.obj();
  if(a==='duel')return game.duel(+b.dataset.r);
  if(a==='ov')return game.oRule(+b.dataset.k);
  if(a==='onext')return game.oNext();
  if(a==='da'&&game.d&&game.d.open)return game.dEnd(+b.dataset.k);
});
document.addEventListener('keydown',e=>{
  if(tab!=='gm'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea'))return;
  const k=e.key.toLowerCase();if(k.length!==1)return;
  const n='1234'.includes(k)?+k-1:'abcd'.indexOf(k);if(n<0)return;
  const box=game.mode==='obj'&&game.o.open?$('overd'):game.mode==='duel'&&game.d.open?$('dopts'):null;if(!box)return;
  const b=box.querySelectorAll('button')[n];if(b){e.preventDefault();b.click()}
});
// ---- signed-out landing: today's case, live numbers and a study plan line ----
const istDay=()=>new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10);
const dayPool=GM.cases.filter(c=>c[6]<=2);
const dayCase=day=>{let h=0;for(const ch of day)h=(h*31+ch.charCodeAt(0))>>>0;return dayPool[h%dayPool.length]};
const demo={extra:false,last:null,
  saved(){try{const o=JSON.parse(localStorage.getItem('clat-daily'));return o&&o.day===istDay()&&Number.isInteger(o.k)?o:null}catch(e){return null}},
  show(c,extra){
    this.c=c;this.extra=extra;
    $('todayh').textContent=extra?'Practice case':'Today’s case';
    $('todaydate').textContent=extra?'':new Date(Date.now()+5.5*3600e3).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});
    $('trycase').innerHTML=`<article class="docket"><div class="dk"><p class="dlab">Principle</p><p class="pr">${esc(c[1])}</p><p class="dlab">Facts</p><p class="fx">${esc(c[2])}</p></div><span class="seal2" id="dmst" aria-hidden="true"></span></article>
<div class="choices" role="group" aria-label="Your ruling">${c[3].map((v,k)=>`<button type="button" class="choice" data-k="${k}"><span class="cl">${LET[k]}</span><span class="ct">${esc(v)}</span><span class="cm" aria-hidden="true"></span></button>`).join('')}</div>
<div class="note" id="dmnote" hidden></div>
<div class="verdict-stat" id="dmstat" hidden></div>
<div class="tryact" id="dmact" hidden><a class="gact" href="/api/google">Sign in to play ten more cases</a><button type="button" class="glink" id="dmnext">Try a practice case</button></div>
<p class="sr" id="dmsay" aria-live="polite"></p>`;
  },
  rule(k,fromSave){
    const c=this.c,box=$('trycase');if(box.querySelector('.choice:disabled'))return;const ok=k===c[4];
    for(const b of box.querySelectorAll('.choice')){const kk=+b.dataset.k;b.disabled=true;if(kk===c[4])b.classList.add('ok');else if(kk===k)b.classList.add('no')}
    const st=$('dmst');st.textContent=ok?'Sustained':'Overruled';st.className='seal2 '+(ok?'win':'lose')+(fromSave?' shown':' press');if(fromSave)st.style.opacity='.92';
    $('dmnote').innerHTML=`<p class="dlab">${ok?'Correct':'Incorrect'}</p><p>${esc(c[5])}</p>`;$('dmnote').hidden=false;$('dmact').hidden=false;
    $('dmsay').textContent=(ok?'Sustained. ':'Overruled. ')+c[5];
    if(this.extra)return;
    if(!fromSave){try{localStorage.setItem('clat-daily',JSON.stringify({day:istDay(),k}))}catch(e){}}
    api('daily',fromSave?'GET':'POST',fromSave?undefined:{correct:ok}).then(r=>this.stat(r,ok)).catch(()=>{});
  },
  stat(r,ok){
    const box=$('dmstat');if(!box)return;
    const pct=r.total?Math.round(100*r.right/r.total):0;
    box.innerHTML=r.total>=5
      ?`<p><b>${pct}%</b> of ${r.total} students got today’s case right${ok?', and so did you.':'. You’ll get the next one.'} A new case comes up tomorrow.</p><div class="vbar" aria-hidden="true"><i></i></div>`
      :`<p>${ok?'Right, and':'Not this time, but'} you’re one of the first to rule on today’s case. Come back tomorrow for a new one.</p>`;
    box.hidden=false;const i=box.querySelector('.vbar i');if(i)requestAnimationFrame(()=>requestAnimationFrame(()=>{i.style.width=pct+'%'}));
  },
};
if($('trycase')){
  demo.show(dayCase(istDay()),false);
  const sv=demo.saved();if(sv&&sv.k<demo.c[3].length)demo.rule(sv.k,true);
  $('trybtn').addEventListener('click',()=>{$('today').scrollIntoView({behavior:calm()?'auto':'smooth',block:'start'});const b=$('trycase').querySelector('.choice:not(:disabled)')||$('trycase').querySelector('button,a');if(b)b.focus({preventScroll:true})});
  $('trycase').addEventListener('click',e=>{const b=e.target.closest('.choice');if(b)return demo.rule(+b.dataset.k,false);
    if(e.target.closest('#dmnext')){let c;do{c=GM.cases[Math.random()*GM.cases.length|0]}while(GM.cases.length>2&&(c===demo.c||c===dayCase(istDay())));demo.show(c,true);$('trycase').querySelector('.choice').focus()}});
}
// Signed-out extras: a plan line under the countdown and live numbers next to the button.
const landing={
  run(){
    if(document.body.classList.contains('in'))return;
    const d=Math.ceil((EXAM-Date.now())/864e5),study=d-60;
    if(study>TOP.length){const per=Math.max(1,Math.floor(study/TOP.length));$('plan').textContent=`Start today and one topic every ${per} days covers the whole syllabus, with two months left to revise.`;$('plan').hidden=false}
    api('stats').then(r=>{
      const parts=[];
      if(r.students>=25)parts.push(`<b>${r.students.toLocaleString('en-IN')}</b> students on the board`);
      if(r.msgs>=10)parts.push(`<b>${r.msgs.toLocaleString('en-IN')}</b> messages in the study room today`);
      if(r.topics>=20)parts.push(`<b>${r.topics.toLocaleString('en-IN')}</b> topics finished this week`);
      if(parts.length){$('live').innerHTML=parts.map(p=>`<span>${p}</span>`).join('');$('live').hidden=false}
    }).catch(()=>{});
  },
};
