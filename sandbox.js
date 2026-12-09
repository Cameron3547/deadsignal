'use strict';

const SANDBOX_KEY = 'deadSignalSandboxV1';
const supplyNames = {food:'rations',water:'water',scrap:'scrap',cloth:'cloth',fuel:'fuel',
  herbs:'antiseptic',bandage:'bandage',antibiotics:'antibiotics',kit:'cleaning kit'};
let sandbox = null;
let sandboxNotice = '';

function sandboxSites() {
  return [
    {id:'camp',name:'relay safehouse',x:0,z:14,action:'SAFEHOUSE WORKBENCH'},
    {id:'farm',name:'mill refuge',x:300,z:465,action:'MILL REFUGE WORKBENCH'},
    {id:'trader',name:'free settlers',x:-300,z:10,action:'TALK TO THE FREE SETTLERS'},
    {id:'cordon',name:'cordon outpost',x:0,z:-438,action:'TALK TO THE CORDON'},
    {id:'signal',name:'distress beacon',x:450,z:161,action:'ANSWER DISTRESS BEACON'}
  ];
}

function readSandbox() {
  try {
    const data = JSON.parse(localStorage.getItem(SANDBOX_KEY));
    return data?.version === 1 && data.state && data.player && Array.isArray(data.loot)
      && data.loadout && data.weapons?.length === 4 ? data : null;
  } catch { return null; }
}

function saveSandbox() {
  if (!sandbox || player.hp <= 0) return false;
  try {
    localStorage.setItem(SANDBOX_KEY, JSON.stringify({
      version:1, state:sandbox, player, elapsed, loot, difficulty, loadout:profile,
      weapons:weapons.map(({mag,res})=>({mag,res})),
      enemies:enemies.filter(e=>!e.dead).map(({humanTarget,...e})=>e)
    }));
    return true;
  } catch { return false; }
}

function startSandbox(saved) {
  if (!saved && readSandbox() && !confirm('replace your current sandbox expedition?')) return;
  start();
  sandboxNotice = '';
  sandbox = saved?.state ?? {
    bag:{food:2,water:2,scrap:4,cloth:2,fuel:1}, stash:{}, hunger:100, thirst:100,
    bleed:0, infection:0, condition:[100,100,100], jam:0, xp:0, rank:1, crouch:false,
    light:false, battery:100, weather:'clear', weatherAt:90, roamAt:35, radioAt:60,
    saveAt:20, base:'camp', walls:[], rep:{trader:0,cordon:0}, companion:null,
    visited:[], rescued:false, sites:sandboxSites(),
    vehicles:[{x:7,z:11,yaw:0,fuel:36,health:74},{x:300,z:445,yaw:0,fuel:16,health:55}],
    driving:-1
  };
  if (saved) {
    Object.assign(profile,saved.loadout);
    applyLoadout();
    weapons.forEach((w,i)=>{w.mag=saved.weapons[i].mag; w.res=saved.weapons[i].res});
    player={...saved.player,vault:null,y:0,vy:0,fire:0,reload:0,reloadDisplay:0,roll:0};
    elapsed=saved.elapsed;
    difficulty=saved.difficulty;
    loot=saved.loot;
    enemies=saved.enemies || [];
    sandbox.driving=-1;
  } else {
    loot=loot.map((p,i)=>({...p,type:['food','water','scrap','cloth','ammo','herbs','fuel','med'][i%8]}));
    for (let i=0;i<5;i++) {
      loot.push({x:2+i*1.05,z:12,type:['water','food','scrap','cloth','fuel'][i],taken:false});
    }
  }
  if (!saved) {
    for (const site of sandbox.sites) sandboxPlace(site,1.5);
    for (const truck of sandbox.vehicles) sandboxPlace(truck,2);
    for (const item of loot) sandboxPlace(item,.55);
  }
  sandbox.saveAt=elapsed+20;
  $('sandboxWeather').classList.remove('rain','storm');
  chunkKey='';
  streamWorld();
  rebuildFlow();
  camera(.1);
  hud();
  notify(saved?'EXPEDITION RESUMED':'LOST TERRITORIES // E AT THE SAFEHOUSE · I FOR PACK');
  if (!saveSandbox()) notify('LOCAL SAVE UNAVAILABLE');
}

