const FARM_SERVICES = [
  {id:'field', level:2,title:'Mua đất phía nam', detail:'Thêm 15 ô trồng và dời hàng rào ra ranh đất mới', price:160},
  {id:'coop', level:2,title:'Nới chuồng trại', detail:'Tăng sức chứa kho chuồng và nhà vịt lên 10 con mỗi nơi', price:150},
  {id:'pond', level:2,title:'Mở rộng ao nuôi', detail:'Nới bờ ao và nâng sức chứa từ 4 lên 8 con cá', price:120},
  {id:'field2',level:3,title:'Mở rộng thêm đất', detail:'Thêm 15 ô trồng ở khu đất phía nam', price:300, requires:'field'},
  {id:'coop2',level:3,title:'Xây chuồng trại cấp 2', detail:'Nâng sức chứa kho chuồng và nhà vịt lên 14 con mỗi nơi, mở khóa nuôi trâu', price:320, requires:'coop'},
  {id:'pond2',level:3,title:'Mở rộng ao nuôi cấp 2', detail:'Nới ao lần nữa, nâng sức chứa từ 8 lên 12 con cá', price:240, requires:'pond'},
  {id:'field3',level:4,title:'Mua ruộng ven kênh', detail:'Thêm 20 ô trồng ngay trong nông trại, có lối vào từ đường cạnh ao', price:450, requires:'field2'},
  {id:'coop3',level:4,title:'Nâng kho chuồng cấp 3', detail:'Tăng sức chứa của dãy chuồng trong kho từ 14 lên 20 con', price:480, requires:'coop2'},
  {id:'duck3',level:4,title:'Mở rộng nhà vịt cạnh ao', detail:'Tăng sức chứa của nhà vịt từ 14 lên 20 con', price:360, requires:'coop2'},
  {id:'field4',level:5,title:'Nới ruộng ven kênh', detail:'Thêm 15 ô trồng phía nam ao với lối đi từ kho chuồng', price:590, requires:'field3'},
  {id:'coop4',level:5,title:'Nâng kho chuồng cấp 4', detail:'Tăng sức chứa của dãy chuồng trong kho lên 26 con', price:640, requires:'coop3'},
  {id:'duck4',level:5,title:'Nới sân nhà vịt', detail:'Tăng sức chứa của nhà vịt lên 26 con', price:490, requires:'duck3'},
];
const FARM_LEVEL_XP=[0,12,32,65,110];
const farmLevel=()=>FARM_LEVEL_XP.findLastIndex(xp=>S.farmXp>=xp)+1;
function gainFarmXp(amount){S.farmXp=Math.min(FARM_LEVEL_XP.at(-1),S.farmXp+amount)}
function loadFarmXp(saved,upgrades){
  const earned=Number.isSafeInteger(saved)?Math.max(0,Math.min(saved,FARM_LEVEL_XP.at(-1))):0;
  return FARM_SERVICES.reduce((xp,service)=>upgrades[service.id]?Math.max(xp,FARM_LEVEL_XP[service.level-1]):xp,earned);
}
const ANIMALS = {
  ga:{name:'Gà', icon:'🐔', young:'🐤 Gà con', item:'chick', cost:30, lay:25, product:'eggs', yield:5, price:72},
  vit:{name:'Vịt', icon:'🦆', young:'🦆 Vịt con', item:'duckling', cost:40, lay:30, product:'duck', yield:5, price:95},
  bo:{name:'Bò', icon:'🐄', young:'🐄 Bò con', item:'calf', cost:150, lay:45, product:'milk', yield:4, price:320},
  trau:{name:'Trâu', icon:'🐃', young:'🐃 Nghé', item:'buffaloCalf', cost:180, lay:50, product:'buffaloMilk', yield:3, price:380},
  heo:{name:'Heo',icon:'🐖',young:'🐖 Heo con',item:'piglet',cost:52,lay:65,yield:1,price:150,load:17},
  de:{name:'Dê',icon:'🐐',young:'🐐 Dê con',item:'kid',cost:90,lay:38,product:'goatMilk',yield:4,price:205,load:18},
  tho:{name:'Thỏ',icon:'🐇',young:'🐇 Thỏ con',item:'rabbit',cost:26,lay:40,yield:1,price:80,load:4},
};
const DOG_PRICE=70, RAID_TIME=DAY_SECONDS*.75, RAID_LIMIT=2;
const LIVESTOCK_WATER_DAYS=3,LIVESTOCK_WATER=LIVESTOCK_WATER_DAYS*DAY_SECONDS;
let watchEvent=null;

