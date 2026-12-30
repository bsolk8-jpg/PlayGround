(() => {
  const $ = (id) => document.getElementById(id);
  const cardTypes = [
    {type:'strike', name:'PULSE CUT', kind:'STRIKE', cost:19, icon:'⚔', damage:13},
    {type:'blast', name:'SOLAR SHOT', kind:'BLAST', cost:27, icon:'✦', damage:12},
    {type:'arc', name:'RIFT WAVE', kind:'ARC ARTS', cost:16, icon:'◉', damage:9},
    {type:'special', name:'NOVA BREAK', kind:'SPECIAL', cost:48, icon:'✧', damage:26}
  ];
  const allies = [
    {name:'KAEL', element:'EMBER', color:'ember', hp:100, max:100},
    {name:'MIRA', element:'TIDE', color:'tide', hp:100, max:100},
    {name:'ORIN', element:'VIOLET', color:'violet', hp:100, max:100}
  ];
  const state = {playerHp:100, enemyHp:100, enemyIndex:0, enemyCount:3, timer:180, ki:72, vanish:100, orbs:0, hand:[], activeAlly:0, subs:[0,0,0], combo:0, enemyCombo:0, attacking:false, alert:false, alertAt:0, pause:false, ended:false, charge:false, nextAI:3, tick:0, range:8.4, ability:true};
  const art = $('arenaArt');
  const player = $('playerFighter');
  const enemy = $('enemyFighter');
  let toastTimer, alertTimer, attackTimer, interval;

  function toast(text){const el=$('toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1350)}
  function feed(text){$('battleFeed').textContent=text}
  function setCallout(text){$('battleCallout').textContent=text}
  function current(){return allies[state.activeAlly]}
  function render(){
    const p=Math.max(0,state.playerHp),e=Math.max(0,state.enemyHp);
    $('playerHp').style.width=p+'%';$('playerHpText').textContent=Math.ceil(p)+'%';
    $('enemyHp').style.width=e+'%';$('enemyHpText').textContent=Math.ceil(e)+'%';
    $('kiValue').textContent=Math.floor(state.ki);$('kiFill').style.width=state.ki+'%';
    $('vanishPct').textContent=Math.floor(state.vanish);$('vanishFill').style.width=state.vanish+'%';
    $('timer').textContent=String(state.timer).padStart(3,'0');
    $('orbCount').textContent=state.orbs+'/3';$('rushBtn').classList.toggle('ready',state.orbs>=3);
    $('abilityLabel').textContent=state.ability?'READY':'USED';$('abilityBtn').style.opacity=state.ability?'1':'.55';
    $('rangeChip').innerHTML=`<span class="range-dot"></span> ${state.range<5?'CLOSE':state.range<12?'MID':'LONG'} RANGE <b>${state.range.toFixed(1)}m</b>`;
    document.querySelectorAll('.ally').forEach((el,i)=>{el.classList.toggle('active',i===state.activeAlly);el.querySelector('.ally-meta').innerHTML=`${allies[i].name}<small>${i===state.activeAlly?'FIELD':(state.subs[i]>0?`${state.subs[i]}s`:'READY')}</small>`;el.querySelector('.sub-count').textContent=i===state.activeAlly?'—':state.subs[i]});
    $('vanishBtn').disabled=state.vanish<99||!state.alert;
    $('vanishBtn').style.opacity=state.vanish<99?'.55':'1';
    $('cardHand').querySelectorAll('button').forEach((b,i)=>{b.disabled=state.ki<state.hand[i].cost||state.ended||state.pause});
    if(p<=0){state.playerHp=0;finish(false)} if(e<=0&&!state.ended){state.enemyIndex++;if(state.enemyIndex>=state.enemyCount){finish(true)}else{state.enemyHp=100;state.ki=Math.min(100,state.ki+18);state.orbs=Math.min(3,state.orbs+1);setCallout('RIVAL DOWN');feed('Vex calls in another challenger!');toast('RIVAL DEFEATED  +1 RIFT ORB');render()}}
  }
  function makeCard(){const c={...cardTypes[Math.floor(Math.random()*cardTypes.length)],orb:Math.random()<.28};return c}
  function drawHand(){state.hand=[];for(let i=0;i<4;i++)state.hand.push(makeCard());renderCards()}
  function renderCards(){
    $('cardHand').innerHTML='';state.hand.forEach((card,i)=>{const b=document.createElement('button');b.className=`art-card ${card.type}`;b.setAttribute('aria-label',`${card.name}, cost ${card.cost} ki`);b.innerHTML=`<span class="card-cost">${card.cost} KI</span>${card.orb?'<span class="card-orb">✦</span>':''}<span class="card-symbol">${card.icon}</span><span class="card-name">${card.name}</span><span class="card-kind">${card.kind}</span>`;b.addEventListener('click',()=>playCard(i));$('cardHand').appendChild(b)});render()}
  function flash(){const f=$('impactFlash');f.classList.remove('show');void f.offsetWidth;f.classList.add('show')}
  function playCard(i){if(state.ended||state.pause||state.attacking)return;const card=state.hand[i];if(!card||state.ki<card.cost){toast('NOT ENOUGH KI');return}if(state.range>12&&card.type==='strike'){toast('DASH CLOSER TO STRIKE');return}
    state.ki-=card.cost;state.attacking=true;state.alert=false;clearTimeout(alertTimer);$('dangerAlert').classList.remove('active');state.combo++;
    art.classList.add('dashing');player.classList.add('player-attack');setCallout(card.type==='special'?'RIFT ART':'ARTS STRIKE');feed(`${current().name} — ${card.name}!`);
    const compensation=Math.max(.55,1-(state.combo-1)*.07);let damage=card.damage*compensation;
    if(card.type==='strike'&&state.range<5)damage*=1.22;
    if(card.type==='blast'&&state.range>12)damage*=1.15;
    if(state.activeAlly===1)damage*=1.08;
    if(state.activeAlly===2)damage*=1.04;
    state.enemyHp=Math.max(0,state.enemyHp-damage);if(card.orb)state.orbs=Math.min(3,state.orbs+1);
    if(card.type==='strike')state.range=Math.max(2.2,state.range-3.4);else if(card.type==='blast')state.range=Math.max(4,state.range-1.2);
    flash();state.ki=Math.min(100,state.ki+3);
    setTimeout(()=>{player.classList.remove('player-attack');art.classList.remove('dashing');state.attacking=false;state.hand[i]=makeCard();state.nextAI=Math.max(state.nextAI,2.4);setCallout('ENGAGE');renderCards()},460);
    render();
  }
  function attackAlert(){if(state.ended||state.pause||state.alert||state.attacking)return;state.alert=true;state.alertAt=performance.now();state.enemyCombo++;state.combo=0;$('dangerAlert').classList.add('active');setCallout('INCOMING');feed('Incoming attack — evade or interrupt!');enemy.classList.add('enemy-attack');alertTimer=setTimeout(()=>resolveEnemyAttack(),1050);render()}
  function resolveEnemyAttack(){if(!state.alert)return;state.alert=false;$('dangerAlert').classList.remove('active');enemy.classList.remove('enemy-attack');state.playerHp=Math.max(0,state.playerHp-(10+Math.random()*5));allies[state.activeAlly].hp=state.playerHp;state.ki=Math.min(100,state.ki+2);state.vanish=Math.min(100,state.vanish+12);player.classList.add('player-hit');document.querySelector('.game-shell').classList.add('shake');setTimeout(()=>{player.classList.remove('player-hit');document.querySelector('.game-shell').classList.remove('shake')},240);feed('Vex lands a tide strike!');setCallout('HIT');if(state.playerHp<=0){const next=allies.findIndex((a,i)=>i!==state.activeAlly&&a.hp>0);if(next>=0){state.activeAlly=next;state.playerHp=allies[next].hp;state.vanish=100;state.ability=true;toast(`${allies[next].name} AUTO-TAG`)}else{finish(false)}}render();state.nextAI=3.1+Math.random()*1.8}
  function vanish(){if(state.ended||!state.alert){toast('WAIT FOR THE INCOMING ATTACK');return}if(state.vanish<99){toast('VANISH GAUGE EMPTY');return}const delay=performance.now()-state.alertAt;clearTimeout(alertTimer);state.alert=false;$('dangerAlert').classList.remove('active');state.vanish=0;state.range=3.1;enemy.classList.remove('enemy-attack');player.classList.add('evade');setCallout(delay<180?'PERFECT VANISH':'VANISH');feed(delay<180?'PERFECT! Your counter cannot be evaded.':'Clean vanish — seize the opening!');toast(delay<180?'PERFECT VANISH':'VANISH STEP');setTimeout(()=>player.classList.remove('evade'),430);state.enemyHp=Math.max(0,state.enemyHp-(delay<180?10:5));state.ki=Math.min(100,state.ki+10);state.combo=0;state.nextAI=3.6;flash();render()}
  function dash(){if(state.ended||state.pause)return;state.range=Math.max(2.2,state.range-4.1);art.classList.add('dashing');player.classList.add('player-attack');feed('Quick dash — range closed.');setCallout('ADVANCE');setTimeout(()=>{player.classList.remove('player-attack');art.classList.remove('dashing');setCallout('ENGAGE')},330);state.ki=Math.min(100,state.ki+2);render()}
  function tapAttack(){if(state.ended||state.pause||state.attacking)return;state.attacking=true;state.range=Math.max(2.5,state.range-1.5);player.classList.add('player-attack');feed('Quick strike!');setCallout('QUICK ATTACK');state.enemyHp=Math.max(0,state.enemyHp-4);state.ki=Math.min(100,state.ki+4);flash();setTimeout(()=>{player.classList.remove('player-attack');state.attacking=false;setCallout('ENGAGE');render()},260);render()}
  function switchAlly(i){if(i===state.activeAlly||state.ended||state.pause)return;if(allies[i].hp<=0){toast('ALLY DOWN');return}if(state.subs[i]>0){toast(`ALLY RECOVERING • ${state.subs[i]}s`);return}const old=state.activeAlly;allies[old].hp=state.playerHp;state.subs[old]=10;state.activeAlly=i;state.playerHp=allies[i].hp;state.vanish=100;state.alert=false;clearTimeout(alertTimer);$('dangerAlert').classList.remove('active');state.ability=true;state.ki=Math.min(100,state.ki+6);feed(`${allies[i].name} tags in!`);toast(`${allies[i].name} — TAG IN`);render()}
  function activateAbility(){if(!state.ability||state.ended){toast('RESONANCE NOT READY');return}state.ability=false;state.ki=Math.min(100,state.ki+25);state.playerHp=Math.min(100,state.playerHp+12);state.hand[3]={type:'ultimate',name:'RIFT NOVA',kind:'ULTIMATE',cost:20,icon:'✹',damage:37,orb:false};renderCards();feed('Resonance surges — Ultimate Art drawn!');setCallout('RESONANCE');toast('RESONANCE • KI +25 • ULTIMATE DRAWN')}
  function useRush(){if(state.orbs<3){toast(`COLLECT RIFT ORBS • ${state.orbs}/3`);return}if(state.ended)return;state.orbs=0;state.attacking=true;setCallout('RIFT BURST');feed('Three-fighter Rift Burst!');toast('RIFT BURST — TEAM ATTACK');art.classList.add('dashing');player.classList.add('player-attack');state.enemyHp=Math.max(0,state.enemyHp-39);flash();setTimeout(()=>{player.classList.remove('player-attack');art.classList.remove('dashing');state.attacking=false;setCallout('ENGAGE');render()},700);render()}
  function finish(win){if(state.ended)return;state.ended=true;clearInterval(interval);$('modalTitle').textContent=win?'RIFT VICTORY':'SQUAD DEFEATED';$('modalText').textContent=win?'All challengers have been driven from the arena.':'Your squad has fallen. Regroup and try again.';$('modalAction').textContent='PLAY AGAIN';$('modal').classList.remove('hidden')}
  function togglePause(){if(state.ended)return;state.pause=!state.pause;if(state.pause){$('modalTitle').textContent='PAUSED';$('modalText').textContent='The arena is holding. Take a breath, fighter.';$('modalAction').textContent='RESUME MATCH';$('modal').classList.remove('hidden')}else{$('modal').classList.add('hidden')}}
  function restart(){state.playerHp=100;state.enemyHp=100;state.enemyIndex=0;state.timer=180;state.ki=72;state.vanish=100;state.orbs=0;state.combo=0;state.enemyCombo=0;state.attacking=false;state.alert=false;state.ended=false;state.pause=false;state.range=8.4;state.activeAlly=0;state.subs=[0,0,0];state.ability=true;state.nextAI=3;state.tick=0;$('modal').classList.add('hidden');drawHand();render();feed('A rift opens. Your move.');setCallout('ENGAGE');interval&&clearInterval(interval);interval=setInterval(tick,1000)}
  function tick(){if(state.pause||state.ended)return;state.tick++;state.timer=Math.max(0,state.timer-1);state.ki=Math.min(100,state.ki+(state.charge?8:1.5));state.vanish=Math.min(100,state.vanish+.9);state.subs=state.subs.map((n,i)=>i===state.activeAlly?0:Math.max(0,n-1));state.nextAI--;
    if(state.nextAI<=0&&!state.alert&&!state.attacking)attackAlert();
    if(state.timer===0){const playerTeam=state.playerHp+allies.reduce((a,x,i)=>a+(i===state.activeAlly?0:x.hp),0);finish(playerTeam>=state.enemyHp)}
    render();
  }
  $('vanishBtn').addEventListener('click',vanish);$('dashBtn').addEventListener('click',dash);$('abilityBtn').addEventListener('click',activateAbility);$('rushBtn').addEventListener('click',useRush);$('pauseBtn').addEventListener('click',togglePause);
  document.querySelectorAll('.ally').forEach((el,i)=>el.addEventListener('click',()=>switchAlly(i)));
  $('chargeBtn').addEventListener('pointerdown',e=>{e.preventDefault();state.charge=true;$('chargeBtn').classList.add('charging');feed('Ki charge — stay alert!')});['pointerup','pointercancel','pointerleave'].forEach(ev=>$('chargeBtn').addEventListener(ev,()=>{state.charge=false;$('chargeBtn').classList.remove('charging')}));
  $('modalAction').addEventListener('click',()=>state.ended?restart():togglePause());$('restartBtn').addEventListener('click',restart);
  let pointerStart=null;document.querySelector('.battlefield').addEventListener('pointerdown',e=>{pointerStart={x:e.clientX,y:e.clientY,time:Date.now()}});document.querySelector('.battlefield').addEventListener('pointerup',e=>{if(!pointerStart)return;const dx=e.clientX-pointerStart.x,dy=e.clientY-pointerStart.y;pointerStart=null;if(Math.abs(dx)>35||Math.abs(dy)>35){if(Math.abs(dx)>Math.abs(dy)){if(state.alert)vanish();else{state.range=Math.min(16,state.range+1);player.classList.add('evade');setTimeout(()=>player.classList.remove('evade'),250);render()}}else if(dy<0)dash();else{state.range=Math.min(16,state.range+2);feed('Backstep — creating space.');render()}}else if(e.target.closest('.fighter')||e.target.closest('.battlefield'))tapAttack()});
  $('rushBtn').addEventListener('contextmenu',e=>e.preventDefault());
  drawHand();render();interval=setInterval(tick,1000);
})();