function sandboxPlace(point,radius) {
  const cx=Math.round(point.x/CHUNK),cz=Math.round(point.z/CHUNK);
  const obstacles=buildChunk(cx,cz).walls;
  const clear=(x,z)=>!obstacles.some(w=>Math.abs(x-w.x)<w.w+radius&&Math.abs(z-w.z)<w.d+radius);
  if (clear(point.x,point.z)) return;
  for (let r=1;r<=14;r++) for (let i=0;i<12;i++) {
    const x=point.x+Math.cos(i*TAU/12)*r,z=point.z+Math.sin(i*TAU/12)*r;
    if (clear(x,z)) {Object.assign(point,{x,z});return}
  }
}

function sandboxAtSite(id, radius=5) {
  return sandbox.sites.some(p=>p.id===id&&dist(p,player)<radius);
}

function sandboxTargets() {
  const s=sandbox;
  const targets=s.sites.filter(p=>p.id!=='signal'||!s.rescued);
  return [...targets,...loot.filter(p=>p.airdrop&&!p.taken).map(p=>({...p,name:'radio supply drop'}))];
}

function sandboxOptions() {
  return [
    ...sandbox.sites.filter(p=>p.id!=='signal'||!sandbox.rescued).map(o=>({o,type:'sandbox',label:o.action})),
    ...sandbox.vehicles.map((o,index)=>({o,index,type:'vehicle',label:'DRIVE UTILITY TRUCK'}))
  ];
}

function sandboxInteract(option) {
  if (option.type==='vehicle') {
    if (option.o.health<=0 || option.o.fuel<=0) {
      notify('TRUCK NEEDS FUEL OR REPAIRS // OPEN PACK [I]');
      return;
    }
    player.x=option.o.x; player.z=option.o.z; player.yaw=option.o.yaw;
    sandbox.driving=option.index;
    notify('TRUCK // WASD DRIVE · E EXIT');
    return;
  }
  const site=option.o;
  if (site.id==='signal') {
    if (!sandboxSpend({bandage:1}) && !sandboxSpend({cloth:2})) {
      notify('DISTRESS CALL // BRING A BANDAGE OR 2 CLOTH');
      return;
    }
    sandbox.rescued=true;
    sandbox.rep.trader+=2;
    sandbox.companion={x:site.x,z:site.z,yaw:0,hp:100,step:0,type:'friendly',friendly:true,dead:0};
    sandboxXP(70);
    notify('JULES RESCUED // COMPANION WILL FOLLOW');
    saveSandbox();
    return;
  }
  sandboxPack();
}

function sandboxExitTruck() {
  const truck=sandbox.vehicles[sandbox.driving];
  for (const side of [1,-1]) {
    const [x,z]=local(truck.x,truck.z,truck.yaw,side*2.1,0);
    if (free(x,z,.42)) {player.x=x; player.z=z; break}
  }
  sandbox.driving=-1;
  notify('ON FOOT');
}

function sandboxDrive(dt) {
  const s=sandbox, truck=s.vehicles[s.driving];
  if (truck.fuel<=0 || truck.health<=0) {sandboxExitTruck(); return}
  const throttle=Number(!!keys.KeyW)-Number(!!keys.KeyS);
  const steer=Number(!!keys.KeyA)-Number(!!keys.KeyD);
  if (throttle) truck.yaw+=steer*throttle*1.55*dt;
  const speed=(throttle>0?19:8)*throttle*dt;
  const x=truck.x,z=truck.z;
  move(truck,Math.sin(truck.yaw)*speed,Math.cos(truck.yaw)*speed,1.12);
  if (throttle) {
    truck.fuel=Math.max(0,truck.fuel-dt*.40);
    if (dist(truck,{x,z})<Math.abs(speed)*.3) truck.health=Math.max(0,truck.health-dt*3);
    if (elapsed>= (s.engineAt||0)) {
      s.engineAt=elapsed+1.25;
      emitNoise(truck,52,5);
      tone(65,.29,'triangle',.028,92);
    }
  }
  Object.assign(player,{x:truck.x,z:truck.z,yaw:truck.yaw,y:0,vy:0,move:0});
}

function sandboxTake(item) {
  if (item.airdrop) {
    if (sandboxPackSpace()<8) {notify('FREE 8 PACK SLOTS TO OPEN SUPPLY DROP');return true}
    item.taken=true;
    for (const [id,n] of Object.entries({food:2,water:2,scrap:3,herbs:1})) sandboxAdd(id,n);
    sandboxXP(45);
    notify('SUPPLY DROP RECOVERED');
    return true;
  }
  if (!supplyNames[item.type]) return false;
  if (!sandboxAdd(item.type)) {notify('PACK FULL // STOW OR USE SUPPLIES'); return true}
  item.taken=true;
  sandboxXP(6);
  notify('PACK // +1 '+supplyNames[item.type].toUpperCase());
  tone(440,.12,'triangle',.035,600);
  return true;
}