const activeFarmBeds=(state=S)=>FARM_BEDS.filter(bed=>!bed.upgrade||state.upgrades[bed.upgrade]);
const farmFence=()=>FARM_FENCES[S.upgrades.field4?4:S.upgrades.field3?3:S.upgrades.field2?2:S.upgrades.field?1:0];
const farmPond=()=>S.upgrades.pond2?POND_EXPANDED_2:S.upgrades.pond?POND_EXPANDED:POND;
const pondCapacity=()=>S.upgrades.pond2?12:S.upgrades.pond?8:FRY.max;
const coopCapacity=id=>S.upgrades[id==='vit'?'duck4':'coop4']?26:
  S.upgrades[id==='vit'?'duck3':'coop3']?20:S.upgrades.coop2?14:S.upgrades.coop?10:CH.max;
const retired=animal=>animal.produced>=ANIMALS[animal.t].yield;
const penAnimals=id=>S.coop.ch.filter(animal=>animal.t===id&&!animal.onCart);
const barnAnimals=()=>S.coop.ch.filter(animal=>animal.t!=='vit'&&!animal.onCart);
const cartAnimals=()=>S.coop.ch.filter(animal=>animal.onCart);
const occupiedPenSpace=id=>S.coop.ch.filter(animal=>(animal.t==='vit')===(id==='vit')).length;
const livestockTag=animal=>ANIMALS[animal.t].name+' #'+animal.tag;
const ducksSwimming=()=>S.duckReleaseDay===gameDay()&&!isFarmNight();
const animalThirsty=animal=>animal.t!=='vit'&&animal.w<=0;
const mealEnds=id=>id%2?(id-1)/2*DAY_SECONDS+MORNING_END*DAY_SECONDS:id/2*DAY_SECONDS;
const animalHungry=(animal,time=t)=>!isFarmNight(time)&&(animal.meal?time>=mealEnds(animal.meal):animal.f<=0);

function livestockMeal(time=t){
  if(isFarmNight(time))return null;
  const day=gameDay(time),morning=time%DAY_SECONDS<DAY_SECONDS*MORNING_END;
  const id=(day-1)*2+(morning?1:2);
  return {id,name:morning?'sáng':'chiều',end:mealEnds(id)};
}

function livestockNeeds(animals){
  let hungry=0,thirsty=0,ready=0;
  for(const animal of animals){
    if(retired(animal)){ready++;continue}
    if(animalHungry(animal))hungry++;
    if(animalThirsty(animal))thirsty++;
  }
  return {hungry,thirsty,ready};
}

function loadAnimal(animal){
  const t=Object.hasOwn(ANIMALS,animal.t)?animal.t:'ga', type=ANIMALS[t];
  const produced=Number.isSafeInteger(animal.produced)?Math.max(0,Math.min(animal.produced,type.yield)):0;
  const f=Number.isFinite(animal.f)&&produced<type.yield?Math.max(0,animal.f):0;
  return {t,produced,f,meal:Number.isSafeInteger(animal.meal)&&animal.meal>0?animal.meal:0,
    tag:Number.isSafeInteger(animal.tag)&&animal.tag>0?animal.tag:0,
    onCart:animal.onCart===true&&produced>=type.yield,
    w:t==='vit'||produced>=type.yield?0:Number.isFinite(animal.w)?Math.max(0,Math.min(animal.w,LIVESTOCK_WATER)):Math.min(f,LIVESTOCK_WATER),
    e:Number.isFinite(animal.e)?Math.max(0,Math.min(animal.e,type.lay)):0};
}

