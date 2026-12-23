/* Bouncing Dot: Hexshift — standalone, offline-first arcade game. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const COLORS = ['#ff865e','#ffe379','#66dfa0','#63c9fa','#ec80e5','#aa92ff'];
  const SKINS = [
    {id:'comet',name:'Comet',color:'#72efff',cost:0},
    {id:'sunrise',name:'Sunrise',color:'#ffc376',cost:45},
    {id:'mint',name:'Mint',color:'#7af4b7',cost:70},
    {id:'rose',name:'Rose',color:'#ff91c6',cost:100},
    {id:'nova',name:'Nova',color:'#b9a3ff',cost:140},
    {id:'ember',name:'Ember',color:'#ff8869',cost:180}
  ];
  const MODE = {classic:'CLASSIC',rush:'RUSH',zen:'ZEN',daily:'DAILY RUN'};
  const KEY = 'bouncing-dot-hexshift-v1';
  const dayKey = () => new Date().toISOString().slice(0,10);
  const defaults = () => ({coins:0,bests:{classic:0,rush:0,zen:0},dailyDate:dayKey(),dailyBest:0,unlocked:['comet'],skin:'comet',sound:true,haptics:true,motion:true,stats:{rounds:0,hits:0,comboMax:0,totalScore:0},quests:{date:dayKey(),rounds:0,hits:0,combo:0,claimed:[]}});
  const safeNumber = n => Number.isFinite(Number(n)) ? Math.max(0,Math.min(1e9,Math.floor(Number(n)))) : 0;
  function load() {
    const base = defaults();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (!raw || typeof raw !== 'object') return base;
      base.coins = safeNumber(raw.coins);
      for (const mode of Object.keys(base.bests)) base.bests[mode] = safeNumber(raw.bests?.[mode]);
      if (raw.dailyDate === dayKey()) base.dailyBest = safeNumber(raw.dailyBest);
      base.unlocked = SKINS.filter(s => s.id === 'comet' || raw.unlocked?.includes(s.id)).map(s => s.id);
      base.skin = base.unlocked.includes(raw.skin) ? raw.skin : 'comet';
      for (const flag of ['sound','haptics','motion']) if (typeof raw[flag] === 'boolean') base[flag] = raw[flag];
      for (const stat of Object.keys(base.stats)) base.stats[stat] = safeNumber(raw.stats?.[stat]);
      if (raw.quests?.date === dayKey()) {
        for (const stat of ['rounds','hits','combo']) base.quests[stat] = safeNumber(raw.quests[stat]);
        base.quests.claimed = [0,1,2].filter(i => raw.quests.claimed?.includes(i));
      }
    } catch (_) { /* Storage may be disabled or an older value may be malformed. */ }
    return base;
  }
  const data = load();
  const save = () => { try { localStorage.setItem(KEY,JSON.stringify(data)); } catch (_) {} };
  function refreshDay() {
    if (data.dailyDate !== dayKey()) {data.dailyDate=dayKey();data.dailyBest=0;}
    if (data.quests.date !== dayKey()) data.quests={date:dayKey(),rounds:0,hits:0,combo:0,claimed:[]};
    save();
  }
  function seeded(seed) { let x=seed>>>0; return () => {x+=0x6D2B79F5;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}; }
  function hash(s) {let n=2166136261;for(const c of s){n=Math.imul(n^c.charCodeAt(0),16777619);}return n>>>0;}
  const canvas=$('arena'), ctx=canvas.getContext('2d',{alpha:false});
  let width=0,height=0,dpr=1,frame=0,lastTime=0,toastTimer=0,audio=null,modalType='',game=null,particles=[];
  const reduced = () => !data.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  function currentSkin() {return SKINS.find(s=>s.id===data.skin)||SKINS[0];}
  function notify(message) {const t=$('toast');t.textContent=message;t.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),2500);}
  function updateHome() {
    refreshDay();$('coins').textContent=data.coins.toLocaleString();
    document.querySelectorAll('[data-best]').forEach(e=>e.textContent=(e.dataset.best==='daily'?data.dailyBest:data.bests[e.dataset.best]||0).toLocaleString());
    const q=[{label:'Play 3 rounds',value:data.quests.rounds,target:3},{label:'Catch 12 dots',value:data.quests.hits,target:12},{label:'Reach a 5-dot combo',value:data.quests.combo,target:5}];
    $('quests').innerHTML=q.map((item,i)=>`<div class="quest"><div><b>${item.label}</b><small>${Math.min(item.value,item.target)} / ${item.target} · +${[15,20,25][i]} sparks</small><div class="bar"><i style="width:${Math.min(100,100*item.value/item.target)}%"></i></div></div><button data-claim="${i}" ${item.value<item.target||data.quests.claimed.includes(i)?'disabled':''}>${data.quests.claimed.includes(i)?'✓ Done':'Claim'}</button></div>`).join('');
  }
  function updateHud() {
    if (!game) return;
    $('modeLabel').textContent=`${MODE[game.mode]} · WAVE ${1+Math.floor(game.hits/8)}`;$('score').textContent=game.score.toLocaleString();
    $('combo').textContent=`×${Math.min(4,1+Math.floor(game.combo/5))}`;
    $('lives').classList.toggle('hidden',game.mode==='rush'||game.mode==='zen');
    $('lives').textContent='♥ '.repeat(game.lives).trim() || '♡';
    $('timer').classList.toggle('hidden',game.mode!=='rush');
    $('timer').textContent=Math.ceil(game.time).toString()+'s';
  }
  function setScreen(isPlaying){$('home').classList.toggle('hidden',isPlaying);$('play').classList.toggle('hidden',!isPlaying);}
  function showModal(type,html){modalType=type;$('modalBody').innerHTML=html;$('modal').classList.remove('hidden');$('modal').setAttribute('aria-hidden','false');$('modalClose').focus();}
  function closeModal(){const type=modalType;modalType='';$('modal').classList.add('hidden');$('modal').setAttribute('aria-hidden','true');if(game&&game.phase==='paused'){game.phase='playing';lastTime=performance.now();frame=requestAnimationFrame(tick);}if(type==='result') home();}
  function haptic(kind='light'){if(!data.haptics)return;try{const t=window.Telegram?.WebApp;if(t?.HapticFeedback)t.HapticFeedback.impactOccurred(kind);else navigator.vibrate?.(kind==='heavy'?25:10);}catch(_){}}
  function tone(freq,duration=.08,kind='sine',volume=.055){if(!data.sound)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;osc.type=kind;osc.frequency.setValueAtTime(freq,now);gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration);osc.connect(gain).connect(audio.destination);osc.start(now);osc.stop(now+duration);}catch(_){}}
  function resize(){const box=canvas.getBoundingClientRect();if(box.width<1||box.height<1)return;dpr=Math.min(devicePixelRatio||1,2);width=box.width;height=box.height;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
  function spawn(){if(!game)return;const n=game.spawned++;let color=Math.floor(game.rng()*6);if(n>0&&color===game.previous&&game.rng()<.7)color=(color+1+Math.floor(game.rng()*5))%6;game.previous=color;game.orb={color,prism:n>0&&n%9===0,progress:0,duration:Math.max(.96,2.5-n*.032),trail:[]};}
  function start(mode){if(!MODE[mode])return;refreshDay();modalType='';$('modal').classList.add('hidden');$('modal').setAttribute('aria-hidden','true');const seed=mode==='daily'?hash(dayKey()):Math.floor(Math.random()*0xffffffff);game={mode,phase:'playing',score:0,combo:0,lives:3,time:45,rotation:0,angle:0,spawned:0,previous:-1,hits:0,earned:0,rewarded:false,rng:seeded(seed),orb:null,flash:0,feedback:'',feedbackTime:0,elapsed:0};particles=[];spawn();setScreen(true);updateHud();resize();lastTime=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(tick);tone(440);haptic();}
  function home(){if(game&&game.phase!=='finished')complete(true);game=null;particles=[];setScreen(false);updateHome();cancelAnimationFrame(frame);}
  function rotate(direction){if(!game||game.phase!=='playing')return;game.rotation+=direction;haptic();tone(270+((game.rotation%6+6)%6)*35,.045,'triangle',.022);}
  function burst(color,count=15){if(reduced())return;const x=width/2,r=Math.min(width*.435,height*.405,215),y=height*.53-r*.866;for(let i=0;i<count;i++){const a=Math.PI*2*i/count+Math.random()*.3,s=45+Math.random()*135;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.48+Math.random()*.35,max:.8,color});}}
  function collision(){const orb=game.orb,top=((6-(game.rotation%6))%6);const good=orb.prism||orb.color===top;
    if(good){game.hits++;data.stats.hits++;data.quests.hits++;game.combo++;data.stats.comboMax=Math.max(data.stats.comboMax,game.combo);data.quests.combo=Math.max(data.quests.combo,game.combo);const multi=Math.min(4,1+Math.floor((game.combo-1)/5));const points=(orb.prism?20:10)*multi;game.score+=points;const sparks=orb.prism?4:1;data.coins+=sparks;game.earned+=sparks;game.feedback=orb.prism?'PRISM BONUS':game.combo>=5&&game.combo%5===0?`${game.combo} STREAK!`:`+${points}`;game.flash=.2;burst(orb.prism?'#fff':COLORS[orb.color],orb.prism?22:13);tone(460+game.combo*24,.12,'sine',.07);haptic('light');if(game.mode==='rush')game.time=Math.min(60,game.time+.55);if(game.combo===5||game.combo===10)notify(`${game.combo} in a row · keep it going!`);if(game.hits%8===0)notify(`Wave ${1+game.hits/8} · the pace is rising!`);
    }else{game.combo=0;game.flash=.35;game.feedback=game.mode==='zen'?'TRY AGAIN':'MISS';tone(150,.22,'sawtooth',.035);haptic('heavy');if(game.mode==='rush')game.time=Math.max(0,game.time-3);else if(game.mode!=='zen')game.lives--;}
    game.feedbackTime=.65;save();updateHud();if(game.lives<=0||game.time<=0){complete(false);return;}spawn();
  }
  function complete(early){if(!game||game.phase==='finished')return;game.phase='finished';data.stats.rounds++;data.quests.rounds++;data.stats.totalScore+=game.score;let best=false;const key=game.mode;if(key==='daily'){if(game.score>data.dailyBest){data.dailyBest=game.score;best=true;}}else if(game.score>data.bests[key]){data.bests[key]=game.score;best=true;}
    const bonus=Math.floor(game.score/100);data.coins+=bonus;save();updateHome();if(early)return;const title=best&&game.score>0?'New personal best!':game.mode==='rush'?'Time is up!':'Round complete';showModal('result',`<span class="sub">${MODE[key]} · ${game.hits} CATCHES</span><h2 id="modalTitle">${title}</h2><div class="big-score">${game.score.toLocaleString()}</div><p>${game.score>0?'Every match makes the next one sweeter.':'The next dot is yours. Give it another shot.'}</p><div class="stats"><span class="stat">Best<b>${(key==='daily'?data.dailyBest:data.bests[key]).toLocaleString()}</b></span><span class="stat">Sparks earned<b>+${game.earned+bonus}</b></span><span class="stat">Dots caught<b>${game.hits}</b></span></div><div class="modal-actions"><button class="secondary" data-action="home">Home</button><button class="primary" data-action="retry">Play again</button></div>${window.BouncingDotAds?.available() ? '<button class="share-row" data-action="reward">Watch ad for +15 cosmetic sparks</button>':''}<button class="share-row" data-action="share">Share this score</button>`);haptic('heavy');
  }
  function pause(){if(!game||game.phase!=='playing')return;game.phase='paused';cancelAnimationFrame(frame);showModal('pause',`<span class="sub">${MODE[game.mode]}</span><h2 id="modalTitle">Taking a breather?</h2><p>Your round is paused. The dot will wait for you.</p><div class="stats"><span class="stat">Score<b>${game.score.toLocaleString()}</b></span><span class="stat">Combo<b>${game.combo}</b></span></div><div class="modal-actions"><button class="secondary" data-action="home">End run</button><button class="primary" data-action="resume">Resume →</button></div>`);}
  function tutorial(){showModal('tutorial',`<span class="sub">HOW TO PLAY</span><h2 id="modalTitle">Match the dot.</h2><p>Each dot heads toward the <b style="color:#72efff">top edge</b> of your hexagon. Rotate the ring until that edge has the same color or number as the dot.</p><p>Tap left or right, swipe, or use ← and →. Matching builds a combo and earns sparks. A white prism dot marked ✦ matches any edge.</p><p>Classic and Daily give you 3 lives. Rush gives you 45 seconds; misses cost time. Zen is for practice.</p><div class="modal-actions"><button class="secondary" data-action="close">Got it</button><button class="primary" data-action="play-classic">Try classic →</button></div>`);}
  function settings(){if(game?.phase==='playing'){game.phase='paused';cancelAnimationFrame(frame);}showModal('settings',`<span class="sub">MAKE IT YOURS</span><h2 id="modalTitle">Settings</h2><div class="settings-row"><span>Sound<small>Soft arcade feedback</small></span><button class="toggle ${data.sound?'on':''}" data-toggle="sound">${data.sound?'ON':'OFF'}</button></div><div class="settings-row"><span>Haptics<small>On supported devices</small></span><button class="toggle ${data.haptics?'on':''}" data-toggle="haptics">${data.haptics?'ON':'OFF'}</button></div><div class="settings-row"><span>Motion effects<small>System reduced motion is respected</small></span><button class="toggle ${data.motion?'on':''}" data-toggle="motion">${data.motion?'ON':'OFF'}</button></div><div class="modal-actions"><button class="secondary" data-action="tutorial">How to play</button><button class="primary" data-action="close">Done</button></div>`);}
  function collection(){showModal('collection',`<span class="sub">YOUR EARNED SPARKS · ${data.coins}</span><h2 id="modalTitle">Glow collection</h2><p>Choose your dot's trail glow. The dot's target color and number remain clear.</p><div class="skin-grid">${SKINS.map(s=>`<button class="skin ${s.id===data.skin?'active':''}" data-skin="${s.id}"><span class="swatch" style="color:${s.color}"></span><span><b>${s.name}</b><small>${data.unlocked.includes(s.id)?s.id===data.skin?'Equipped':'Owned':`${s.cost} sparks`}</small></span></button>`).join('')}</div><div class="modal-actions"><button class="primary" data-action="close">Back to game</button></div>`);}
  function milestones(){const s=data.stats;const items=[['First bounce','Catch your first dot',s.hits>=1],['Color pilot','Catch 30 dots',s.hits>=30],['Combo keeper','Reach a 10-dot streak',s.comboMax>=10],['Arcade regular','Play 20 rounds',s.rounds>=20],['Century club','Score 100+ in one run',Math.max(...Object.values(data.bests),data.dailyBest)>=100]];showModal('milestones',`<span class="sub">${items.filter(i=>i[2]).length} / ${items.length} COMPLETE</span><h2 id="modalTitle">Milestones</h2><p>Little goals for your next run. Progress stays on this device.</p>${items.map(([name,desc,done])=>`<div class="milestone ${done?'':'dim'}"><span class="symbol">${done?'✦':'◇'}</span><span><b>${name}</b><small>${desc}</small></span></div>`).join('')}<div class="modal-actions"><button class="primary" data-action="close">Keep playing</button></div>`);}
  function progress(){updateHome();showModal('progress',`<span class="sub">YOUR ARCADE</span><h2 id="modalTitle">Progress</h2><p>Play, catch, collect sparks. Everything here is earned in game.</p><div class="stats"><span class="stat">Best classic<b>${data.bests.classic}</b></span><span class="stat">Dots caught<b>${data.stats.hits}</b></span><span class="stat">Sparks<b>${data.coins}</b></span></div><span class="sub">TODAY'S GOALS</span>${$('quests').innerHTML}<div class="modal-actions"><button class="secondary" data-action="milestones">Milestones</button><button class="primary" data-action="close">Done</button></div>`);}
  async function shareScore(){if(!game)return;const url=location.href.split('#')[0],text=`I scored ${game.score} in Bouncing Dot: Hexshift. Can you beat it?`;try{if(navigator.share){await navigator.share({title:'Bouncing Dot: Hexshift',text,url});return;}await navigator.clipboard.writeText(`${text} ${url}`);notify('Score link copied');}catch(e){if(e?.name!=='AbortError')notify('Sharing is unavailable here');}}
  function tick(now){if(!game||game.phase==='finished')return;const dt=Math.min(.05,Math.max(0,(now-lastTime)/1000));lastTime=now;if(game.phase==='playing'){game.elapsed+=dt;if(game.mode==='rush'){game.time=Math.max(0,game.time-dt);$('timer').textContent=Math.ceil(game.time)+'s';if(game.time<=0){complete(false);return;}}if(game.orb){game.orb.progress+=dt/game.orb.duration;game.orb.trail.push(game.orb.progress);if(game.orb.trail.length>7)game.orb.trail.shift();if(game.orb.progress>=1)collision();}if(game.phase==='finished')return;game.feedbackTime=Math.max(0,game.feedbackTime-dt);game.flash=Math.max(0,game.flash-dt);}
    const target=game.rotation*Math.PI/3;game.angle+= (target-game.angle)*Math.min(1,dt*(reduced()?100:15));particles=particles.filter(p=>p.life>0);for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}render(now/1000);frame=requestAnimationFrame(tick);
  }
  function render(time){if(!game||!width||!height)return;const x=width/2,y=height*.53,r=Math.min(width*.435,height*.405,215);ctx.fillStyle='#111a35';ctx.fillRect(0,0,width,height);
    const glow=ctx.createRadialGradient(x,y,10,x,y,Math.max(width,height)*.65);glow.addColorStop(0,'#314371');glow.addColorStop(.43,'#1a284d');glow.addColorStop(1,'#111a35');ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#ffffff09';ctx.lineWidth=1;for(let i=1;i<=4;i++){ctx.beginPath();ctx.arc(x,y,r*(.39+i*.25),0,Math.PI*2);ctx.stroke();}
    for(let i=0;i<22;i++){const sx=((i*97)%width),sy=((i*173)%height);ctx.fillStyle='#ffffff'+(i%4===0?'2b':'12');ctx.fillRect(sx,sy,1.4,1.4);}
    ctx.save();ctx.translate(x,y);ctx.rotate(game.angle);for(let i=0;i<6;i++){const a=-Math.PI*2/3+i*Math.PI/3,b=a+Math.PI/3,ax=Math.cos(a)*r,ay=Math.sin(a)*r,bx=Math.cos(b)*r,by=Math.sin(b)*r;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.strokeStyle=COLORS[i]+'4a';ctx.lineWidth=23;ctx.lineCap='round';ctx.stroke();ctx.shadowColor=COLORS[i];ctx.shadowBlur=24;ctx.strokeStyle=COLORS[i];ctx.lineWidth=11;ctx.stroke();ctx.shadowBlur=0;}ctx.restore();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 12px system-ui';for(let i=0;i<6;i++){const a=-Math.PI/2+(i*Math.PI/3)+game.angle,mx=x+Math.cos(a)*r*.75,my=y+Math.sin(a)*r*.75;ctx.fillStyle='#07132bd9';ctx.beginPath();ctx.arc(mx,my,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(String(i+1),mx,my+.5);}
    ctx.strokeStyle='#d8eaff9c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-24,y-r*.92-24);ctx.lineTo(x,y-r*.92-37);ctx.lineTo(x+24,y-r*.92-24);ctx.stroke();
    if(game.orb){const orb=game.orb,p=Math.max(0,Math.min(1,orb.progress)),oy=y-r*.866*(.08+p*.92),skin=currentSkin().color,color=orb.prism?'#ffffff':COLORS[orb.color];for(let i=0;i<game.orb.trail.length;i++){const v=game.orb.trail[i],ty=y-r*.866*(.08+v*.92);ctx.globalAlpha=(i+1)/game.orb.trail.length*.3;ctx.fillStyle=skin;ctx.beginPath();ctx.arc(x,ty,5+i*.4,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;ctx.shadowColor=color;ctx.shadowBlur=27;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,oy,15+Math.sin(time*8)*1.2,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#101a33';ctx.font='900 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(orb.prism?'✦':String(orb.color+1),x,oy+.5);if(orb.prism){ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,oy,24,0,Math.PI*2);ctx.stroke();}}
    for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
    if(game.feedbackTime>0){ctx.globalAlpha=Math.min(1,game.feedbackTime*3);ctx.textAlign='center';ctx.font='900 20px system-ui';ctx.fillStyle=game.feedback==='MISS'?'#ff8aaa':'#e7f8ff';ctx.fillText(game.feedback,x,y+r*.78);ctx.globalAlpha=1;}
    if(game.flash>0){ctx.fillStyle=game.feedback==='MISS'?`rgba(255,75,123,${game.flash*.2})`:`rgba(98,235,246,${game.flash*.17})`;ctx.fillRect(0,0,width,height);}
  }
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>start(b.dataset.mode)));
  $('settingsBtn').addEventListener('click',settings);$('helpBtn').addEventListener('click',tutorial);$('progressBtn').addEventListener('click',progress);$('collectionBtn').addEventListener('click',collection);$('achievementsBtn').addEventListener('click',milestones);$('pauseBtn').addEventListener('click',pause);$('leftBtn').addEventListener('click',()=>rotate(-1));$('rightBtn').addEventListener('click',()=>rotate(1));$('modalClose').addEventListener('click',closeModal);
  $('modal').addEventListener('click',e=>{if(e.target===$('modal'))closeModal();});
  $('modalBody').addEventListener('click',async e=>{const button=e.target.closest('button');if(!button)return;const action=button.dataset.action;if(action==='close'||action==='resume')closeModal();else if(action==='home'){modalType='';home();$('modal').classList.add('hidden');$('modal').setAttribute('aria-hidden','true');}else if(action==='retry')start(game?.mode||'classic');else if(action==='play-classic')start('classic');else if(action==='tutorial')tutorial();else if(action==='milestones')milestones();else if(action==='share')shareScore();else if(action==='reward'&&game?.phase==='finished'&&!game.rewarded){const round=game;button.disabled=true;try{if(await window.BouncingDotAds.showRewarded()&&game===round&&!round.rewarded){round.rewarded=true;data.coins+=15;save();updateHome();button.remove();notify('+15 cosmetic sparks earned');}}catch(_){button.disabled=false;notify('Ad unavailable. Try again later.');}}
    const flag=button.dataset.toggle;if(['sound','haptics','motion'].includes(flag)){data[flag]=!data[flag];save();settings();}
    const skin=SKINS.find(s=>s.id===button.dataset.skin);if(skin){if(!data.unlocked.includes(skin.id)){if(data.coins<skin.cost){notify(`Need ${skin.cost-data.coins} more sparks`);return;}data.coins-=skin.cost;data.unlocked.push(skin.id);notify(`${skin.name} unlocked!`);}data.skin=skin.id;save();updateHome();collection();haptic();}
  });
  function claim(e){const b=e.target.closest('[data-claim]');if(!b)return;const i=Number(b.dataset.claim),values=[data.quests.rounds,data.quests.hits,data.quests.combo],targets=[3,12,5];if(values[i]>=targets[i]&&!data.quests.claimed.includes(i)){data.quests.claimed.push(i);data.coins+=[15,20,25][i];save();updateHome();progress();notify('Sparks claimed!');tone(700);}}
  $('quests').addEventListener('click',claim);$('modalBody').addEventListener('click',claim);
  let pointer=null;canvas.addEventListener('pointerdown',e=>{pointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);});canvas.addEventListener('pointerup',e=>{if(!pointer)return;const dx=e.clientX-pointer.x;rotate(Math.abs(dx)>25?Math.sign(dx):e.clientX<canvas.getBoundingClientRect().left+width/2?-1:1);pointer=null;});canvas.addEventListener('pointercancel',()=>pointer=null);
  document.addEventListener('keydown',e=>{if(modalType){if(e.key==='Escape'){e.preventDefault();closeModal();}return;}if(game?.phase==='playing'){if(['ArrowLeft','a','A'].includes(e.key)){e.preventDefault();rotate(-1);}else if(['ArrowRight','d','D'].includes(e.key)){e.preventDefault();rotate(1);}else if(e.code==='Space'||e.key==='Escape'){e.preventDefault();pause();}}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&game?.phase==='playing')pause();});
  function fitViewport(){document.documentElement.style.setProperty('--app-height',Math.round(window.visualViewport?.height||window.innerHeight)+'px');resize();}
  window.addEventListener('resize',fitViewport);window.visualViewport?.addEventListener('resize',fitViewport);if('ResizeObserver'in window)new ResizeObserver(resize).observe(canvas);fitViewport();
  let telegramReady=false;
  function telegram(){try{const t=window.Telegram?.WebApp;if(!t||telegramReady)return;telegramReady=true;t.ready();t.expand();t.setBackgroundColor?.('#080c1d');t.setHeaderColor?.('#080c1d');t.disableVerticalSwipes?.();t.onEvent?.('viewportChanged',fitViewport);fitViewport();}catch(_){}}
  window.addEventListener('load',telegram);window.addEventListener('telegramready',telegram);setTimeout(telegram,1400);
  refreshDay();updateHome();setScreen(false);
  // Expose a tiny, read-only QA surface for automated smoke checks.
  Object.defineProperty(window,'BouncingDotQA',{value:Object.freeze({snapshot:()=>({phase:game?.phase||'home',mode:game?.mode||null,score:game?.score||0,lives:game?.lives??null,orbColor:game?.orb?.color??null,topColor:game?((6-(game.rotation%6))%6):null,coins:data.coins})})});
})();