function sandboxPackSpace() {
  return 24+sandbox.rank*4-Object.values(sandbox.bag).reduce((a,b)=>a+b,0);
}

function sandboxAdd(id,n=1) {
  if (sandboxPackSpace()<n) return false;
  sandbox.bag[id]=(sandbox.bag[id]||0)+n;
  return true;
}

function sandboxSpend(cost) {
  if (Object.entries(cost).some(([id,n])=>(sandbox.bag[id]||0)<n)) return false;
  for (const [id,n] of Object.entries(cost)) sandbox.bag[id]-=n;
  return true;
}

function sandboxXP(amount) {
  const s=sandbox;
  s.xp+=amount;
  const rank=1+Math.floor(s.xp/100);
  if (rank>s.rank) {s.rank=rank; notify('SURVIVAL RANK '+rank+' // PACK CAPACITY INCREASED')}
}

function sandboxInfect(damage, bite) {
  const s=sandbox;
  if (damage>=12 && rand()<.4) s.bleed=Math.min(3,s.bleed+1);
  if (bite) s.infection=Math.min(100,s.infection+(damage>=20?12:7));
}

function sandboxShot(slot) {
  const s=sandbox;
  if (s.jam>0) return false;
  if (s.condition[slot]<45 && rand()<(45-s.condition[slot])*.005) {
    s.jam=1.35;
    notify('WEAPON JAM // CLEARING ACTION · CLEAN IT FROM THE PACK');
    tone(100,.08,'square',.025,65);
    return false;
  }
  s.condition[slot]=Math.max(0,s.condition[slot]-.63);
  return true;
}

function sandboxTakedown() {
  if (!sandbox.crouch || player.stamina<18) {notify('CROUCH [C] AND GET BEHIND AN UNAWARE INFECTED'); return}
  const enemy=enemies.find(e=>{
    if (e.dead||e.alert||e.type==='brute'||e.type==='raider'||dist(e,player)>2.3||!lineClear(e,player)) return false;
    return Math.sin(e.yaw)*(player.x-e.x)+Math.cos(e.yaw)*(player.z-e.z)<-.5;
  });
  if (!enemy) {notify('NO UNAWARE TARGET WITHIN REACH'); return}
  player.stamina-=18;
  kill(enemy);
  sandboxXP(15);
  notify('SILENT TAKEDOWN');
}

function sandboxBuild() {
  const s=sandbox, [x,z]=local(player.x,player.z,player.yaw,0,3.2);
  if (s.walls.length>=24) return 'barricade limit reached';
  if (!free(x,z,1.55)||enemies.some(e=>!e.dead&&dist(e,{x,z})<2)) return 'clear the space in front of you';
  if (!sandboxSpend({scrap:3,cloth:1})) return 'need 3 scrap and 1 cloth';
  const along=Math.abs(Math.cos(player.yaw))>Math.abs(Math.sin(player.yaw));
  const barrier={x,z,w:along?1.35:.24,d:along?.24:1.35,h:1.2};
  s.walls.push(barrier);
  walls.push(barrier);
  rebuildFlow();
  sandboxXP(18);
  return 'barricade built';
}

