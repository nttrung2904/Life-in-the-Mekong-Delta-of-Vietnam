const CROPS={
  lua:{n:'Lúa',e:'🌾',cost:2,pack:8,time:75,price:42},
  carot:{n:'Cà rốt',e:'🥕',cost:3,pack:12,time:95,price:66},
  cachua:{n:'Cà chua',e:'🍅',cost:4,pack:15,time:120,price:87},
  dua:{n:'Dưa hấu',e:'🍉',cost:8,pack:32,time:205,price:218},
  bap:{n:'Bắp',e:'🌽',cost:4,pack:17,time:110,price:101,col:'#f0c63c'},
  khoai:{n:'Khoai lang',e:'🍠',cost:3,pack:13,time:105,price:77,col:'#b5651d'},
  ot:{n:'Ớt',e:'🌶️',cost:5,pack:19,time:135,price:126,col:'#e23b2e'},
  dau:{n:'Dâu tây',e:'🍓',cost:6,pack:24,time:160,price:173,col:'#e8416a'},
  catim:{n:'Cà tím',e:'🍆',cost:6,pack:23,time:145,price:147,col:'#7a3d9a'},
  bi:{n:'Bí đỏ',e:'🎃',cost:10,pack:39,time:225,price:263,col:'#e8861e'},
};
const LEGACY_CROP_TIMES={lua:20,carot:28,cachua:35,dua:60,bap:32,khoai:30,ot:38,dau:45,catim:42,bi:70};
const PREVIOUS_CROP_TIMES={lua:45,carot:60,cachua:75,dua:130,bap:70,khoai:65,ot:85,dau:100,catim:90,bi:145};
const CROP_RULES=2,SEEDS_PER_PACK=5,FERTILIZER_STAGE=.25,SPRAY_STAGE=.75;
const CROP_TOOLS={
  fert:{key:'F',icon:'🪴',name:'Phân hữu cơ',action:'Bón phân',price:4},
  spray:{key:'X',icon:'🧴',name:'Thuốc trừ sâu',action:'Xịt thuốc',price:3},
};
const KEYS=Object.keys(CROPS),FRY={cost:15,time:45,price:60,max:4},FEED=4,WATER=14,FED=20;
const SAVE_KEY = 'nongtrai_v2', GUAVA_PRICE = 16, GUAVA_REGROW = 45;
const PUMP_PRICE = 90, PUMP_ENERGY = 3;
const MOUNTAIN_DRINK_PRICE=30,MOUNTAIN_DRINK_ENERGY=40;
const DOCK_FOOD_MENU=[
  {id:'banh_chuoi',name:'🍌 Bánh chuối nướng (+20 ⚡)',price:10,energy:20,desc:'Nóng hổi thơm bơ · Ăn ngay'},
  {id:'nuoc_mia',name:'🥤 Nước mía tắc (+35 ⚡)',price:18,energy:35,desc:'Giải khát mát lạnh · Ăn ngay'},
  {id:'banh_xeo',name:'🥞 Bánh xèo miền Tây (+55 ⚡)',price:28,energy:55,desc:'Giòn rụm rau sống · Ăn ngay'},
  {id:'che_buoi',name:'🍧 Chè bưởi cốt dừa (+80 ⚡)',price:40,energy:80,desc:'Bồi bổ sức lực · Ăn ngay'},
];
let dockFoodEnergyStamp=-1;
let pumpStamp='', pumpPulseUntil=0;
const emptyPlot = () => ({s:1,c:null,p:0,w:0,f:0,sprayed:false});

function loadPlot(raw,rules){
  if(raw?.s===2)return {...emptyPlot(),s:2};
  if(raw?.s!==3||!Object.hasOwn(CROPS,raw.c))return emptyPlot();
  const duration=CROPS[raw.c].time;
  const plot={...emptyPlot(),s:3,c:raw.c,w:Number.isFinite(raw.w)?Math.max(0,Math.min(raw.w,WATER)):0};
  if(typeof raw.sprayed==='boolean'){
    plot.f=raw.f>0?1:0;
    plot.sprayed=raw.sprayed;
    const progress=rules===CROP_RULES?raw.p:raw.p/PREVIOUS_CROP_TIMES[raw.c]*duration;
    plot.p=Number.isFinite(progress)?Math.max(0,Math.min(progress,cropGrowthLimit(plot))):0;
  }else{
    const progress=Number.isFinite(raw.p)?Math.max(0,Math.min(raw.p/LEGACY_CROP_TIMES[raw.c],1)):0;
    plot.p=progress*duration;
    plot.f=Number(Boolean(raw.f)||progress>FERTILIZER_STAGE);
    plot.sprayed=progress>SPRAY_STAGE;
    plot.p=Math.min(plot.p,cropGrowthLimit(plot));
  }
  return plot;
}

function cropGrowthLimit(plot){
  const stage=plot.f?(plot.sprayed?1:SPRAY_STAGE):FERTILIZER_STAGE;
  return CROPS[plot.c].time*stage;
}

function cropCareNeeded(plot){
  if(plot.p<cropGrowthLimit(plot))return null;
  if(!plot.f)return 'fert';
  return plot.sprayed?null:'spray';
}

function cropReady(plot){
  return plot.s===3&&plot.p>=CROPS[plot.c].time&&plot.f>0&&plot.sprayed;
}

function cropSupplyCount(item,includeStored=false){
  return (S.items[item]||0)+(includeStored?(S.store[item]||0):0);
}

function treatCrop(plot,item,includeStored=false){
  if(cropCareNeeded(plot)!==item||(item==='fert'&&plot.w<=0))return false;
  if(!consumeFarmSupply(S.items,item,includeStored?item:null))return false;
  if(item==='fert')plot.f++;
  else plot.sprayed=true;
  return true;
}

function fresh(){
  const upgrades=Object.fromEntries(FARM_SERVICES.map(({id})=>[id,false]));
  const fishFry=Object.fromEntries(Object.keys(FISH_SPECIES).map(id=>[fishFryItemId(id),id==='ro'?1:0]));
  const young=Object.fromEntries(Object.values(ANIMALS).map(type=>[type.item,0]));
  return {
    money:60, seeds:{lua:3}, items:{...fishFry,...young,feed:2,fert:6,spray:3,energyDrink:0,frogNet:0,frog:0}, crops:{},
    fish:0, egg:0, goatMilk:0, wild:0, caLinh:0, guava:0, guavaReadyAt:0, clock:0, en:100, store:{},
    deliveries:{day:0,ids:[]}, pumpOwned:false, angling:freshAngling(),services:loadTownServices(),
    upgrades, guardDog:false, pets:loadPets(),garage:loadPersonalGarage(),arcade:{}, homeMealDay:0, neighborTrades:{}, deliveryOrder:null, homeSale:null, rideBooking:null, duckReleaseDay:0,
    boating:false,boatOwned:false,boatRented:false,marketSeed:Math.floor(Math.random()*0x100000000),marketAnnouncedDay:0,weather:{rain:0,cooldown:50},
    cropRules:CROP_RULES,farmXp:0,farmhand:null,planter:null,planterPlan:loadPlanterPlan(),renewals:[],workerBills:loadWorkerBills(),
    plots:Array.from({length:activeFarmBeds({upgrades}).at(-1).end}, emptyPlot), pond:[],
    farmedFish:Object.fromEntries(Object.keys(FISH_SPECIES).map(id=>[id,0])),coop:{ch:[],eggs:0,nextTag:1},
  };
}
function load(){
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!Array.isArray(saved?.plots)) return null;
    const defaults = fresh(), state = {...defaults, ...saved};
    for (const key of ['seeds', 'crops', 'store', 'coop']) {
      if (!state[key] || typeof state[key] !== 'object' || Array.isArray(state[key])) state[key] = defaults[key];
    }
    if (!Number.isFinite(state.clock)||state.clock<0) state.clock = 0;
    loadHerd(state.coop,state.clock);
    state.pond = Array.isArray(state.pond)?state.pond.filter(Boolean).map(fish=>({
      id:Object.hasOwn(FISH_SPECIES,fish.id)?fish.id:'ro',
      p:Number.isFinite(fish.p)?Math.max(0,Math.min(FRY.time,fish.p)):0,
      f:Number.isFinite(fish.f)?Math.max(0,fish.f):0,
    })):[];
    state.items = {...defaults.items,fert:0,spray:0,...saved.items};
    state.items.energyDrink=Number.isSafeInteger(state.items.energyDrink)&&state.items.energyDrink>0?state.items.energyDrink:0;
    state.items.frogNet=state.items.frogNet===1?1:0;
    state.items.frog=Number.isSafeInteger(state.items.frog)&&state.items.frog>0?state.items.frog:0;
    for(const id of Object.keys(FISH_SPECIES)){
      const key=fishFryItemId(id),count=state.items[key];
      state.items[key]=Number.isSafeInteger(count)&&count>0?count:0;
    }
    state.farmedFish=Object.fromEntries(Object.keys(FISH_SPECIES).map(id=>{
      const count=saved.farmedFish?.[id];
      return [id,Number.isSafeInteger(count)&&count>0?count:0];
    }));
    state.upgrades=Object.fromEntries(FARM_SERVICES.map(({id})=>[id,saved.upgrades?.[id]===true]));
    state.farmXp=loadFarmXp(saved.farmXp,state.upgrades);
    state.guardDog=saved.guardDog===true;
    state.pets=loadPets(saved.pets);
    state.garage=loadPersonalGarage(saved.garage);
    state.services=loadTownServices(saved.services);
    state.plots=Array.from({length:activeFarmBeds(state).at(-1).end},(_,i)=>loadPlot(saved.plots[i],saved.cropRules));
    state.boatOwned=saved.boatOwned===true;
    state.boatRented=saved.boatRented===true&&!state.boatOwned;
    state.marketSeed=Number.isInteger(saved.marketSeed)&&saved.marketSeed>=0&&saved.marketSeed<=0xffffffff?
      saved.marketSeed:(Math.trunc(state.clock*1000)^2049491257)>>>0;
    state.marketAnnouncedDay=Number.isSafeInteger(saved.marketAnnouncedDay)&&saved.marketAnnouncedDay===gameDay(state.clock)?saved.marketAnnouncedDay:0;
    state.farmhand=loadFarmhand(saved.farmhand,state.clock);
    state.planter=loadFarmhand(saved.planter,state.clock);
    state.planterPlan=loadPlanterPlan(saved.planterPlan);
    state.renewals=Array.isArray(saved.renewals)?[...new Set(saved.renewals.filter(key=>Object.hasOwn(WORKER_ROLES,key)))]:[];
    state.cropRules=CROP_RULES;
    state.workerBills=loadWorkerBills(saved.workerBills);
    state.duckReleaseDay=Number.isSafeInteger(saved.duckReleaseDay)&&saved.duckReleaseDay===gameDay(state.clock)?saved.duckReleaseDay:0;
    if (!Number.isSafeInteger(state.caLinh)||state.caLinh<0) state.caLinh=0;
    if (!Number.isSafeInteger(state.deliveries?.day)||!Array.isArray(state.deliveries.ids)) state.deliveries=defaults.deliveries;
    state.pumpOwned=saved.pumpOwned===true;
    state.homeMealDay=Number.isSafeInteger(saved.homeMealDay)&&saved.homeMealDay>0?saved.homeMealDay:0;
    state.neighborTrades={};
    for(const {id} of NEIGHBOR_HOMES){
      const day=saved.neighborTrades?.[id];
      if(Number.isSafeInteger(day)&&day>0)state.neighborTrades[id]=day;
    }
    state.angling=loadAngling(saved.angling,state.store,state.caLinh);
    state.deliveryOrder=loadDeliveryOrder(saved.deliveryOrder,state.clock);
    state.homeSale=loadHomeSale(saved.homeSale,state.clock);
    delete state.rideStop;
    state.arcade=loadArcade(saved.arcade);
    state.boating=saved.boating===true;
    state.boatTrip=state.boating&&!state.boatOwned?loadBoatTrip(saved.boatTrip):null;
    state.weather={
      rain:Number.isFinite(saved.weather?.rain)?Math.max(0,saved.weather.rain):0,
      cooldown:Number.isFinite(saved.weather?.cooldown)?Math.max(0,saved.weather.cooldown):50,
    };
    if (!Array.isArray(state.pp) || state.pp.length !== 4 || !state.pp.every(Number.isFinite)) delete state.pp;
    else if([16.5*T,14.1*T].includes(state.pp[2])&&state.pp[3]===7.6*T)state.pp.splice(2,2,CART_HOME.x,CART_HOME.y);
    return state;
  } catch {
    return null;
  }
}
function save(){
  if (!started) return false;
  const position = scene ? sceneDoor() : restingBench
    ? {x:P.x,y:restingBench.y+restingBench.h+12} : P;
  S.rideBooking=saveRide();
  S.rideReturns=saveRideReturns();
  S.pp = [position.x, position.y, C.x, C.y];
  S.clock = t;
  S.boating=boating;
  S.boatTrip=saveBoatTrip();
  S.weather={rain:Math.max(0,rain),cooldown:Math.max(0,rainCd)};
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    saveAvailable = true;
    return true;
  } catch {
    return false;
  }
}
const say=t=>$("msg").textContent=t;
let S=load(), saveAvailable=Boolean(S);
S ??= fresh();
let sel="lua",tool="seed",open=false,tg=null,t=S.clock,last=performance.now(),lastSave=0,lastHint="",rain=0,rainCd=50,fish=null,fx=[],camX=0,camY=0,pull=false,C={...CART_HOME},stepT=0,mountainStaminaTimer=0,started=false,paused=false,curShop=SHOPS[0],dest=-1,fade=0,scene=null,restingBench=null,lastBenchRest=-Infinity;
const P={x:8*T,y:7.6*T,d:"d",m:0},K={};