function loadHerd(coop,clock=0){
  const meal=livestockMeal(clock),lastMeal=meal?.id??(gameDay(clock)-1)*2+2;
  const animals=Array.isArray(coop.ch)?coop.ch.filter(Boolean).map(raw=>{
    const animal=loadAnimal(raw);
    if(animal.meal>lastMeal)animal.meal=0;
    if(!Object.hasOwn(raw,'meal')&&meal&&animal.f>0){
      animal.meal=meal.id;
    }
    if(!retired(animal)&&animal.meal)animal.f=Math.max(0,mealEnds(animal.meal)-clock);
    return animal;
  }):[];
  const savedNext=Number.isSafeInteger(coop.nextTag)?coop.nextTag:1;
  let nextTag=Math.max(1,savedNext,...animals.map(animal=>animal.tag+1));
  const tags=new Set();
  for(const animal of animals){
    if(!animal.tag||tags.has(animal.tag))animal.tag=nextTag++;
    tags.add(animal.tag);
  }
  coop.ch=animals;coop.nextTag=nextTag;
}

function growLivestock(dt){
  for(const animal of S.coop.ch){
    if(retired(animal))continue;
    const type=ANIMALS[animal.t],drinksFromPond=animal.t==='vit';
    animal.e+=Math.min(dt,animal.f,drinksFromPond?dt:animal.w);
    animal.f=Math.max(0,animal.f-dt);
    if(!drinksFromPond)animal.w=Math.max(0,animal.w-dt);
    if(animal.e<type.lay)continue;
    if(type.product){
      const stock=S.coop[type.product]||0;
      const amount=Math.min(Math.floor(animal.e/type.lay),Math.max(0,6-stock),type.yield-animal.produced);
      S.coop[type.product]=stock+amount;
      animal.produced+=amount;
      animal.e=Math.min(animal.e-amount*type.lay,type.lay);
    }else animal.produced=type.yield;
    if(retired(animal)){animal.f=0;animal.w=0;animal.e=0}
  }
}

function openRealty(){
  open=true;clearMovement();sfx('bell');
  merchantLine('realty',MERCHANTS.realty.greeting);
  $('realty').hidden=false;
  renderRealty();
}

function renderRealty(){
  $('realty').dataset.level=farmLevel();
  refreshFarmhandOffer(true);
  renderPlanterPlan();
  const list=$('realtyRows');
  list.replaceChildren();
  for(const {id,level,title,detail,price,requires} of FARM_SERVICES){
    purchaseRow(list,'realty',{name:title,detail:'Cấp '+level+' · '+detail,price,ownedLabel:'Đã mua',
      unavailableLabel:farmLevel()<level?'Cần cấp '+level:'Cần mua gói trước',
      owned:()=>S.upgrades[id],available:()=>!S.upgrades[id]&&farmLevel()>=level&&(!requires||S.upgrades[requires]),
      give:()=>{
        S.upgrades[id]=true;
        const end=activeFarmBeds().at(-1).end;
        while(S.plots.length<end)S.plots.push(emptyPlot());
        if(blockedOutside(C.x,C.y)){unstick(C);pull=false}
      },
      thanks:'Khu mới đã sẵn sàng. Cảm ơn bạn, hẹn gặp lại!'});
  }
}

function nextRaidTime(time){
  const raid=(gameDay(time)-1)*DAY_SECONDS+RAID_TIME;
  return time<raid?raid:raid+DAY_SECONDS;
}