function sandboxPack() {
  if (!sandbox || (mode!=='play' && mode!=='pause')) return;
  if (mode==='play') pause();
  if (document.pointerLockElement) document.exitPointerLock();
  $('worldMapCanvas')?.parentElement.remove();
  let panel=$('sandboxPack');
  if (!panel) {
    panel=document.createElement('section');
    panel.id='sandboxPack'; panel.className='storyline sandbox-pack';
    document.querySelector('#menu .actions').after(panel);
  }
  const s=sandbox, safe=sandboxAtSite('camp',14)||sandboxAtSite('farm',14);
  const trader=s.sites.find(p=>['trader','cordon'].includes(p.id)&&dist(p,player)<5);
  const truck=s.vehicles.find(v=>dist(v,player)<4);
  const items=Object.entries(supplyNames);
  const pack=items.map(([id,name])=>name+' '+(s.bag[id]||0)).join(' · ');
  const storage=s.stash[s.base]??={};
  const stash=items.filter(([id])=>storage[id]).map(([id,name])=>name+' '+storage[id]).join(' · ');
  panel.innerHTML='<div class="tag">FIELD PACK // SURVIVAL RANK '+s.rank+' · '+s.xp+' XP</div>'+
    '<p>pack · '+sandboxPackSpace()+' free slots<br>'+pack+'</p><p>food '+Math.ceil(s.hunger)+'% · water '+Math.ceil(s.thirst)+
    '% · infection '+Math.ceil(s.infection)+'% · bleeding '+s.bleed+' · weapon condition '+
    s.condition.map(Math.ceil).join(' / ')+'% · flashlight '+Math.ceil(s.battery)+'%</p><div class="sandbox-actions"></div>';
  const display=document.createElement('p');
  display.className='map-note'; display.setAttribute('role','status'); display.textContent=sandboxNotice;
  panel.append(display);
  const actions=panel.querySelector('.sandbox-actions');
  function add(label,action,enabled=true) {
    const button=document.createElement('button');
    button.className='altbtn'; button.textContent=label; button.disabled=!enabled;
    button.onclick=()=>{sandboxNotice=action();sandboxPack()};
    actions.append(button);
  }
  function use(id,action) {
    if (!sandboxSpend({[id]:1})) return 'need '+supplyNames[id];
    action(); return 'used '+supplyNames[id];
  }
  function craft(id,cost) {
    if (Object.entries(cost).some(([item,n])=>(s.bag[item]||0)<n)) return 'missing crafting materials';
    sandboxSpend(cost);
    sandboxAdd(id);
    sandboxXP(10);
    return 'crafted '+supplyNames[id];
  }
  add('eat ration',()=>use('food',()=>{s.hunger=Math.min(100,s.hunger+45)}),s.hunger<100);
  add('drink water',()=>use('water',()=>{s.thirst=Math.min(100,s.thirst+50)}),s.thirst<100);
  add('apply bandage',()=>use('bandage',()=>{s.bleed=0;player.hp=Math.min(100,player.hp+12)}),s.bleed>0||player.hp<100);
  add('take antibiotics',()=>use('antibiotics',()=>{s.infection=Math.max(0,s.infection-48)}),s.infection>0);
  add('clean equipped firearm',()=>use('kit',()=>{s.condition[player.weapon]=100;s.jam=0}),player.weapon<3);
  add('craft bandage · 2 cloth',()=>craft('bandage',{cloth:2}));
  add('craft cleaning kit · 2 scrap + cloth',()=>craft('kit',{scrap:2,cloth:1}));
  if (truck) {
    add('refuel truck · 1 fuel',()=>use('fuel',()=>{truck.fuel=Math.min(100,truck.fuel+35)}),truck.fuel<100);
    add('repair truck · 3 scrap',()=>{
      if (!sandboxSpend({scrap:3})) return 'need 3 scrap';
      truck.health=Math.min(100,truck.health+40); return 'truck repaired';
    },truck.health<100);
  }
  if (safe) {
    const base=sandboxAtSite('farm',14)?'farm':'camp';
    add('claim safehouse',()=>{s.base=base;return 'safehouse claimed'},s.base!==base);
    add('build barricade ahead · 3 scrap + cloth',sandboxBuild,s.base===base);
    add('mix antibiotics · 2 antiseptic + water',()=>craft('antibiotics',{herbs:2,water:1}));
    add('rest · 1 food + 1 water',()=>{
      if (enemies.some(e=>!e.dead&&dist(player,e)<14)) return 'clear the area before resting';
      if (!sandboxSpend({food:1,water:1})) return 'need food and water';
      player.hp=Math.min(100,player.hp+40); s.bleed=0; s.battery=100; elapsed+=45;
      return 'rested and flashlight recharged';
    },s.base===base);
    const row=document.createElement('p');
    row.textContent='Safehouse lockers · '+(stash||'empty');
    panel.append(row);
    const selectBox=document.createElement('select');
    selectBox.setAttribute('aria-label','locker item');
    for (const [id,name] of items) selectBox.append(new Option(name,id));
    row.append(' ',selectBox);
    const transfer=(taking)=>{
      const id=selectBox.value;
      if (taking) {
        if (!storage[id]) return 'locker has no '+supplyNames[id];
        if (!sandboxAdd(id)) return 'pack full';
        storage[id]--;
      } else {
        if (!sandboxSpend({[id]:1})) return 'pack has no '+supplyNames[id];
        storage[id]=(storage[id]||0)+1;
      }
      return taking?'moved to pack':'moved to locker';
    };
    add('store selected item',()=>transfer(false),s.base===base);
    add('take selected item',()=>transfer(true),s.base===base);
  }
  if (trader) {
    const id=trader.id;
    const reward=id==='trader'?'water':'fuel', cost=id==='trader'?'cloth':'scrap';
    const price=s.rep[id]>=3?1:2;
    add(trader.name+' · reputation '+s.rep[id]+' · trade '+price+' '+cost+' for '+reward,()=>{
      if (!sandboxSpend({[cost]:price})) return 'need '+price+' '+cost;
      sandboxAdd(reward); s.rep[id]++; sandboxXP(12); return 'trade complete';
    });
  }
  add('save expedition',()=>saveSandbox()?'expedition saved':'local save unavailable');
}