/* ---- audio ---- */
let AC=null,G,MUSG,SFXG,muted=false;try{muted=localStorage.getItem('nongtrai_mute')==='1'}catch(e){}
function tone(f,d,ty,v,at,dest,sl){
  if(!AC)return;const t0=AC.currentTime+(at||0),o=AC.createOscillator(),g=AC.createGain();
  o.type=ty||'sine';o.frequency.setValueAtTime(f,t0);if(sl)o.frequency.exponentialRampToValueAtTime(sl,t0+d);
  g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(v||.3,t0+.015);g.gain.exponentialRampToValueAtTime(.0001,t0+d);
  o.connect(g);g.connect(dest||SFXG);o.start(t0);o.stop(t0+d+.05);
}
function noise(d,fq,v,at){
  if(!AC)return;const t0=AC.currentTime+(at||0),n=AC.sampleRate*d|0,b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<n;i++)a[i]=Math.random()*2-1;
  const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;fl.type='bandpass';fl.frequency.value=fq;
  g.gain.setValueAtTime(v||.3,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);
  s.connect(fl);fl.connect(g);g.connect(SFXG);s.start(t0);
}
function sfx(k){
  if(!AC||muted)return;
  ({step:()=>noise(.06,300+Math.random()*200,.08),
    till:()=>{noise(.18,500,.35);tone(110,.15,'triangle',.3,0,0,60)},
    plant:()=>{tone(520,.1,'sine',.25,0,0,780);tone(780,.12,'sine',.2,.08)},
    water:()=>{noise(.35,1800,.25);tone(900,.2,'sine',.08,.05,0,500)},
    harvest:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.18,'triangle',.25,i*.07)),
    coin:()=>{tone(988,.08,'square',.12);tone(1319,.25,'square',.12,.08)},
    buy:()=>{tone(660,.08,'square',.1);tone(440,.15,'square',.1,.07)},
    bell:()=>{tone(1568,.5,'sine',.25);tone(2093,.6,'sine',.15,.05)},
    egg:()=>{tone(700,.07,'sine',.25,0,0,900);tone(900,.1,'sine',.25,.08)},
    cluck:()=>{tone(400,.08,'square',.1,0,0,600);tone(500,.08,'square',.1,.1,0,700)},
    bark:()=>{for(const at of [0,.18]){noise(.11,650,.2,at);tone(245,.12,'triangle',.13,at,0,120)}},
    cast:()=>{noise(.3,900,.2);tone(600,.25,'sine',.12,0,0,200)},
    bite:()=>{tone(1200,.1,'sine',.3);tone(1200,.1,'sine',.3,.12)},
    fish:()=>{noise(.4,600,.35);tone(300,.3,'sine',.2,0,0,800)},
    clack:()=>{noise(.05,2500,.3);tone(180,.1,'square',.15)},
    rain:()=>noise(1.2,3000,.15),honk:()=>{tone(330,.2,'square',.1);tone(415,.2,'square',.1)}}[k]||(()=>{}))();
}
const CHD=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7]],PENT=[523.3,587.3,659.3,784,880,1046.5];
let bar=0;
function playBar(){
  if(!AC||muted)return;const c=CHD[bar++%4];
  tone(c[0]/2,2.3,'triangle',.5,0,MUSG);
  c.forEach((f,i)=>tone(f,.9,'sine',.35,i*.6,MUSG));
  for(let i=0;i<4;i++)if(Math.random()<.65)tone(PENT[Math.random()*6|0],.5,'sine',.3,i*.6+.3,MUSG);
}
function initAudio(){
  if(AC){AC.resume();return}
  try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  G=AC.createGain();G.gain.value=muted?0:1;G.connect(AC.destination);
  MUSG=AC.createGain();MUSG.gain.value=.12;MUSG.connect(G);
  SFXG=AC.createGain();SFXG.gain.value=.5;SFXG.connect(G);
  playBar();setInterval(playBar,2400);
}
/* ---- input ---- */
const MAP={arrowleft:"l",a:"l",arrowright:"r",d:"r",arrowup:"u",w:"u",arrowdown:"d",s:"d"};
function clearMovement(){Object.keys(K).forEach(k=>K[k]=0)}
function cycleDestination(){
  if (!started || paused || open || taxiTrip) return;
  if (isRentedBoat()) return openBoatCharter();
  do{
    dest = (dest + 2) % (DEST.length + 1) - 1;
  }while(dest>=0&&(DEST[dest]===RIDE_MEETING||Boolean(DEST[dest].boatOnly)!==boating||DEST[dest].seasonal&&!isFloodSeason()||DEST[dest].marketOnly&&!marketIsOpen()));
  say(dest < 0 ? 'Đã tắt chỉ đường.' : 'Đang chỉ hướng tới ' + DEST[dest].n.toLowerCase() + '.');
}
function dropCart(){
  if (!started || paused || open || !pull) return;
  pull = false;
  say('Đã thả xe hàng.');
}
function selectCropTool(item){
  if(!started||open||paused||taxiTrip)return;
  tool=tool===item?'seed':item;
  say(tool==='seed'?'Đã chọn hạt giống.':CROP_TOOLS[item].action+' · Đứng cạnh cây rồi bấm E.');
  hud();
}
addEventListener("keydown",e=>{const k=e.key.toLowerCase();
  const restart=$('restartConfirm');
  if(restart.open){
    if(k==='escape'){e.preventDefault();restart.close()}
    else if(e.repeat&&(k==='enter'||k===' '))e.preventDefault();
    return;
  }
  if(e.repeat&&(k==='escape'||(shopQuote||arcadeIsOpen())&&(k==='enter'||k===' '))){e.preventDefault();return}
  if(MAP[k]&&started&&!paused&&(!open||drivingExam?.mode==='practice')){K[MAP[k]]=1;e.preventDefault()}
  else if(k==="e"||k===" "||k==="enter"){if(!open&&started&&!paused&&(k==="e"||e.target.tagName!=="BUTTON")){if(!e.repeat)act();e.preventDefault()}}
  else if(k==="escape"){if(gameExpanded()){e.preventDefault();toggleGameFullscreen()}else if(drivingExam)closeDrivingExam();else if(shopQuote)backToCatalog();else if(arcadeIsOpen()&&arcadeGame)chooseArcade(null);else if(open)closeShop();else if(started&&!paused)showMenu("pause");else if(started){paused=false;$("menu").hidden=true}}
  else if(k==="h"&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.closest?.('input,select,textarea,[contenteditable]')){
    e.preventDefault();toggleGameFullscreen();
  }
  else if(k==="m"){initAudio();setMute(!muted)}
  else if((k==="f"||k==="x")&&!e.repeat)selectCropTool(k==="f"?'fert':'spray');
  else if(k==="g"&&!e.repeat)cycleDestination();
  else if(k==="q")dropCart();
  else if(k>="0"&&k<="9"&&started&&!open&&!paused){const q=k==='0'?9:+k-1;if(KEYS[q]){sel=KEYS[q];tool="seed";hud()}}});