function raidFarm(animate){
  const ripe=S.plots.slice(0,FARM_BEDS.find(bed=>bed.upgrade==='field2').end)
    .map((plot,i)=>({plot,i})).filter(({plot})=>cropReady(plot));
  if(!ripe.length)return '';
  const guarded=gardenGuardActive(),protectedFarm=S.guardDog||guarded;
  const nearGate=({i})=>{
    const [x,y]=pc(i);
    return Math.hypot(x-FARM_GATE.x,y-FARM_GATE.y);
  };
  ripe.sort((a,b)=>nearGate(a)-nearGate(b));
  if(animate){
    const [x,y]=pc(ripe[0].i);
    watchEvent={start:t,x,y,protectedFarm};
    if(S.guardDog)sfx('bark');
  }
  if(guarded)return 'Bảo vệ phát hiện người lạ ở cổng và đã giữ vườn an toàn.';
  if(S.guardDog)return 'Chó giữ nhà đã sủa đuổi trộm. Rau củ trên luống vẫn an toàn.';
  const stolen=ripe.slice(0,RAID_LIMIT);
  for(const {plot} of stolen){
    const missing=S.services.missing;
    missing[plot.c]=(missing[plot.c]||0)+1;
    Object.assign(plot,emptyPlot());
  }
  return 'Trộm đã lấy nông sản ở '+stolen.length+' ô chín. Bạn có thể đến đồn công an báo án.';
}

function advanceFarmTime(seconds,animate=false){
  const end=t+seconds;
  let report='',raid=nextRaidTime(t),inventoryChanged=false;
  while(true){
    const visit=farmhandNextVisit(),plant=farmhandNextVisit('planter'),next=Math.min(raid,visit,plant);
    if(next>end)break;
    grow(next-t);
    t=next;
    if(next===raid){
      report=raidFarm(animate)||report;
      raid+=DAY_SECONDS;
    }
    if(next===plant&&visitPlanter())inventoryChanged=true;
    if(next===visit&&visitFarmhand())inventoryChanged=true;
  }
  grow(end-t);
  t=end;
  const expired=expireWorkerContracts();
  if(inventoryChanged||expired){hud();save()}
  return report;
}

function refreshFarmStatus(){
  const level=farmLevel(),levelInfo=$('farmLevel');
  const xp=FARM_LEVEL_XP[level];
  const progress='Cấp '+level+(xp?' · '+S.farmXp+'/'+xp+' XP':' · Cấp tối đa');
  if(levelInfo.textContent!==progress)levelInfo.textContent=progress;
  if(!$('realty').hidden&&Number($('realty').dataset.level)!==level)renderRealty();
  const herd=S.coop.ch.filter(animal=>!animal.onCart);
  const {hungry,thirsty,ready}=livestockNeeds(herd);
  const ducks=penAnimals('vit').length,cargo=S.coop.ch.length-herd.length;
  const needs=$('livestockHud'),warnings=[];
  if(hungry)warnings.push('🌾 '+hungry+' con đói');
  if(thirsty)warnings.push('💧 '+thirsty+' con khát');
  const alert=warnings.join(' · ');
  needs.hidden=!alert;
  if(needs.textContent!==alert)needs.textContent=alert;
  const dog=S.guardDog?
    (dogWalk?'Đang dắt chó đi dạo':isFarmNight()?'Chó đang đi tuần':S.pets.female?'Mực và Mít ở nhà':'Mực ở nhà')+
      ' · Niềm vui '+Math.floor(S.pets.joy)+'/100':'Chưa có chó giữ nhà';
  const sections=[S.plots.length+' ô trồng',S.pond.length+'/'+pondCapacity()+' cá trong ao',
    (herd.length-ducks)+' con trong kho chuồng',ducks?ducks+' vịt':'',
    ready?ready+' con có thể đưa đi bán':'',cargo?'Xe hàng chở '+cargo+' con':'',dog,
    gardenGuardActive()?'Có bảo vệ đến hết đêm '+S.services.guardUntil:''];
  const status=sections.filter(Boolean).join(' · ');
  if($('farmStatus').textContent!==status)$('farmStatus').textContent=status;
  refreshQuickFeed();
  refreshFarmhandStatus();
}