function sandboxTick(dt) {
  const s=sandbox;
  s.jam=Math.max(0,s.jam-dt);
  s.hunger=Math.max(0,s.hunger-dt*.045);
  s.thirst=Math.max(0,s.thirst-dt*(s.weather==='clear'?.08:.06));
  if (s.infection>0) s.infection=Math.min(100,s.infection+dt*.032);
  if (s.light) s.battery=Math.max(0,s.battery-dt*.24);
  const drain=(s.hunger===0?.48:0)+(s.thirst===0?.85:0)+s.bleed*.23+(s.infection>=65?(s.infection-60)*.025:0);
  if (drain) {
    player.hp=Math.max(0,player.hp-drain*dt);
    if (!player.hp) {sandboxEnd();return}
  }
  if (elapsed>=s.weatherAt) {
    s.weather=['clear','rain','storm'][Math.floor(rand()*3)];
    s.weatherAt=elapsed+range(80,155);
    if (s.weather==='storm') tone(46,1.2,'triangle',.07,24);
  }
  if (s.weather!=='clear' && elapsed>=(s.rainSoundAt||0)) {
    s.rainSoundAt=elapsed+2.4;
    noise(s.weather==='storm'?1.4:.86,s.weather==='storm'?.043:.021,680);
  }
  if (elapsed>=s.radioAt) {
    s.radioAt=elapsed+range(110,165);
    if (!loot.some(p=>p.airdrop&&!p.taken)) {
      const p=sandboxFindOpen(player,20,65);
      if (p) {loot.push({...p,type:'drop',airdrop:true});notify('RADIO // SUPPLY DROP MARKED ON MAP');tone(340,.18,'square',.045,680)}
    }
  }
  if (elapsed>=s.roamAt) {
    s.roamAt=elapsed+range(34,55);
    if (enemies.filter(e=>!e.dead).length<25) {
      const p=sandboxFindOpen(player,36,65);
      if (p) {
        for (let i=0;i<7+difficulty*2;i++) {
          const previous=enemies.length;
          spawn(false,false,i%4===0?'runner':'walker',p,[3,11]);
          if (enemies.length>previous) Object.assign(enemies.at(-1),{roam:{x:player.x,z:player.z},horde:true});
        }
        notify('RADIO // ROAMING HORDE NEARBY');
      }
    }
  }
  const c=s.companion;
  if (c && !c.dead) {
    const d=dist(c,player);
    if (d>85) {
      const p=sandboxFindOpen(player,3,8);
      if (p) Object.assign(c,p);
    } else if (d>3) {
      const next=pathTarget(c), dx=next.x-c.x,dz=next.z-c.z, m=Math.hypot(dx,dz)||1;
      c.yaw=Math.atan2(dx,dz);
      move(c,dx/m*dt*5,dz/m*dt*5,.35);
      c.step+=dt*7;
    }
    for (const e of enemies) {
      if (!e.dead && e.type!=='raider' && dist(e,c)<8) {e.humanTarget=c; e.alert=true}
    }
    const target=enemies.find(e=>!e.dead&&dist(e,c)<2.7&&lineClear(e,c));
    if (!c.dead && target && elapsed>=(c.attackAt||0)) {
      c.attackAt=elapsed+.9;
      target.hp-=25; target.flash=.14;
      if (target.hp<=0) kill(target);
    }
  }
  for (const site of s.sites) {
    if (dist(site,player)<27&&!s.visited.includes(site.id)) {
      s.visited.push(site.id); sandboxXP(24);
    }
  }
  if (elapsed>=s.saveAt) {s.saveAt=elapsed+20;saveSandbox()}
}