addEventListener("keyup",e=>{const k=MAP[e.key.toLowerCase()];if(k)K[k]=0});
addEventListener("blur",clearMovement);
document.querySelectorAll(".pad button").forEach(b=>{const k=b.dataset.k;
  b.addEventListener("pointerdown",e=>{e.preventDefault();K[k]=1});
  ["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>K[k]=0))});
$("act").onclick=act;
$('closeDrivingExam').onclick=closeDrivingExam;
for(const button of $('practiceControls').querySelectorAll('button')){
  const key=button.dataset.drive;
  button.onpointerdown=event=>{event.preventDefault();button.setPointerCapture(event.pointerId);K[key]=1};
  button.onlostpointercapture=button.onpointerup=button.onpointercancel=()=>{K[key]=0};
}
$("buyMountainDrink").onclick=buyMountainDrink;
$("closeMountainShop").onclick=closeShop;
$("closeDockFood").onclick=closeShop;
$("closeSeafood").onclick=closeShop;
$("seafoodSellAll").onclick=()=>sellAllSeafood();
$("touchGuide").onclick=cycleDestination;
$("touchDrop").onclick=dropCart;
$("gearBtn").onclick=openTackle;
$("closeTackle").onclick=()=>atTackleShop()?leaveShop():closeShop();
$("hireBoat").onclick=()=>hireBoat();
$("buyBoat").onclick=buyBoat;
$("marketGuide").onclick=guideToMarket;
$("marketSellAll").onclick=()=>sellAtMarket();
$("closeBoat").onclick=closeShop;
$("changeBoatStop").onclick=openBoatCharter;
$("returnBoat").onclick=returnBoat;
$("closeRealty").onclick=leaveShop;
for(const key of ['planter_empty','planter_animals','planter_fish'])$(key).onchange=updatePlanterPlan;
$('showWorkerRenewal').onclick=()=>openWorkerRenewal(true);
$('openPlantingOrder').onclick=()=>openPlantingOrder(true);
$('confirmPlantingOrder').onclick=confirmPlantingOrder;
$('closePlantingOrder').onclick=closeShop;
$('payWorkerBill').onclick=settleWorkerBill;
$('renewWorker').onclick=()=>answerWorkerRenewal(true);
$('declineWorker').onclick=()=>answerWorkerRenewal(false);
$("checkoutPay").onclick=payPurchase;
$("checkoutBack").onclick=backToCatalog;
$("checkoutLeave").onclick=leaveShop;
$("checkoutCount").oninput=updateCheckoutQuantity;
$("checkoutLess").onclick=()=>stepCheckoutQuantity(-1);
$("checkoutMore").onclick=()=>stepCheckoutQuantity(1);
$("closeDelivery").onclick=closeShop;
$("deliveryStore").onchange=chooseDeliveryStore;
$("deliveryItem").onchange=chooseDeliveryItem;
$("deliveryQuantity").oninput=renderDeliveryQuote;
$("deliverPay").onclick=placeDeliveryOrder;
$("deliveryAdd").onclick=addDeliveryItem;
$("phoneBuy").onclick=()=>showPhoneMode('buy');
$("phoneSell").onclick=()=>showPhoneMode('sell');
$("homeSaleSelectAll").onclick=selectAllHomeSale;
$("homeSaleConfirm").onclick=placeHomeSale;
$("rideGuide").onclick=openRideDesk;
$("ridePay").onclick=payRide;
$("rideClose").onclick=closeShop;
$("closeLivestock").onclick=closeShop;
$("penFeed").onclick=feedPen;
$("penFeedAll").onclick=quickFeed;
$("quickFeed").onclick=quickFeed;
$("penWater").onclick=waterPen;
$("penCollect").onclick=collectPen;
$("duckRelease").onclick=toggleDuckSwimming;
$("arcadeBack").onclick=()=>chooseArcade(null);
$("closeArcade").onclick=leaveArcade;
$("arcadeGuide").onclick=()=>{
  if(!started||paused||open||boating||scene)return;
  dest=DEST.indexOf(ARCADE_HALL);
  say('Theo mũi tên đến trung tâm giải trí, rồi bấm E để vào.');
};
$("realtyGuide").onclick=()=>{
  if(!started||paused||open||boating)return;
  dest=DEST.indexOf(REALTY);
  say('Theo mũi tên đến văn phòng Nhà đất ở thị trấn, rồi bấm E.');
};

/* ---- world ---- */
const overlapsActor=(x,y,r)=>x+6>r.x&&x-6<r.x+r.w&&y>r.y&&y-6<r.y+r.h;
const cartNear=point=>Math.hypot(C.x-point.x,C.y-point.y)<120;

function blockedOutside(x,y,allowGate=false){
  if(x-6<0||x+6>GW*T||y-6<0||y>GH*T)return true;
  if(overlapsActor(x,y,farmPond()))return true;
  if(!allowGate&&gateSwing<.83&&overlapsActor(x,y,FARM_GATE_SOLID))return true;
  if(farmFence().some(({solid})=>overlapsActor(x,y,solid)))return true;
  return SOLID.some(r=>overlapsActor(x,y,r));
}
function blocked(x,y){
  if(scene)return blockedIn(x,y);
  return boating?boatBlocked(x,y):blockedOutside(x,y);
}

function target(){if(scene)return targetIn();
  if(personalRide)return {k:'personalVehicle'};
  if(taxiTrip)return null;
  if(boating)return boatTarget();
  if(restingBench)return {k:'parkBench',s:restingBench};
  if(atDeliveryGate()){
    if(deliveryReady())return {k:'deliveryHandoff',s:DELIVERY_GATE};
    if(homeSaleReady())return {k:'saleHandoff',s:DELIVERY_GATE};
  }
  const pickup=rideStopForPickup();
  let best=null,bd=1e9;
  S.plots.forEach((p,i)=>{const[cx,cy]=pc(i),d=Math.hypot(P.x-cx,P.y-8-cy);if(d<26&&d<bd){bd=d;best={k:"plot",i}}});
  let d=1e9;
  for(const s of STOREFRONTS){
    d=Math.hypot(P.x-s.x,P.y-s.y);
    if(d<(s===REALTY||s===TACKLE_SHOP?35:46)&&d<bd){bd=d;best={k:'shop',s}}
  }
  d=Math.hypot(P.x-DUCK_DOOR.x,P.y-DUCK_DOOR.y);if(d<36&&d<bd){bd=d;best={k:'duckPen',s:DUCK_DOOR}}
  [['home',HOUSEP],['wh',WHP]].forEach(([k,p])=>{d=Math.hypot(P.x-p.x,P.y-p.y);if(d<40&&d<bd){bd=d;best={k}}});
  for(const [k,s] of [['post',POST],['market',FLOAT_MARKET],['rentBoat',BOAT_RENTAL],['arcade',ARCADE_HALL]]){
    d=Math.hypot(P.x-s.x,P.y-s.y);
    if(d<35&&d<bd){bd=d;best={k,s}}
  }
  for(const s of NEIGHBOR_HOMES){
    d=Math.hypot(P.x-s.x,P.y-s.y);
    if(d<35&&d<bd){bd=d;best={k:'neighbor',s}}
  }
  d=Math.hypot(P.x-PUMP.x,P.y-PUMP.y);
  if(d<26&&d<bd){bd=d;best={k:'pump',s:PUMP}}
  if(!pull){d=Math.hypot(P.x-C.x,P.y-C.y);if(d<44&&d<bd){bd=d;best={k:"cart"}}}
  const pond=farmPond();
  const dx=Math.max(pond.x-P.x,0,P.x-pond.x-pond.w),dy=Math.max(pond.y-P.y,0,P.y-pond.y-pond.h);
  d=Math.hypot(dx,dy);if(d<18&&d<bd){bd=d;best={k:"pond",s:pond}}
  for (const spot of FISHING_SPOTS) {
    if(spot.seasonal&&!isFloodSeason())continue;
    d = Math.hypot(P.x-spot.x, P.y-spot.y);
    if (d < 25 && d < bd) { bd = d; best = {k:'fishing',s:spot}; }
  }
  const frog=nearbyLotusFrog(P.x,P.y);
  if(frog&&(S.items.frogNet||frog.distance<24)){
    if(S.items.frogNet||frog.distance<bd){bd=frog.distance;best={k:'lotusFrog',s:frog.frog}}
  }
  d=Math.hypot(P.x-MOUNTAIN_KIOSK.x,P.y-MOUNTAIN_KIOSK.y);
  if(d<34&&d<bd){bd=d;best={k:'mountainKiosk',s:MOUNTAIN_KIOSK}}
  d=Math.hypot(P.x-DOCK_FOOD_VENDOR.x,P.y-DOCK_FOOD_VENDOR.y);
  if(d<44&&d<bd){bd=d;best={k:'dockFood',s:DOCK_FOOD_VENDOR}}
  d=Math.hypot(P.x-SEAFOOD_VENDOR.x,P.y-SEAFOOD_VENDOR.y);
  if(d<46&&d<bd){bd=d;best={k:'seafood',s:SEAFOOD_VENDOR}}
  d=Math.hypot(P.x-MOUNTAIN_GATE.x,P.y-MOUNTAIN_GATE.y);
  if(d<38&&d<bd){bd=d;best={k:'mountainGate',s:MOUNTAIN_GATE}}
  d = Math.hypot(P.x-ORCHARD.x, P.y-ORCHARD.y);
  if (d < 26 && d < bd) best = {k:'orchard',s:ORCHARD};
  for(let i=0;i<PARK_BENCHES.length;i++){
    if(parkIsActive()&&PARK_SEATED_VISITORS.some(visitor=>visitor.bench===i))continue;
    const bench=PARK_BENCHES[i],x=bench.x+bench.w/2,y=bench.y+bench.h+12;
    d=Math.hypot(P.x-x,P.y-y);
    if(d<38&&d<bd){bd=d;best={k:'parkBench',s:bench}}
  }
  for(const s of parkChatTargets()){
    d=Math.hypot(P.x-s.x,P.y-s.y);
    if(d<36&&d<bd){bd=d;best={k:'parkChat',s}}
  }
  if(S.guardDog||S.pets.female){
    for(const s of petWorldPoses()){
      d=Math.hypot(P.x-s.x,P.y-s.y);
      if(d<43&&d<bd){bd=d;best={k:'petDog',s}}
    }
  }
  return best||(!S.deliveryOrder&&!S.homeSale&&nearRideStop(pickup)?{k:'courierRide',s:pickup.drop}:null);
}
function update(dt){
  expireRidePickup();
  const riding=Boolean(taxiTrip);
  updateFarmGate(dt);
  const traffic=scene||boating||riding?[]:roadVehicles();
  if(restingBench&&(K.r||K.l||K.d||K.u)){
    const bench=restingBench;
    restingBench=null;P.y=bench.y+bench.h+12;
    say('Bạn đứng dậy khỏi ghế công viên.');
  }
  if(!open&&!riding&&!restingBench){
    let dx=(K.r?1:0)-(K.l?1:0),dy=(K.d?1:0)-(K.u?1:0);
    if(personalRide)movePersonalVehicle(dt,traffic);
    else if(isRentedBoat()){
      if((dx||dy)&&!boatTrip&&!fish&&t-lastBoatSteerHint>3){
        lastBoatSteerHint=t;
        say('Ghe thuê có bác lái đò chèo. Dùng "Đổi điểm ghe" hoặc "Về bến" ở thanh công cụ.');
      }
      updateBoatTrip(dt);
    }else if(dx||dy){
      const n=Math.hypot(dx,dy);
      const cart=pull?equippedFarmCart():null;
      const cartPace=cart?cart.pace*(.65+.35*S.garage.owned[cart.id].condition/100):110;
      const pace=boating?BOAT_SPEED:cartPace;
      const s=pace*dt/n;
      const nx=P.x+dx*s,ny=P.y+dy*s;
      if(!blocked(nx,P.y)&&(boating?!boatHitsNpc(nx,P.y):!playerBlockedByVehicle(nx,P.y,traffic)))P.x=nx;
      if(!blocked(P.x,ny)&&(boating?!boatHitsNpc(P.x,ny):!playerBlockedByVehicle(P.x,ny,traffic)))P.y=ny;
      P.d=Math.abs(dx)>=Math.abs(dy)?(dx>0?"r":"l"):(dy>0?"d":"u");P.m+=dt;stepT-=dt;
      if(stepT<=0){stepT=boating?.85:.3;sfx(boating?'water':'step')}}
    else P.m=0;
  }
  rainCd-=dt;
  if(rain>0){rain-=dt;S.plots.forEach(p=>{if(p.s===3)p.w=WATER});if(rain<=0)say("Trời tạnh mưa.")}
  else if(rainCd<=0){rain=20;rainCd=70+Math.random()*60;sfx('rain');say("Trời mưa rồi, cây được tưới miễn phí.")}
  fx.forEach(f=>{f.l-=dt;f.y-=24*dt});fx=fx.filter(f=>f.l>0);
  if(pull){
    const dx=P.x-C.x,dy=P.y-C.y,dd=Math.hypot(dx,dy);
    if(dd>34){
      const beforeX=C.x,beforeY=C.y;
      const m=(dd-34)/dd,nx=C.x+dx*m,ny=C.y+dy*m;
      if(!blockedOutside(nx,C.y))C.x=nx;
      if(!blockedOutside(C.x,ny))C.y=ny;
      const cart=equippedFarmCart();
      if(cart)wearPersonalVehicle(cart,Math.hypot(C.x-beforeX,C.y-beforeY));
      if(Math.hypot(P.x-C.x,P.y-C.y)>68){pull=false;say('Xe hàng vướng lối. Quay lại móc xe để kéo tiếp.')}
    }
  }
  if(!riding&&!personalRide&&!restingBench&&(blocked(P.x,P.y)||playerBlockedByVehicle(P.x,P.y,traffic)))unstick();
  updateRideDispatch();updateTraffic(dt);updateBoatTraffic(dt);updateParkVisitors(dt);moveWithShipper();
  updateDogWalk(dt);
  if(scene==='mountain'&&(K.r||K.l||K.d||K.u)){
    mountainStaminaTimer+=dt;
    if(mountainStaminaTimer>=.5){mountainStaminaTimer-=.5;S.en=Math.max(0,(S.en??100)-1.5)}
  }else mountainStaminaTimer=0;
  if(scene==='mountain')updateMountainWildAnimals(dt);
  updateLotusFrogs();
  fade=Math.max(0,fade-dt*.7);S.en=Math.min(100,(S.en==null?100:S.en)+dt*.6);
  tg=target();
  tickFishing(dt,tg?.s);
}

/* ---- actions ---- */
function act(){
  if(open||paused||!started||taxiTrip)return;
  const g=target();
  if(g?.k==='personalVehicle')return parkPersonalVehicle();
  if(!g){
    if(isRentedBoat())return boatTrip?say('Bác lái đò đang chèo đưa bạn tới '+boatTrip.label.toLowerCase()+'.'):openBoatCharter();
    return say(boating?'Lái ghe đến phao ngư trường rồi thả câu.':'Đi tới ô đất, cửa hàng hoặc ao cá rồi bấm hành động.');
  }
  if(g.k==='parkBench')return toggleParkBench(g.s);
  if(g.k==='parkChat')return openParkChat(g.s);
  if(g.k==='petDog')return openPetPanel(g.s.dog);
  if(g.k==='lotusFrog')return catchLotusFrog(g.s);
  if(g.k==="shop"){curShop=g.s;enter('merchant');return talkMerchant()}
  if(g.k==="counter")return talkMerchant();
  if(g.k==='arcade'){enter('arcade');return openArcade()}
  if(g.k==='arcadeDesk')return openArcade();
  if(g.k==='neighbor')return enterNeighbor(g.s);
  if(g.k==='neighborTalk')return talkToNeighbor(g.s);
  if(g.k==="pond")return pondAct(g.s);
  if(g.k==="fishing")return fishAct(g.s);
  if(g.k==="rentBoat")return offerBoatRental();
  if(g.k==="dockBoat")return returnBoat();
  if(g.k==="post"||g.k==="market")return openTown(g.k);
  if(g.k==="pump"){
    if(!S.pumpOwned)return say('Bạn có thể mua máy bơm ở tiệm tạp hóa với giá '+PUMP_PRICE+'đ.');
    open=true;clearMovement();$("pump").hidden=false;renderPump();
    return;
  }
  if(g.k==="orchard"){
    if(t<S.guavaReadyAt)return say('Ổi chưa chín. Hãy quay lại sau.');
    S.guava++; S.guavaReadyAt=t+GUAVA_REGROW;
    pop('🟢 +1');say('Hái được 1 quả ổi. Bạn có thể bán ở tiệm tạp hóa.');
    hud();save();return;
  }
  if(g.k==='barnPen')return openLivestock(g.s.id);
  if(g.k==='duckPen')return openLivestock('vit');
  if(g.k==='mountainGate')return enter('mountain');
  if(g.k==='mountainKiosk')return openMountainShop();
  if(g.k==='dockFood')return openDockFoodShop();
  if(g.k==='seafood')return openSeafoodShop();
  if(g.k==='mountainStation'){
    const altitude=g.s.altitude;
    leave();say('Cáp treo đưa bạn từ độ cao '+altitude+'% xuống chân núi.');hud();save();return;
  }
  if(g.k==='home'||g.k==='wh')return enter(g.k);
  if(g.k==='exit')return leave();
  if(g.k==='bed')return openHome('rest');
  if(g.k==='meal')return openHome('meal');
  if(g.k==='deliveryDesk')return openDeliveryDesk();
  if(g.k==='deliveryHandoff')return receiveDelivery();
  if(g.k==='saleHandoff')return finishHomeSale();
  if(g.k==='courierRide')return openRideDesk();
  if(g.k==='storage')return openWarehouse(g.s.group);
  if(g.k==="cart"){pull=true;sfx('clack');return say("Đã móc xe hàng. Kéo ra tiệm tạp hóa ngoài thị trấn để bán (Q: thả xe).")}
  const p=S.plots[g.i],c=p.c&&CROPS[p.c];
  if(p.s===1){if(!spend(3))return;p.s=2;sfx('till');say("Đã cuốc đất.")}
  else if(p.s===2){
    if(!(S.seeds[sel]>0))return say("Hết hạt "+CROPS[sel].n.toLowerCase()+". Ghé cửa hàng mua thêm.");
    if(!spend(2))return;
    sowPlot(p,sel);sfx('plant');say('Đã gieo '+CROPS[sel].n.toLowerCase()+'. Tưới nước để cây bắt đầu lớn.');
  }else if(cropReady(p)){
    if(!spend(1))return;
    harvestPlot(p);say('Thu hoạch 1 '+c.n.toLowerCase()+'.');pop(c.e+' +1');
  }else if(tool==='fert'||tool==='spray'){
    if(cropCareNeeded(p)!==tool)return say('Cây chưa cần '+CROP_TOOLS[tool].action.toLowerCase()+' lúc này.');
    if(tool==='fert'&&p.w<=0)return say('Đất đang khô. Bấm F rồi E để tưới trước khi bón phân.');
    if(!cropSupplyCount(tool))return say('Bạn đã hết '+CROP_TOOLS[tool].name.toLowerCase()+'. Có thể mua ở tiệm hạt giống.');
    if(!spend(2)||!treatCrop(p,tool))return;
    say(tool==='fert'?'Đã bón phân. Cây chỉ cần bón một lần.':'Đã xịt thuốc. Cây có thể lớn tiếp.');
    pop(CROP_TOOLS[tool].icon);tool='seed';
  }else if(p.w<=0){
    if(!spend(2))return;
    p.w=WATER;say('Đã tưới nước.');pop('💧');
  }else say(hintTxt(g));
  hud();save();
}

function toggleParkBench(bench){
  if(restingBench){
    const seat=restingBench;
    restingBench=null;
    P.x=seat.x+seat.w/2;P.y=seat.y+seat.h+12;P.d='d';P.m=0;
    sfx('step');say('Bạn đứng dậy khỏi ghế công viên.');save();return;
  }
  restingBench=bench;
  P.x=bench.x+bench.w/2;P.y=bench.y+8;P.d='u';P.m=0;
  const before=S.en??100;
  if(t-lastBenchRest>=30){
    S.en=Math.min(100,before+20);lastBenchRest=t;
    say('Bạn ngồi nghỉ và hồi '+Math.round(S.en-before)+' thể lực. Bấm E hoặc di chuyển để đứng dậy.');
  }else say('Bạn ngồi nghỉ trên ghế công viên. Bấm E hoặc di chuyển để đứng dậy.');
  sfx('bell');hud();save();
}

function pondAct(pond){
  if(fish?.spot===pond)return fishAct(pond);
  const f=S.pond,i=f.findIndex(x=>x.p>=FRY.time);
  if(i>=0){
    const [grown]=f.splice(i,1);
    S.farmedFish[grown.id]=(S.farmedFish[grown.id]||0)+1;
    gainFarmXp(2);
    pop(FISH_SPECIES[grown.id].name+' +1',grown.id);
    say('Thu hoạch 1 '+FISH_SPECIES[grown.id].name.toLowerCase()+'. Mang ra tiệm thú nuôi để bán.');
  }else if(f.length<pondCapacity()&&Object.keys(FISH_SPECIES).some(id=>S.items[fishFryItemId(id)]>0)){
    const id=Object.keys(FISH_SPECIES).find(species=>S.items[fishFryItemId(species)]>0);
    stockPond(id);
    say('Đã thả '+FISH_SPECIES[id].name.toLowerCase()+' giống xuống ao.');
  }
  else if(f.some(x=>x.f<=0)){
    if(feedPond())say("Đã cho cá ăn.")
    else say("Hết thức ăn. Mua thêm ở cửa hàng.")}
  else return fishAct(pond);
  hud();save();
}
function resetLotusFrogs(){
  for(const frog of LOTUS_FROGS){
    frog.caughtUntil=0;frog.state='idle';frog.alertAt=0;
    frog.jumpStart=0;frog.hiddenUntil=0;frog.splashAt=-9;
  }
}
function updateLotusFrogs(){
  const pondCx=LOTUS_POND.x+LOTUS_POND.w/2,pondCy=LOTUS_POND.y+LOTUS_POND.h/2;
  for(const frog of LOTUS_FROGS){
    if(frog.caughtUntil>t){frog.state='idle';continue}
    const rest=lotusFrogRestSpot(frog);
    const dist=scene||boating?Infinity:Math.hypot(P.x-rest.x,P.y-rest.y);
    if(frog.state==='idle'){
      if(dist<=78){
        frog.state='alert';frog.alertAt=t;
        frog.jumpDelay=frog.pad===undefined?.58:.68;
      }
    }else if(frog.state==='alert'){
      if(dist>105){
        frog.state='idle';
      }else if(t-frog.alertAt>=frog.jumpDelay){
        const vx=pondCx-rest.x,vy=pondCy-rest.y,len=Math.hypot(vx,vy)||1,jumpDist=64;
        frog.state='jumping';frog.jumpStart=t;frog.jumpDuration=.42;
        frog.fromX=rest.x;frog.fromY=rest.y;
        frog.toX=Math.min(LOTUS_POND.x+LOTUS_POND.w-28,Math.max(LOTUS_POND.x+28,rest.x+vx/len*jumpDist));
        frog.toY=Math.min(LOTUS_POND.y+LOTUS_POND.h-24,Math.max(LOTUS_POND.y+24,rest.y+vy/len*jumpDist));
      }
    }else if(frog.state==='jumping'){
      if(t-frog.jumpStart>=frog.jumpDuration){
        frog.state='hidden';frog.hiddenUntil=t+11;
        frog.splashAt=t;frog.splashX=frog.toX;frog.splashY=frog.toY;
        if(!scene&&Math.hypot(P.x-frog.toX,P.y-frog.toY)<220)sfx('water');
        if(!scene&&!open&&Math.hypot(P.x-frog.toX,P.y-frog.toY)<125){
          say('Ếch giật mình nhảy xuống hồ trốn rồi! Hãy lại gần thật nhanh và bấm E trước khi nó nhảy.');
        }
      }
    }else if(frog.state==='hidden'){
      if(t>=frog.hiddenUntil&&(dist>78||t>=frog.hiddenUntil+6)){
        frog.state='idle';frog.splashAt=t;frog.splashX=rest.x;frog.splashY=rest.y;
      }
    }
  }
}
function catchLotusFrog(frog){
  if(!LOTUS_FROGS.includes(frog)||frog.caughtUntil>t)return;
  if(!S.items.frogNet)return say('Muốn bắt ếch cần mua vợt ở quầy đồ câu.');
  if(nearbyLotusFrog(P.x,P.y)?.frog!==frog)return say('Ếch đã nhảy xuống hồ trốn mất rồi!');
  frog.state='idle';frog.alertAt=0;frog.splashAt=-9;
  frog.caughtUntil=t+45;
  S.items.frog=(S.items.frog||0)+1;
  pop('🐸 +1');
  say('Bắt được một con ếch nhỏ. Bạn đang có '+S.items.frog+' con.');
  hud();save();
}
function hintTxt(g){
  if(g?.k==='personalVehicle')return '[E] Xuống xe ở gần lề · WASD để lái';
  if(taxiTrip){
    const yielding=taxiTrip.at>0&&taxiTrip.braking&&taxiTrip.speed<2;
    const rerouting=t-taxiTrip.reroutedAt<3;
    const message=taxiTrip.overtake?'🛵 Shipper đang vượt xe':rerouting?'🛵 Shipper vừa đổi tuyến':yielding?'🛵 Shipper đang nhường đường':
      taxiTrip.passenger?'🛵 Đang đến '+taxiTrip.to.name.toLowerCase():'🛵 Shipper đang đến đón bạn';
    if(taxiTrip.passenger)return message;
    const left=Math.max(0,Math.ceil(taxiTrip.pickupDeadline-t));
    return message+' · Còn '+left+' giây chờ';
  }
  if(!g){
    if(isRentedBoat())return boatTrip?'🛶 Bác lái đò đang chèo đến '+boatTrip.label.toLowerCase()+'...':'[E] / G: nhờ bác lái đò chèo đi · Về bến để trả ghe';
    return boating?"G: chọn ngư trường · Về bến để trả ghe":scene==='mountain'?"Đi theo lối mòn; cáp treo ở các trạm sẽ đưa bạn xuống chân núi.":scene?"Đi xuống phía cửa rồi bấm E để ra ngoài":pull?"Đang kéo xe hàng · Q để thả xe":"";
  }
  if(g.k==='parkBench')return restingBench?'[E] Đứng dậy · di chuyển để rời ghế':'[E] Ngồi nghỉ trên ghế công viên';
  if(g.k==='parkChat')return '[E] Trò chuyện với '+g.s.name;
  if(g.k==='petDog')return '[E] Tương tác với '+g.s.dog.name;
  if(g.k==='lotusFrog')return S.items.frogNet?'[E] Dùng vợt bắt ếch':'Ếch đầm sen · Mua vợt ở quầy đồ câu';
  if(g.k==='exit')return scene==='mountain'?'[E] Xuống chân núi':'[E] Ra ngoài';
  if(g.k==='mountainGate')return '[E] Đi lên Núi Mây';
  if(g.k==='mountainKiosk')return '[E] Mua nước tăng lực · 30đ';
  if(g.k==='dockFood')return '[E] Mua đồ ăn vặt hồi thể lực';
  if(g.k==='seafood')return '[E] Mua bán thủy sản';
  if(g.k==='mountainStation')return '[E] Đi cáp treo xuống chân núi · '+g.s.altitude+'%';
  if(g.k==='arcade')return '[E] Vào trung tâm giải trí';
  if(g.k==='arcadeDesk')return '[E] Chọn trò chơi';
  if(g.k==='bed')return '[E] Nghỉ ngơi trên giường';
  if(g.k==='meal')return '[E] Ăn cơm tại bàn';
  if(g.k==='deliveryDesk')return '[E] Liên hệ cửa hàng để mua hoặc bán';
  if(g.k==='deliveryHandoff')return '[E] Nhận hàng từ shipper';
  if(g.k==='saleHandoff')return '[E] Giao hàng và nhận tiền';
  if(g.k==='courierRide')return '[E] Chọn điểm đến để shipper chở bạn';
  if(g.k==='storage')return g.s.group==='all'?'[E] Xem toàn bộ nhà kho':'[E] Mở kệ '+WAREHOUSE_GROUPS[g.s.group].toLowerCase();
  if(g.k==='barnPen')return '[E] Chăm chuồng '+ANIMALS[g.s.id].name.toLowerCase();
  if(g.k==='duckPen')return '[E] Chăm và thả vịt';
  if(g.k==='neighbor')return '[E] Ghé '+g.s.n.toLowerCase();
  if(g.k==='neighborTalk')return '[E] Nói chuyện với '+g.s.name;
  if(g.k==="exit")return"[E] Ra ngoài";if(g.k==="home")return"[E] Vào nhà";if(g.k==="wh")return"[E] Vào nhà kho";if(g.k==="cart")return"[E] Móc xe hàng vào để kéo";if(g.k==="shop")return"[E] Vào "+g.s.n.toLowerCase();
  if(g.k==="counter")return '[E] Nói chuyện với '+MERCHANTS[curShop.k].name;
  if(g.k==="post")return "[E] Xem đơn hàng bưu điện";
  if(g.k==="market")return marketIsOpen()?"[E] Bán hàng cho ghe chợ nổi":"[E] Xem giờ họp chợ nổi";
  if(g.k==="rentBoat")return S.boatOwned?'[E] Lái ghe của bạn':'[E] Mua hoặc thuê ghe';
  if(g.k==="dockBoat")return S.boatOwned?'[E] Cập bến và neo ghe':'[E] Cập bến và trả ghe';
  if(g.k==="pump")return S.pumpOwned?"[E] Chọn cụm luống để tưới":"[E] Xem giá máy bơm";
  if(g.s&&fish?.spot===g.s)return fishingHint();
  if(g.k==="fishing")return '[E] Câu cá · '+g.s.n;
  if(g.k==="orchard")return t<S.guavaReadyAt?'Ổi chín sau '+Math.ceil(S.guavaReadyAt-t)+' giây':'[E] Hái ổi';
  if(g.k==="pond"){const f=S.pond,hasFry=Object.keys(FISH_SPECIES).some(id=>S.items[fishFryItemId(id)]>0);return f.some(x=>x.p>=FRY.time)?"[E] Thu hoạch cá":hasFry&&f.length<pondCapacity()?"[E] Thả cá giống":f.some(x=>x.f<=0)?"[E] Cho cá ăn":'[E] Câu cá'}
  const p=S.plots[g.i];
  if(p.s===1)return"[E] Cuốc đất";
  if(p.s===2)return"[E] Gieo "+CROPS[sel].n.toLowerCase();
  if(cropReady(p))return '[E] Thu hoạch';
  const needed=cropCareNeeded(p);
  if(needed==='fert'&&p.w<=0)return tool==='seed'?'[E] Tưới để bón phân':CROP_TOOLS[tool].key+': cất công cụ rồi bấm E để tưới';
  if(needed){
    const {key,action,name}=CROP_TOOLS[needed];
    const care=needed==='fert'?action:action+' trừ sâu';
    if(!cropSupplyCount(needed))return 'Cần '+name.toLowerCase()+' · Mua ở tiệm hạt giống';
    return tool===needed?'[E] '+care:key+': '+care;
  }
  if(p.w<=0)return tool==='seed'?'[E] Tưới nước':CROP_TOOLS[tool].key+': cất công cụ rồi bấm E để tưới';
  return 'Cây đang lớn · '+Math.floor(100*p.p/CROPS[p.c].time)+'%';
}

function openMountainShop(){
  if(open||paused||!started)return;
  open=true;clearMovement();$('mountainShop').hidden=false;renderMountainShop();
}
function renderMountainShop(){
  $('mountainShopInfo').textContent='Thể lực '+Math.round(S.en??100)+'/100 · Nước đang có: '+(S.items.energyDrink||0)+' chai · Mỗi chai hồi '+MOUNTAIN_DRINK_ENERGY+' thể lực.';
  $('buyMountainDrink').disabled=S.money<MOUNTAIN_DRINK_PRICE;
}
function buyMountainDrink(){
  if(!open||S.money<MOUNTAIN_DRINK_PRICE)return;
  S.money-=MOUNTAIN_DRINK_PRICE;S.items.energyDrink=(S.items.energyDrink||0)+1;
  sfx('buy');say('Đã mua 1 chai nước tăng lực. Hãy dùng nút 🥤 trong lúc leo núi.');
  renderMountainShop();hud();save();
}
function drinkMountainEnergy(){
  if(!started||paused||open||scene!=='mountain'||!(S.items.energyDrink>0))return;
  if((S.en??100)>=100)return say('Thể lực đã đầy, hãy giữ chai nước lại.');
  const before=S.en??100;
  S.items.energyDrink--;S.en=Math.min(100,before+MOUNTAIN_DRINK_ENERGY);
  sfx('water');say('Bạn uống nước tăng lực và hồi '+Math.round(S.en-before)+' thể lực.');
  pop('⚡ +'+Math.round(S.en-before));hud();save();
}
function openDockFoodShop(){
  if(open||paused||!started)return;
  open=true;clearMovement();sfx('bell');
  $('dockFoodLine').textContent='Mời bạn ghé quầy! Chọn món ăn vặt để hồi thể lực nhé.';
  $('dockFoodShop').hidden=false;
  renderDockFoodShop();
}
function renderDockFoodShop(){
  const en=Math.round(S.en??100),list=$('dockFoodRows');
  dockFoodEnergyStamp=en;
  $('dockFoodInfo').textContent='⚡ Thể lực '+en+'/100 · 💰 '+S.money+'đ'+(en>=100?' · Thể lực đang đầy!':'');
  list.replaceChildren();
  for(const snack of DOCK_FOOD_MENU){
    const full=en>=100,poor=S.money<snack.price;
    const label=full?'Đầy ⚡':snack.price+'đ';
    row(list,snack.name,snack.desc,label,full||poor,()=>buyDockFood(snack));
  }
}
function buyDockFood(snack){
  if(!open||paused||$('dockFoodShop').hidden||S.money<snack.price||(S.en??100)>=100)return;
  const before=S.en??100;
  S.money-=snack.price;
  S.en=Math.min(100,before+snack.energy);
  const gained=Math.max(1,Math.round(S.en-before));
  const title=snack.name.replace(/\s*\([^)]*\)\s*/,'');
  sfx('coin');pop('⚡ +'+gained);
  $('dockFoodLine').textContent='Ngon tuyệt! Bạn vừa ăn '+title+' và hồi '+gained+' thể lực.';
  say('Thưởng thức '+title+' tại quầy ăn bến sông, hồi '+gained+' thể lực.');
  renderDockFoodShop();hud();save();
}
const FROG_PRICE=45;
function seafoodSellOffers(){
  const offers=[];
  const add=(name,price,count,takeOne,takeAll)=>{
    if(count<=0)return;
    offers.push({name,price,count,takeOne,takeAll});
  };
  add('🐸 Ếch đồng',FROG_PRICE,S.items.frog||0,()=>S.items.frog--,()=>S.items.frog=0);
  add('🐠 Cá',FRY.price,S.fish,()=>S.fish--,()=>S.fish=0);
  add('🐡 Cá câu',22,S.wild,()=>S.wild--,()=>S.wild=0);
  for(const [id,species] of Object.entries(FISH_SPECIES)){
    const caught=fishCount(id);
    add(species.icon+' '+species.name,species.price,caught,
      ()=>setFishCount(id,fishCount(id)-1),()=>setFishCount(id,0));
    const farmed=S.farmedFish[id]||0;
    add(species.icon+' '+species.name+' nuôi',species.price,farmed,
      ()=>S.farmedFish[id]--,()=>S.farmedFish[id]=0);
  }
  return offers;
}
function openSeafoodShop(){
  if(open||paused||!started)return;
  open=true;clearMovement();sfx('bell');
  $('seafoodLine').textContent='Cân cá tươi, ếch đồng giá cao và bán đủ loại cá giống thả ao!';
  $('seafoodShop').hidden=false;
  renderSeafoodShop();
}
function renderSeafoodShop(){
  const sellList=$('seafoodSellRows'),buyList=$('seafoodBuyRows');
  const offers=seafoodSellOffers();
  const total=offers.reduce((sum,o)=>sum+o.price*o.count,0);
  $('seafoodInfo').textContent='💰 Tiền: '+S.money+'đ · 🐟 Thủy sản đang mang: '+offers.reduce((sum,o)=>sum+o.count,0)+' con';
  $('seafoodSellAll').textContent='Bán hết thủy sản · '+total+'đ';
  $('seafoodSellAll').disabled=!offers.length;
  sellList.replaceChildren();
  if(!offers.length){
    const empty=document.createElement('small');
    empty.textContent='Bạn chưa mang cá hoặc ếch nào. Hãy câu cá hoặc bắt ếch ở Đầm Sen nhé!';
    sellList.appendChild(empty);
  }else{
    for(const offer of offers){
      row(sellList,offer.name+' ×'+offer.count,offer.price+'đ mỗi con','Bán 1',false,()=>{
        if($('seafoodShop').hidden)return;
        offer.takeOne();S.money+=offer.price;sfx('coin');
        $('seafoodLine').textContent='Đã cân '+offer.name+' với giá '+offer.price+'đ!';
        renderSeafoodShop();hud();save();
      });
    }
  }
  buyList.replaceChildren();
  row(buyList,'🍚 Thức ăn cá','Đủ '+FED+' giây cho cả ao · Hiện có ×'+S.items.feed,FEED+'đ',S.money<FEED,()=>{
    if($('seafoodShop').hidden||S.money<FEED)return;
    S.money-=FEED;S.items.feed++;sfx('coin');
    $('seafoodLine').textContent='Đã mua 1 túi thức ăn cá.';
    renderSeafoodShop();hud();save();
  });
  for(const [id,species] of Object.entries(FISH_SPECIES)){
    const key=fishFryItemId(id),owned=S.items[key]||0;
    row(buyList,species.icon+' '+species.name+' giống','Thả ao nuôi lớn · Hiện có ×'+owned,species.fryPrice+'đ',S.money<species.fryPrice,()=>{
      if($('seafoodShop').hidden||S.money<species.fryPrice)return;
      S.money-=species.fryPrice;S.items[key]=owned+1;sfx('coin');
      $('seafoodLine').textContent='Đã mua 1 con '+species.name.toLowerCase()+' giống.';
      renderSeafoodShop();hud();save();
    });
  }
}
function sellAllSeafood(){
  if($('seafoodShop').hidden)return;
  const offers=seafoodSellOffers();
  if(!offers.length)return;
  let total=0;
  for(const offer of offers){total+=offer.price*offer.count;offer.takeAll()}
  S.money+=total;sfx('coin');
  $('seafoodLine').textContent='Cân gọn lô thủy sản, thu về '+total+'đ tươi rói!';
  say('Bán thủy sản tại bến sông được '+total+'đ.');
  renderSeafoodShop();hud();save();
}

/* ---- UI ---- */
function hud(){
  refreshDeliveryStatus();
  refreshFarmStatus();
  $("returnBoat").hidden=!boating;
  $("returnBoat").textContent=isRentedBoat()?'Về bến trả ghe':'Về bến';
  $("changeBoatStop").hidden=!isRentedBoat()||Boolean(boatTrip);
  $("realtyGuide").hidden=boating;
  $("arcadeGuide").hidden=boating;
  $("rideGuide").hidden=boating;
  const freeCouriers=availableRideCouriers().length;
  $("rideGuide").disabled=Boolean(taxiTrip)||!freeCouriers;
  $("rideGuide").textContent=taxiTrip?'🛵 Đã đặt chuyến':'🛵 Gọi shipper · '+freeCouriers+' rảnh';
  $("money").textContent="💰 "+S.money+"đ";
  const hb=$("hot");hb.innerHTML="";
  KEYS.forEach((k,i)=>{const b=document.createElement("button");b.className="b"+(tool==="seed"&&sel===k?" on":"");b.textContent=((i+1)%10)+" "+CROPS[k].e+" ×"+(S.seeds[k]||0);b.onclick=()=>{sel=k;tool="seed";hud()};hb.appendChild(b)});
  for(const [item,{key,icon,name}] of Object.entries(CROP_TOOLS)){
    const button=document.createElement('button');
    button.className='b'+(tool===item?' on':'');
    button.textContent=key+' '+icon+' '+name+' ×'+cropSupplyCount(item);
    button.onclick=()=>selectCropTool(item);hb.appendChild(button);
  }
  if(scene==='mountain'&&S.items.energyDrink>0){
    const drink=document.createElement('button');
    drink.className='b';drink.type='button';drink.textContent='🥤 ×'+S.items.energyDrink;
    drink.title='Uống nước tăng lực, hồi '+MOUNTAIN_DRINK_ENERGY+' thể lực';
    drink.onclick=drinkMountainEnergy;hb.appendChild(drink);
  }
  const c=KEYS.filter(k=>S.crops[k]>0).map(k=>CROPS[k].e+S.crops[k]).join(" ");
  const frySummary=Object.keys(FISH_SPECIES).filter(id=>S.items[fishFryItemId(id)]>0)
    .map(id=>FISH_SPECIES[id].name+' ×'+S.items[fishFryItemId(id)]).join(', ')||'trống';
  const young=Object.values(ANIMALS).reduce((sum,type)=>sum+(S.items[type.item]||0),0);
  $("inv").textContent="Cá giống: "+frySummary+" · Con giống ×"+young+" · Thức ăn cá ×"+S.items.feed+" · Cám gia súc ×"+(S.items.cam||0)+" · Phân hữu cơ ×"+cropSupplyCount('fert')+" · Thuốc trừ sâu ×"+cropSupplyCount('spray')+" · Kho: "+(c||"trống")+(S.fish?" 🐠"+S.fish:"")+(S.egg?" 🥚"+S.egg:"")+(S.wild?" 🐡"+S.wild:"")+(S.duck?" 🦆"+S.duck:"")+(S.milk?" 🥛"+S.milk:"")+(S.goatMilk?" Sữa dê ×"+S.goatMilk:"");
  for(const [id,count] of Object.entries(S.farmedFish)){
    if(count)$("inv").textContent+=' · '+FISH_SPECIES[id].name+' nuôi ×'+count;
  }
  if(S.items.frog)$("inv").textContent+=' · 🐸 Ếch đồng ×'+S.items.frog;
  if(S.items.frogNet)$("inv").textContent+=' · 🥅 Vợt bắt ếch';
  if(S.guava)$("inv").textContent+=" · Ổi ×"+S.guava;
  if(S.caLinh)$("inv").textContent+=" · Cá linh ×"+S.caLinh;
  if(S.items.energyDrink)$("inv").textContent+=" · 🥤 Nước tăng lực ×"+S.items.energyDrink;
  for(const [id,count] of Object.entries(S.angling.catches)){
    if(count&&id!=='linh')$("inv").textContent+=' · '+FISH_SPECIES[id].name+' ×'+count;
  }
  const bait=activeBait();
  $("gearBtn").textContent='🎣 '+RODS[S.angling.rod].name+' · '+BAITS[bait].name+
    (bait==='none'?'':' ×'+S.angling.stock[bait]);
}
function row(par,title,sub,btn,dis,fn){
  const d=document.createElement("div");d.className="item";
  d.innerHTML="<span>"+title+"<br><small>"+sub+"</small></span>";
  const b=document.createElement("button");b.className="b";b.textContent=btn;b.disabled=dis;b.onclick=fn;d.appendChild(b);par.appendChild(d);
}
function dryPlots(bed){
  return S.plots.slice(bed.start,bed.end).filter(p=>p.s===3&&p.w<=0&&!cropReady(p));
}
function renderPump(){
  const beds=activeFarmBeds(),counts=beds.map(bed=>dryPlots(bed).length), canPump=(S.en??100)>=PUMP_ENERGY;
  const stamp=counts.join(',')+'|'+canPump;
  if(pumpStamp===stamp)return;
  pumpStamp=stamp;
  const list=$("pumpRows");
  list.replaceChildren();
  beds.forEach((bed,i)=>{
    const count=counts[i], status=count?count+' cây cần tưới':'Không có cây cần tưới';
    row(list,bed.name,status,canPump?'Tưới cụm':'Thiếu năng lượng',!count||!canPump,()=>{
      if(!S.pumpOwned||paused||$("pump").hidden)return;
      const plots=dryPlots(bed);
      if(!plots.length||!spend(PUMP_ENERGY))return;
      plots.forEach(plot=>plot.w=WATER);
      pumpPulseUntil=t+1.5;
      pop('💧 ×'+plots.length);
      say('Đã tưới '+plots.length+' cây ở '+bed.name.toLowerCase()+'.');
      renderPump();save();
    });
  });
}
function sells(kind=curShop.k,includeStored=false){
  const offers=[],categories=BUYS[kind]||[],multiplier=kind==='market'?1.65:kind==='rest'?1.3:1;
  const add=(key,id,name,price,carried,removeCarried,catchId=null)=>{
    if(!categories.includes(id))return;
    const stock=includeStored?(S.store[key]||0):0;
    const n=(carried||0)+stock;
    if(n<=0)return;
    const remove=count=>{
      const packed=Math.min(count,carried||0),stored=count-packed;
      if(packed)removeCarried(packed);
      if(!stored)return;
      S.store[key]-=stored;
      if(catchId){
        const weights=S.angling.storedWeights[catchId];
        weights.splice(0,Math.max(0,weights.length-S.store[key]));
      }
    };
    offers.push({key,name,t:name+' ×'+n,pr:Math.round(price*multiplier),n,remove,take:()=>remove(1),all:()=>remove(n)});
  };
  for(const [id,crop] of Object.entries(CROPS)){
    add('c'+id,'c',crop.e+' '+crop.n,crop.price,S.crops[id],count=>S.crops[id]-=count);
  }
  add('guava','c','Ổi',GUAVA_PRICE,S.guava,count=>S.guava-=count);
  add('fish','fish','🐠 Cá',FRY.price,S.fish,count=>S.fish-=count);
  add('wild','wild','🐡 Cá câu',22,S.wild,count=>S.wild-=count);
  for(const [id,species] of Object.entries(FISH_SPECIES)){
    add(fishItemId(id),'wild',species.icon+' '+species.name,species.price,fishCount(id),
      count=>setFishCount(id,fishCount(id)-count),id);
    add(farmFishItemId(id),'fish',species.icon+' '+species.name+' nuôi',species.price,S.farmedFish[id],
      count=>S.farmedFish[id]-=count);
  }
  add('egg','egg','🥚 Trứng gà',CH.egg,S.egg,count=>S.egg-=count);
  add('duck','duck','🦆 Trứng vịt',22,S.duck,count=>S.duck-=count);
  add('milk','milk','🥛 Sữa bò',55,S.milk,count=>S.milk-=count);
  add('goatMilk','milk','🥛 Sữa dê',62,S.goatMilk,count=>S.goatMilk-=count);
  return offers;
}
function renderShop(){
  const by=$("buy");by.replaceChildren();
  $('seedSaleMode').hidden=curShop.k!=='seed';
  for(const offer of shopOffers(curShop.k,$('seedPacks').checked))purchaseRow(by,'shop',offer);
  const sl=$("sell");sl.innerHTML="";const kd=curShop.k,can=kd!=='seed',nc=cartNear(curShop),L=can&&nc?sells():[];
  if(!L.length)sl.innerHTML="<small>"+(!can?"Tiệm này không thu mua hàng. Hãy sang tiệm tạp hóa hoặc nhà hàng.":nc?"Chưa có hàng để bán.":"Hãy kéo xe hàng tới trước tiệm để bán. Ra chỗ xe, bấm E để móc xe vào.")+"</small>";
  L.forEach(r=>row(sl,r.t,r.pr+"đ mỗi cái","Bán 1",false,()=>{
    if($("shop").hidden||!cartNear(curShop))return;
    r.take();S.money+=r.pr;sfx('coin');renderShop();hud();save();
  }));
  $("sellAll").disabled=!L.length;
  renderLivestockSales();
}
function closeShop(){
  if(!open)return;
  open=false;townPanel=null;shopQuote=null;homeUse=null;talkingNeighbor=null;livestockPen=null;rideQuote=null;boatCharterMode=false;
  resetArcadeView();
  renewalWorker=null;
  drivingExam=null;
  for(const id of ['shop','ck','wh','home','delivery','ride','neighbor','town','pump','mountainShop','dockFoodShop','seafoodShop','tackle','boatRental','realty','checkout','arcade','livestock','workerRenewal','plantingOrder','petPanel','parkChat','drivingExam'])$(id).hidden=true;
  renderLivestockSales();
  clearMovement();hud();save();
}
$('playWithDog').onclick=playWithDog;
$('takeDogWalk').onclick=toggleDogWalk;
$('closePetPanel').onclick=closeShop;
$('closeParkChat').onclick=closeShop;
$("closeShop").onclick=leaveShop;
$('seedPacks').onchange=()=>{if(open&&!paused&&!$('shop').hidden&&curShop.k==='seed')renderShop()};
$("closeTown").onclick=()=>scene==='merchant'?leaveShop():closeShop();
$('bankAmount').oninput=refreshBank;
$('bankDeposit').onclick=()=>transferBankMoney(true);
$('bankWithdraw').onclick=()=>transferBankMoney(false);
$("closePump").onclick=closeShop;
$("sellAll").onclick=()=>{if($("shop").hidden||!cartNear(curShop))return;let s=0;sells().forEach(r=>{s+=r.pr*r.n;r.all()});S.money+=s;sfx('coin');say("Bán tất cả được "+s+"đ.");renderShop();hud();save()};
function showRestartConfirm(){
  const dialog=$('restartConfirm');
  if(dialog.open)return;
  clearMovement();
  dialog.showModal();
  $('restartCancel').focus();
}
$('reset').onclick=showRestartConfirm;
$('restartCancel').onclick=()=>$('restartConfirm').close();
$('restartAccept').onclick=()=>{
  const dialog=$('restartConfirm');
  if(!dialog.open)return;
  dialog.close();
  startGame(true);
};

function pop(s,fishId){sfx(fishId||s.includes('🐡')?'fish':s.includes('💧')?'water':s.includes('🥚')?'egg':'harvest');fx.push({x:P.x,y:P.y-46,s,l:1.2,fishId})}
const ITEMS=[...KEYS.map(k=>({id:'c'+k,t:CROPS[k].e+' '+CROPS[k].n,g:()=>S.crops[k]||0,s:v=>S.crops[k]=v})),
  {id:'guava',t:'Ổi',g:()=>S.guava,s:v=>S.guava=v},
  {id:'frog',t:'🐸 Ếch đồng',g:()=>S.items.frog||0,s:v=>S.items.frog=v},
  ...Object.entries(FISH_SPECIES).map(([id,species])=>({
    id:fishItemId(id),fishId:id,t:species.icon+' '+species.name,g:()=>fishCount(id),s:value=>setFishCount(id,value),
  })),
  ...Object.entries(FISH_SPECIES).map(([id,species])=>({
    id:farmFishItemId(id),t:species.icon+' '+species.name+' nuôi',g:()=>S.farmedFish[id]||0,s:v=>S.farmedFish[id]=v,
  })),
  {id:'fish',t:'🐠 Cá nuôi',g:()=>S.fish,s:v=>S.fish=v},{id:'wild',t:'🐡 Cá câu',g:()=>S.wild,s:v=>S.wild=v},{id:'egg',t:'🥚 Trứng gà',g:()=>S.egg,s:v=>S.egg=v},
  ...KEYS.map(k=>({id:'s'+k,t:'🌱 Hạt '+CROPS[k].n.toLowerCase(),g:()=>S.seeds[k]||0,s:v=>S.seeds[k]=v})),
  ...Object.entries(FISH_SPECIES).map(([id,species])=>({
    id:fishFryItemId(id),t:species.icon+' '+species.name+' giống',g:()=>S.items[fishFryItemId(id)]||0,
    s:v=>S.items[fishFryItemId(id)]=v,
  })),
  {id:'feed',t:'🍚 Thức ăn cá',g:()=>S.items.feed,s:v=>S.items.feed=v},{id:'fert',t:'🌿 Phân hữu cơ',g:()=>cropSupplyCount('fert'),s:v=>S.items.fert=v},
  {id:'spray',t:'🧴 Thuốc trừ sâu',g:()=>cropSupplyCount('spray'),s:v=>S.items.spray=v},{id:'chick',t:'🐤 Gà con',g:()=>S.items.chick,s:v=>S.items.chick=v},
  ...Object.values(ANIMALS).filter(type=>type.item!=='chick').map(type=>({id:type.item,t:type.young,g:()=>S.items[type.item]||0,s:v=>S.items[type.item]=v})),
  {id:'cam',t:'🌾 Cám gia súc',g:()=>S.items.cam|0,s:v=>S.items.cam=v},
  {id:'duck',t:'🦆 Trứng vịt',g:()=>S.duck|0,s:v=>S.duck=v},{id:'milk',t:'🥛 Sữa bò',g:()=>S.milk|0,s:v=>S.milk=v},
  {id:'goatMilk',t:'🥛 Sữa dê',g:()=>S.goatMilk||0,s:v=>S.goatMilk=v}];
function mv(it,n){
  if(!open||paused||scene!=='wh'||$('wh').hidden)return;
  const stored=S.store[it.id]||0, carried=it.g();
  if(!Number.isSafeInteger(n)||n>carried||-n>stored)return;
  if(it.fishId)transferFishWeight(it.fishId,n,stored);
  S.store[it.id]=stored+n;it.s(carried-n);
  sfx('buy');renderWH();hud();save();
}
function renderWH(){
  const w=$('whList');w.replaceChildren();
  for(const button of $('warehouseTabs').querySelectorAll('button')){
    const active=button.dataset.warehouse===warehouseGroup;
    button.classList.toggle('on',active);button.setAttribute('aria-pressed',String(active));
  }
  ITEMS.forEach(it=>{
    if(warehouseGroup!=='all'&&warehouseItemGroup(it)!==warehouseGroup)return;
    const c=it.g(),s=S.store[it.id]||0;if(!c&&!s)return;
    let weight='';
    if(it.fishId){
      const kg=weights=>weights.reduce((sum,g)=>sum+g,0)/1000;
      const carried=kg(S.angling.weights[it.fishId]), stored=kg(S.angling.storedWeights[it.fishId]);
      if(carried||stored)weight='<br>Đã cân: '+fishingWeight(carried)+' mang theo · '+fishingWeight(stored)+' trong kho';
    }
    const d=document.createElement('div');d.className='item';d.innerHTML='<span>'+it.t+'<br><small>Mang theo: '+c+' · Trong kho: '+s+weight+'</small></span>';
    const b=document.createElement('span');b.className='warehouse-controls';
    [['Cất 1',c>0,()=>mv(it,1)],['Cất hết',c>0,()=>mv(it,c)],['Lấy 1',s>0,()=>mv(it,-1)],['Lấy hết',s>0,()=>mv(it,-s)]].forEach(([n,ok,f])=>{const x=document.createElement('button');x.className='b';x.textContent=n;x.disabled=!ok;x.onclick=f;b.appendChild(x)});
    d.appendChild(b);w.appendChild(d)});
  if(!w.children.length)w.innerHTML='<small>Khu này đang trống.</small>';
}
function consumeFarmSupply(bag,key,storeKey){
  if(bag[key]>0){bag[key]--;return true}
  if(storeKey&&S.store[storeKey]>0){S.store[storeKey]--;return true}
  return false;
}

function sowPlot(plot,id,includeStored=false){
  if(!consumeFarmSupply(S.seeds,id,includeStored?'s'+id:null))return false;
  Object.assign(plot,emptyPlot(),{s:3,c:id});gainFarmXp(1);
  return true;
}

function feedPond(includeStored=false){
  if(!S.pond.some(fish=>fish.p<FRY.time&&fish.f<=0))return false;
  if(!consumeFarmSupply(S.items,'feed',includeStored?'feed':null))return false;
  for(const fish of S.pond)fish.f=FED;
  return true;
}

function stockPond(id,includeStored=false){
  const item=fishFryItemId(id);
  if(S.pond.length>=pondCapacity()||!consumeFarmSupply(S.items,item,includeStored?item:null))return false;
  S.pond.push({id,p:0,f:0});gainFarmXp(1);
  return true;
}

function harvestPlot(plot,toWarehouse=false){
  const stock=toWarehouse?S.store:S.crops,key=toWarehouse?'c'+plot.c:plot.c;
  stock[key]=(stock[key]||0)+1;
  Object.assign(plot,emptyPlot());
  gainFarmXp(1);
}

function grow(dt){
  for(const plot of S.plots){
    if(plot.s!==3||plot.w<=0)continue;
    const watered=Math.min(dt,plot.w);
    plot.w-=watered;
    plot.p=Math.min(cropGrowthLimit(plot),plot.p+watered);
  }
  for(const fish of S.pond){
    if(fish.f<=0)continue;
    const fed=Math.min(dt,fish.f);
    fish.f-=fed;
    fish.p=Math.min(FRY.time,fish.p+fed);
  }
  growLivestock(dt);
}
function skipTime(s){const report=advanceFarmTime(s);advanceShipmentWhileResting(s);return report}
function spend(n){if(S.en==null)S.en=100;if(S.en<n){say('Bạn mệt quá rồi! Hãy vào nhà nghỉ ngơi.');return false}S.en-=n;return true}
const SHOP_COUNTER={x:ROOM.x+174,y:ROOM.y+130,w:228,h:46};
const SHOP_SHELVES=[{x:ROOM.x+26,y:ROOM.y+77,w:80,h:162},{x:ROOM.x+ROOM.w-106,y:ROOM.y+77,w:80,h:162}];
function blockedIn(x,y){
  if(scene==='mountain'){
    if(x-6<16||x+6>MOUNTAIN_WORLD.width-16||y-6<16||y>MOUNTAIN_WORLD.height-16)return true;
    return MOUNTAIN_TREE_SOLIDS.some(tree=>overlapsActor(x,y,tree))||
      MOUNTAIN_CLIFFS.some(cliff=>overlapsActor(x,y,cliff))||
      MOUNTAIN_PONDS.some(pond=>overlapsActor(x,y,pond))||mountainStreamBlocked(x,y);
  }
  const R=ROOM;if(x-6<R.x+14||x+6>R.x+R.w-14||y-6<R.y+62||y>R.y+R.h)return true;
  if(scene==='merchant'||scene==='arcade')return overlapsActor(x,y,SHOP_COUNTER)||SHOP_SHELVES.some(shelf=>overlapsActor(x,y,shelf));
  const fixtures=scene==='home'?HOME_SOLID:scene==='wh'?WAREHOUSE_FIXTURES:Object.values(NEIGHBOR_FURNITURE);
  if(scene==='wh'&&BARN_STALLS.some(stall=>overlapsActor(x,y,stall)))return true;
  if(fixtures.some(item=>overlapsActor(x,y,item)))return true;
  return scene==='neighbor'&&neighborRoster.some((_,i)=>{
    const seat=NEIGHBOR_SEATS[i];
    return overlapsActor(x,y,{x:seat.x-7,y:seat.y-11,w:14,h:13});
  });
}

function nearFixture(rect){
  const dx=Math.max(rect.x-P.x,0,P.x-rect.x-rect.w),dy=Math.max(rect.y-P.y,0,P.y-rect.y-rect.h);
  return Math.hypot(dx,dy);
}

function targetIn(){
  if(scene==='mountain'){
    let nearest=null,distance=44;
    for(const station of MOUNTAIN_STATIONS){
      const gap=Math.hypot(P.x-station.x,P.y-station.y);
      if(gap<distance){distance=gap;nearest=station}
    }
    if(nearest)return {k:'mountainStation',s:nearest};
    return P.y>=MOUNTAIN_WORLD.height-70&&Math.abs(P.x-MOUNTAIN_ENTRY.x)<80?{k:'exit'}:null;
  }
  const R=ROOM;
  if(P.y>R.y+R.h-40&&Math.abs(P.x-(R.x+R.w/2))<50)return{k:'exit'};
  if(scene==='merchant'||scene==='arcade'){
    const {x,y,w,h}=SHOP_COUNTER;
    return P.x>x-12&&P.x<x+w+12&&P.y>=y+h&&P.y<y+h+64?{k:scene==='arcade'?'arcadeDesk':'counter'}:null;
  }
  if(scene==='home'){
    if(nearFixture(HOME_FURNITURE.bed)<30)return {k:'bed',s:HOME_FURNITURE.bed};
    if(nearFixture(HOME_FURNITURE.table)<31)return {k:'meal',s:HOME_FURNITURE.table};
    if(nearFixture(HOME_FURNITURE.phone)<30)return {k:'deliveryDesk',s:HOME_FURNITURE.phone};
    return null;
  }
  if(scene==='wh'){
    let nearest=null,distance=30;
    for(const fixture of [...BARN_STALLS,...WAREHOUSE_FIXTURES]){
      const gap=nearFixture(fixture);
      if(gap>=distance)continue;
      distance=gap;nearest={k:fixture.id?'barnPen':'storage',s:fixture};
    }
    return nearest;
  }
  let near=null,distance=39;
  neighborRoster.forEach((neighbor,i)=>{
    const seat=NEIGHBOR_SEATS[i],d=Math.hypot(P.x-seat.x,P.y-seat.y);
    if(d<distance){distance=d;near={k:'neighborTalk',s:neighbor,seat}}
  });
  return near;
}
function sceneDoor(){return scene==='mountain'?MOUNTAIN_GATE:scene==='arcade'?ARCADE_HALL:scene==='merchant'?curShop:scene==='neighbor'?currentNeighborHome:scene==='home'?HOUSEP:WHP}
function enter(k){
  scene=k;pull=false;fish=null;
  if(k==='mountain'){
    P.x=MOUNTAIN_ENTRY.x;P.y=MOUNTAIN_ENTRY.y;P.d='u';P.m=0;mountainStaminaTimer=0;tg=target();fade=.35;sfx('clack');hud();
    say('Bạn bắt đầu leo Núi Mây. Leo núi tiêu hao thể lực; dùng nước tăng lực hoặc đi cáp treo ở các trạm để xuống.');
    return;
  }
  const publicRoom=k==='merchant'||k==='arcade';
  P.x=ROOM.x+ROOM.w/2;P.y=publicRoom?SHOP_COUNTER.y+SHOP_COUNTER.h+29:ROOM.y+ROOM.h-22;
  P.d='u';P.m=0;tg=target();fade=publicRoom?.25:.8;sfx('clack');
  say(publicRoom?sceneDoor().n:k==='home'?'Đến bàn để ăn cơm, tới giường để nghỉ hoặc dùng điện thoại để mua bán.':
    k==='neighbor'?'Đến gần '+currentNeighborHome.name+' để trò chuyện.':'Đến từng chuồng bên trái để chăm vật nuôi. Các kệ và bàn kiểm kho ở bên phải.');
}
function leave(){const p=sceneDoor();scene=null;mountainStaminaTimer=0;P.x=p.x;P.y=p.y;P.d='d';tg=target();fade=.6;sfx('clack');say('Bạn bước ra ngoài.');hud()}
function unstick(actor=P){
  if(scene&&actor===P){P.x=ROOM.x+ROOM.w/2;P.y=ROOM.y+ROOM.h-22;return}
  if(boating&&actor===P){P.x=BOAT_MOOR.x;P.y=BOAT_MOOR.y;return}
  const traffic=actor===P?roadVehicles():[];
  for(let r=8;r<=240;r+=8)for(let a=0;a<16;a++){
    const x=actor.x+Math.cos(a/16*6.283)*r,y=actor.y+Math.sin(a/16*6.283)*r;
    if(!blockedOutside(x,y)&&!playerBlockedByVehicle(x,y,traffic)){actor.x=x;actor.y=y;return}
  }
  actor.x=(actor===P?8:16.5)*T;actor.y=7.6*T;
}
/* ---- loop ---- */
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const confirmingRestart=$('restartConfirm').open;
  if(started&&!paused&&!confirmingRestart){
    const order=activeShipment(),wasDelivering=order&&deliveryRemaining(order)>0;
    const report=advanceFarmTime(dt,true);
    update(dt);
    updateDrivingPractice(dt);
    if(report){
      say(report);
      if(atService('police'))renderTown();
      save();
    }
    if(wasDelivering&&deliveryRemaining(order)<=0){
      sfx('bell');if(!report)say('Shipper gọi bạn ra trước cổng '+(S.homeSale?'giao':'nhận')+' hàng.');
    }
    refreshDeliveryStatus();
    refreshFarmStatus();
    if(!$('livestockSales').hidden)renderLivestockSales();
  }
  if(!$("pump").hidden)renderPump();
  if(!$("dockFoodShop").hidden&&Math.round(S.en??100)!==dockFoodEnergyStamp)renderDockFoodShop();
  if(!$("tackle").hidden)refreshFishConditions();
  if(!$("home").hidden)refreshHomeInfo();
  if(!$('petPanel').hidden&&$('playWithDog').disabled&&t-S.pets.lastPlayAt>=12)renderPetPanel();
  if(!$('livestock').hidden)renderLivestockPen();
  refreshFarmhandOffer();
  if(!confirmingRestart&&!personalRide){openWorkerRenewal();openPlantingOrder();}
  if(neighborIsOpen())refreshNeighborTrade();
  renderFishingHud();
  refreshTownTime();
  draw();
  const h=hintTxt(tg);if(h!==lastHint){lastHint=h;$("hint").textContent=h}
  if(now-lastSave>5000){lastSave=now;save()}
  requestAnimationFrame(frame);
}
function hasSave(){return saveAvailable}
function sndUi(){$('snd').textContent=muted?'🔇':'🔊';$('mSnd').textContent=muted?'🔇 Bật âm thanh':'🔊 Tắt âm thanh'}
function setMute(m){muted=m;if(G)G.gain.value=m?0:1;try{localStorage.setItem('nongtrai_mute',m?'1':'0')}catch(e){}sndUi()}
function showMenu(mode){
  closeShop();clearMovement();
  paused=true;$('menu').hidden=false;
  const tt=mode==='title',hs=hasSave();
  $('mCont').textContent=tt?'Chơi tiếp':'Tiếp tục chơi';$('mCont').hidden=tt&&!hs;
  $('mNew').hidden=!tt;
  $('mSave').hidden=tt;$('mHome').hidden=tt;
  $('msub').textContent=tt?(hs?'Đã có bản lưu. Bạn muốn chơi tiếp hay bắt đầu lại?':'Trồng trọt, nuôi gà, nuôi cá và chở hàng ra thị trấn bán.'):'Trò chơi đang tạm dừng.';
  sndUi();
}
function startGame(nw){
  initAudio();
  closeShop();clearMovement();
  scene=null;
  dogWalk=null;dogAtPlay=null;parkConversation=null;personalRide=null;drivingExam=null;
  if(nw)S=fresh();
  t=S.clock;
  rain=S.weather.rain;rainCd=S.weather.cooldown;
  pumpPulseUntil=0;farmhandTask=null;planterTask=null;renewalSeen.clear();plantingPromptDay=0;watchEvent=null;deliveryDeparture=null;deliveryRoadActor=null;
  restingBench=null;lastBenchRest=-Infinity;
  deliveryDraft.length=0;homeSaleDraft.clear();rideFleetReset();clearTrafficControl();pull=false;
  [P.x,P.y,C.x,C.y]=S.pp||[8*T,7.6*T,CART_HOME.x,CART_HOME.y];
  boating=S.boating&&Boolean(S.pp)&&!boatBlocked(P.x,P.y);
  if(!boating)S.boatRented=false;
  boatTrip=boating&&isRentedBoat()?S.boatTrip||null:null;
  lastBoatSteerHint=-Infinity;
  initBoatTraffic();
  gateSwing=gateWantsOpen()?1:0;
  if(blocked(P.x,P.y))unstick();
  if(blockedOutside(C.x,C.y))unstick(C);
  restoreRide(S.rideBooking);
  if(Array.isArray(S.rideReturns))for(const returning of S.rideReturns.slice(0,5))restoreRide(returning);
  if(!taxiTrip&&!boating&&playerBlockedByVehicle(P.x,P.y))unstick();
  pull=false;cartHeading=0;fish=null;dest=-1;fx=[];fade=0;P.d='d';P.m=0;resetLotusFrogs();tg=target();
  if(boating&&isRentedBoat()&&!boatTrip&&!tg){
    startBoatTrip(BOAT_MOOR,{label:'Phao về bến'});
  }
  started=true;paused=false;$('menu').hidden=true;hud();
  say(nw?'Chào mừng đến nông trại miền Tây!':'Chào mừng bạn quay lại!');if(nw)save();
  const session=S;setTimeout(()=>{if(S===session&&started&&!paused&&ckCan())openCk()},500);
}
$('mCont').onclick=()=>{if(started){initAudio();paused=false;$('menu').hidden=true}else startGame(false)};
$('mNew').onclick=()=>{if(hasSave())showRestartConfirm();else startGame(true)};
$('mSave').onclick=()=>{const b=$('mSave');b.textContent=save()?'✔ Đã lưu game':'Không thể lưu trong trình duyệt này';setTimeout(()=>b.textContent='Lưu game',1500)};
$('mHome').onclick=()=>{save();started=false;showMenu('title')};
$('mSnd').onclick=()=>{initAudio();setMute(!muted)};
$('snd').onclick=()=>{initAudio();setMute(!muted)};
$('pauseBtn').onclick=()=>{if(started&&!paused)showMenu('pause')};
$('closeWh').onclick=closeShop;$('closeHome').onclick=closeShop;
$('restShort').onclick=restAtHome;$('restNight').onclick=sleepAtHome;$('eatHome').onclick=eatAtHome;
$('closeNeighbor').onclick=closeShop;$('neighborChat').onclick=chatWithNeighbor;$('neighborTrade').onclick=exchangeWithNeighbor;
$('warehouseTabs').onclick=e=>{
  const group=e.target.dataset.warehouse;
  if(open&&!paused&&scene==='wh'&&Object.hasOwn(WAREHOUSE_GROUPS,group)){warehouseGroup=group;renderWH()}
};
const BUYS={tap:['c'],rest:['c','egg','duck'],pet:['milk','fish','wild'],market:['c','egg','duck','milk','fish','wild']};
const RW=[{m:50},{s:'lua',n:6},{m:80},{s:'carot',n:5},{m:150},{s:'dua',n:3},{m:300,s:'bap',n:4}];
const todayS=()=>new Date().toDateString(),ydayS=()=>new Date(Date.now()-864e5).toDateString();
function ckCan(){S.ck=S.ck||{day:'',streak:0};return S.ck.day!==todayS()}
function ckNext(){return S.ck.day===ydayS()?S.ck.streak+1:1}
function rwTxt(r){return(r.m?'💰 '+r.m+'đ':'')+(r.m&&r.s?' + ':'')+(r.s?CROPS[r.s].e+' ×'+r.n:'')}
function renderCk(){
  const can=ckCan(),idx=((can?ckNext():S.ck.streak)-1)%7,g=$('ckGrid');g.innerHTML='';
  RW.forEach((r,i)=>{const d=document.createElement('div');d.className='ck1'+(can&&i===idx?' on':'')+((can?i<idx:i<=idx)?' done':'');d.innerHTML='<b>Ngày '+(i+1)+'</b><br>'+rwTxt(r);g.appendChild(d)});
  $('ckInfo').textContent=can?'Hôm nay bạn chưa điểm danh. Chuỗi hiện tại: '+(ckNext()-1)+' ngày.':'Bạn đã điểm danh hôm nay. Chuỗi: '+S.ck.streak+' ngày. Hẹn gặp lại ngày mai!';
  $('ckGo').disabled=!can;
}
function openCk(){if(open||taxiTrip||$('restartConfirm').open)return;open=true;renderCk();$('ck').hidden=false}
$('ckGo').onclick=()=>{if(!ckCan())return;const s=ckNext(),r=RW[(s-1)%7];S.ck={day:todayS(),streak:s};if(r.m)S.money+=r.m;if(r.s)S.seeds[r.s]=(S.seeds[r.s]||0)+r.n;sfx('coin');say('Điểm danh ngày '+s+': nhận '+rwTxt(r)+'!');renderCk();hud();save()};
$('ckClose').onclick=closeShop;$('ckBtn').onclick=()=>{if(started&&!paused)openCk()};
addEventListener('beforeunload',()=>save());
initTraffic();initBoatTraffic();hud();sndUi();showMenu('title');requestAnimationFrame(frame);