function sandboxFindOpen(origin,near,far) {
  for (let i=0;i<32;i++) {
    const r=range(near,far),a=range(0,TAU),x=origin.x+Math.sin(a)*r,z=origin.z+Math.cos(a)*r;
    if (free(x,z,1)&&flow[gridIndex(x,z)]>=0) return {x,z};
  }
  return null;
}

function sandboxEnd() {
  mode='end';
  aiming=shooting=false;
  keys={};
  if (document.pointerLockElement) document.exitPointerLock();
  $('hud').classList.remove('on');
  $('overlay').classList.remove('hidden');
  $('menu').innerHTML='<div class="tag">THE LOST TERRITORIES</div><h2>expedition lost.</h2>'+
    '<p>survival rank '+sandbox.rank+' · '+player.kills+' eliminations</p><div class="actions">'+
    (readSandbox()?'<button class="mainbtn" id="sandboxRetry">RETRY LAST SAVE</button>':'')+
    '<button class="altbtn" id="sandboxMenu">MAIN MENU</button></div>';
  if ($('sandboxRetry')) $('sandboxRetry').onclick=()=>startSandbox(readSandbox());
  $('sandboxMenu').onclick=()=>location.reload();
}

function sandboxClock() {
  const hour=(7+elapsed/26)%24;
  const time=String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0');
  const light=clamp(Math.min((hour-4)/3,(21-hour)/3),0,1);
  return {time,light};
}

function sandboxHUD() {
  const s=sandbox, truck=s.vehicles[s.driving];
  $('sandboxWeather').className=s.weather;
  $('time').textContent=sandboxClock().time+' // '+s.weather.toUpperCase();
  $('storyChip').style.display='block';
  $('storyChip').textContent=(truck?'TRUCK '+Math.ceil(truck.fuel)+'% FUEL · '+Math.ceil(truck.health)+'% CONDITION':
    'FOOD '+Math.ceil(s.hunger)+'% · WATER '+Math.ceil(s.thirst)+'% · INFECTION '+Math.ceil(s.infection)+'%')+
    (s.bleed?' · BLEEDING':'')+(s.crouch?' · CROUCHED':'');
  if (truck) {$('prompt').style.display='block';$('prompt').textContent='[ E ] EXIT TRUCK'}
  $('banner').textContent='[I] PACK · [C] CROUCH · [X] TAKEDOWN · [F] LIGHT · RANK '+s.rank;
}

function sandboxDraw() {
  const s=sandbox;
  for (const p of s.sites) if (dist(p,player)<85) {
    cylinder(p.x,.05,p.z,1.05,1.05,.1,C.orange,12);
    if (['trader','cordon','signal'].includes(p.id) && !(p.id==='signal'&&s.rescued))
      person({...p,yaw:Math.atan2(player.x-p.x,player.z-p.z),type:'friendly',step:0},true);
    else if (p.id==='camp'||p.id==='farm') box(p.x,.55,p.z,1.3,1.1,.8,C.wood);
  }
  if (s.companion&&!s.companion.dead&&dist(s.companion,player)<85) person(s.companion,true);
  for (const p of s.walls) if (dist(p,player)<95) {
    box(p.x,.54,p.z,p.w*2,.96,p.d*2,C.wood);
    box(p.x,1.03,p.z,p.w*2,.13,p.d*2,C.metal);
  }
  for (const v of s.vehicles) if (dist(v,player)<95) {
    box(v.x,.72,v.z,1.96,.62,3.55,C.metal,v.yaw);
    const [x,z]=local(v.x,v.z,v.yaw,0,.53);
    box(x,1.23,z,1.61,.71,1.55,C.dark,v.yaw);
    box(x,1.61,z,1.70,.15,1.60,C.metal,v.yaw);
    for (const side of [-1,1]) for (const axle of [-1.16,1.16]) {
      const [wx,wz]=local(v.x,v.z,v.yaw,side,axle);
      box(wx,.4,wz,.4,.70,.70,C.dark,v.yaw);
    }
  }
}

function sandboxMenu() {
  $('sandboxNew').onclick=()=>startSandbox();
  if (readSandbox()) {
    $('sandboxContinue').hidden=false;
    $('sandboxContinue').onclick=()=>{const save=readSandbox();if(save)startSandbox(save)};
  }
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden&&sandbox&&(mode==='play'||mode==='pause')) saveSandbox();
  });
  window.addEventListener('pagehide',()=>{if (sandbox&&(mode==='play'||mode==='pause')) saveSandbox()});
}
