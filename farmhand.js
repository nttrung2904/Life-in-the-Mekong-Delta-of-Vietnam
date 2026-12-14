const FARMHAND_FEE=450,FARMHAND_MONTH=MONTH_DAYS,FARMHAND_VISIT=2.5;
const FARMHAND_WORK_TIME=1,FARMHAND_LEAVE_TIME=2.3;
const WORKER_ROLES={
  farmhand:{name:'Người chăm nông trại',fee:FARMHAND_FEE,activity:'Tưới, bón phân, xịt thuốc, thu hoạch, chăm vật nuôi và thu sản phẩm',rows:'farmhandRows'},
  planter:{name:'Người gieo và thả giống',fee:360,activity:'Gieo hạt, đưa con giống vào chuồng và thả cá giống',rows:'planterRows'},
};
let farmhandOfferStamp='',farmhandTask=null,planterTask=null,renewalWorker=null;
const renewalSeen=new Set();

const farmhandHasContract=(time=t,key='farmhand')=>Boolean(S[key]&&gameDay(time)<S[key].untilDay);
const farmhandOnDuty=(time=t,key='farmhand')=>farmhandHasContract(time,key)&&!isFarmNight(time);

function loadFarmhand(saved,clock){
  const day=gameDay(clock);
  if(!saved)return null;
  // The old daily contract still covers its original day.
  const untilDay=saved.untilDay??(Number.isSafeInteger(saved.day)&&saved.day>0?saved.day+1:0);
  if(!Number.isSafeInteger(untilDay)||untilDay<2||untilDay>day+FARMHAND_MONTH+Number(isFarmNight(clock)))return null;
  const nextAt=Number.isFinite(saved.nextAt)?Math.min(saved.nextAt,clock+FARMHAND_VISIT):clock;
  return {untilDay,nextAt:Math.max(clock,nextAt)};
}

function farmhandNextVisit(key='farmhand'){
  if(!farmhandHasContract(t,key))return Infinity;
  const next=Math.max(t,S[key].nextAt);
  const afternoon=(gameDay(t)-1)*DAY_SECONDS+MORNING_END*DAY_SECONDS;
  const nextMeal=t<afternoon?afternoon:gameDay(t)*DAY_SECONDS;
  const visit=Math.min(nextMeal,isFarmNight(next)?gameDay(next)*DAY_SECONDS:next);
  return farmhandHasContract(visit,key)?visit:Infinity;
}

function plantingBeds(){
  const beds=activeFarmBeds();
  return [...beds.filter(bed=>bed.upgrade).reverse(),...beds.filter(bed=>!bed.upgrade)];
}

function preparePlantingBeds(beds){
  if(!farmhandOnDuty()||!farmhandOnDuty(t,'planter')||S.planterPlan.seed==='none')return false;
  let tilled=0,firstPlot=-1;
  for(const {start,end} of beds){
    for(let index=start;index<end;index++){
      if(S.plots[index].s!==1)continue;
      S.plots[index].s=2;
      if(firstPlot<0)firstPlot=index;
      tilled++;
    }
  }
  if(!tilled)return false;
  const [x,y]=pc(firstPlot);
  farmhandTask={x,y:y+12,at:t,activity:'Cuốc '+tilled+' ô đất'};
  return true;
}

function visitFarmhand(){
  let harvested=0,harvestIndex=-1,waterIndex=-1,treatmentIndex=-1;
  let fertilized=0,sprayed=0;
  S.plots.forEach((plot,index)=>{
    if(plot.s!==3)return;
    if(cropReady(plot)){
      harvestPlot(plot,true);harvested++;
      if(harvestIndex<0)harvestIndex=index;
      return;
    }
    if(plot.w<=0){
      plot.w=WATER;
      if(waterIndex<0)waterIndex=index;
    }
    const needed=cropCareNeeded(plot);
    if(needed&&treatCrop(plot,needed,true)){
      if(needed==='fert')fertilized++;
      else sprayed++;
      if(treatmentIndex<0)treatmentIndex=index;
    }
  });
  const soilPrepared=preparePlantingBeds(plantingBeds());
  const fed=feedLivestockPens(pensDueForMeal(),true),wateredAnimals=waterLivestock(barnAnimals());
  const collected=collectLivestockProducts();
  S.farmhand.nextAt=t+FARMHAND_VISIT;
  const tended=fertilized+sprayed,plotIndex=[harvestIndex,treatmentIndex,waterIndex].find(index=>index>=0)??-1;
  if(harvested||collected||tended||!soilPrepared&&(plotIndex>=0||fed||wateredAnimals)){
    const [x,y]=plotIndex>=0?pc(plotIndex):[WHP.x+30,WHP.y-2];
    const activity=harvested?'Thu hoạch':collected?'Thu sản phẩm vật nuôi':fertilized?'Bón phân':sprayed?'Xịt thuốc':waterIndex>=0?'Tưới rau':
      fed?'Cho ăn '+fed+' chuồng':'Châm nước cho vật nuôi';
    farmhandTask={x,y:y+12,at:t,activity};
  }
  return Boolean(fed||harvested||collected||tended||soilPrepared);
}

function loadPlanterPlan(saved){
  const choice=saved?.seed;
  return {seed:choice==='none'||Object.hasOwn(CROPS,choice)?choice:'auto',
    empty:saved?.empty===true,animals:saved?.animals!==false,fish:saved?.fish!==false};
}

function renderPlanterPlan(){
  const select=$('planterSeed');
  select.replaceChildren(new Option('Dùng hạt sẵn có','auto'),new Option('Không gieo','none'),
    ...KEYS.map(id=>new Option(CROPS[id].n,id)));
  select.value=S.planterPlan.seed;
  for(const key of ['empty','animals','fish'])$('planter_'+key).checked=S.planterPlan[key];
}

function updatePlanterPlan(){
  if(!started||paused||$('realty').hidden)return;
  S.planterPlan=loadPlanterPlan({seed:$('planterSeed').value,empty:$('planter_empty').checked,
    animals:$('planter_animals').checked,fish:$('planter_fish').checked});
  save();
}

function planterSeed(){
  const choice=S.planterPlan.seed;
  const choices=choice==='auto'?KEYS:choice==='none'?[]:[choice];
  return choices.find(id=>S.seeds[id]>0||S.store['s'+id]>0);
}

function visitPlanter(){
  const plan=S.planterPlan,beds=plantingBeds();
  const soilPrepared=preparePlantingBeds(beds),tillAlone=plan.empty&&!farmhandOnDuty();
  let firstPlot=-1,sown=0,animals=0,firstAnimal=null,fish=0;
  let seed=planterSeed();
  for(const {start,end} of beds){
    if(!seed)break;
    for(let index=start;seed&&index<end;index++){
      const plot=S.plots[index];
      if(plot.s!==2&&!(tillAlone&&plot.s===1))continue;
      if(sowPlot(plot,seed,true)){if(firstPlot<0)firstPlot=index;sown++}
      seed=planterSeed();
    }
  }
  if(plan.animals)for(const id of Object.keys(ANIMALS)){
    if((id==='bo'&&!S.upgrades.coop)||(id==='trau'&&!S.upgrades.coop2))continue;
    if(stockLivestock(id,true)){animals++;firstAnimal??=id}
  }
  if(plan.fish&&S.pond.length<pondCapacity()){
    for(const id of Object.keys(FISH_SPECIES)){
      if(stockPond(id,true)){fish++;break}
    }
  }
  S.planter.nextAt=t+FARMHAND_VISIT;
  if(!sown&&!animals&&!fish)return soilPrepared;
  const spot=animals?(firstAnimal==='vit'?DUCK_DOOR:WHP):PUMP;
  const [x,y]=sown?pc(firstPlot):[spot.x,spot.y];
  const activity=sown?'Gieo '+sown+' luống':animals?'Thả '+animals+' con giống':'Thả cá giống';
  planterTask={x,y:y+12,at:t,activity};
  return true;
}

function signWorkerContract(key){
  const firstDay=gameDay()+Number(isFarmNight());
  S[key]={untilDay:firstDay+FARMHAND_MONTH,nextAt:t};
  S.renewals=S.renewals.filter(role=>role!==key);
  renewalSeen.delete(key);
  if(!isFarmNight()){
    if(key==='farmhand'||farmhandOnDuty())visitFarmhand();
    if(farmhandOnDuty(t,'planter'))visitPlanter();
  }
}

function expireWorkerContracts(){
  let expired=false;
  for(const key of Object.keys(WORKER_ROLES)){
    if(!S[key]||farmhandHasContract(t,key))continue;
    S[key]=null;expired=true;
    if(!S.renewals.includes(key))S.renewals.push(key);
  }
  return expired;
}

function openWorkerRenewal(force=false){
  if(!started||paused||open||taxiTrip||fish)return;
  const key=S.renewals.find(role=>force||!renewalSeen.has(role));
  if(!key)return;
  const {name,fee}=WORKER_ROLES[key];
  renewalSeen.add(key);renewalWorker=key;open=true;clearMovement();sfx('bell');
  $('workerRenewal').hidden=false;
  $('workerRenewalText').textContent='Hợp đồng với '+name.toLowerCase()+' đã hết. Bạn có muốn ký tiếp '+FARMHAND_MONTH+' ngày không?';
  $('renewWorker').textContent='Ký tiếp · '+fee+'đ';
  $('renewWorker').disabled=S.money<fee;
  $('renewalBalance').textContent=S.money<fee?'Bạn còn thiếu '+(fee-S.money)+'đ.':'Số dư '+S.money+'đ';
}

function answerWorkerRenewal(renew){
  const key=renewalWorker;
  if(!started||paused||!open||$('workerRenewal').hidden||!key||!S.renewals.includes(key))return;
  const {fee}=WORKER_ROLES[key];
  if(renew){
    if(S.money<fee)return;
    S.money-=fee;signWorkerContract(key);sfx('coin');
    say('Đã ký tiếp hợp đồng '+FARMHAND_MONTH+' ngày.');
  }else S.renewals=S.renewals.filter(role=>role!==key);
  closeShop();
}

function refreshFarmhandOffer(force=false){
  const catalog=$('realty'),quote=$('checkout');
  const hiringQuote=Object.hasOwn(WORKER_ROLES,shopQuote?.offer.id)&&!shopQuote.paid&&!quote.hidden;
  if(catalog.hidden&&!hiringQuote)return;
  const mode=Object.keys(WORKER_ROLES).map(key=>farmhandHasContract(t,key)).join(',');
  if(!force&&farmhandOfferStamp===mode)return;
  farmhandOfferStamp=mode;
  if(hiringQuote){renderCheckout();return}
  for(const [key,{name,fee,activity,rows}] of Object.entries(WORKER_ROLES)){
    const list=$(rows);list.replaceChildren();
    purchaseRow(list,'realty',{
      id:key,name:'Thuê '+name.toLowerCase()+' theo tháng',price:fee,
      detail:fee+'đ / '+FARMHAND_MONTH+' ngày · '+activity+'.',
      owned:()=>farmhandHasContract(t,key),ownedLabel:'Còn hợp đồng',available:()=>!farmhandHasContract(t,key),
      give:()=>signWorkerContract(key),thanks:'Đã thuê '+name.toLowerCase()+' trong '+FARMHAND_MONTH+' ngày.',
    });
  }
}

function refreshFarmhandStatus(){
  const hired=farmhandHasContract(),onDuty=farmhandOnDuty(),status=$('farmhandHud');
  status.hidden=!hired;
  const days=hired?Math.min(FARMHAND_MONTH,S.farmhand.untilDay-gameDay()):0;
  const working=onDuty&&farmhandTask&&t-farmhandTask.at<FARMHAND_WORK_TIME;
  const unfed=onDuty?pensDueForMeal().length:0,stock=unfed?livestockFeedStock(true):0;
  const statusText=working?'Người làm · '+farmhandTask.activity:onDuty?'Người làm đã xong lượt':'Người làm nghỉ đến sáng';
  const text=hired?'🧑‍🌾 '+statusText+' · Còn '+days+' ngày'+
    (unfed>stock?' · '+unfed+' chuồng chưa ăn · Thiếu '+(unfed-stock)+' phần cám hoặc lúa':''):'';
  const shortages=[];
  if(onDuty){
    const waiting={fert:0,spray:0};
    for(const plot of S.plots){
      if(plot.s!==3)continue;
      const needed=cropCareNeeded(plot);
      if(needed)waiting[needed]++;
    }
    for(const item of Object.keys(waiting)){
      const shortage=waiting[item]-cropSupplyCount(item,true);
      if(shortage>0)shortages.push('Thiếu '+CROP_TOOLS[item].name.toLowerCase()+' cho '+shortage+' cây');
    }
  }
  const farmhandText=[text,...shortages].join(' · ');
  if(status.textContent!==farmhandText)status.textContent=farmhandText;
  const planter=$('planterHud'),hiredPlanter=farmhandHasContract(t,'planter');
  planter.hidden=!hiredPlanter;
  const planting=farmhandOnDuty(t,'planter'),task=planterTask&&t-planterTask.at<FARMHAND_WORK_TIME;
  let plantingStatus='Người gieo giống nghỉ đến sáng';
  if(planting){
    const choice=S.planterPlan.seed;
    const plotReady=S.plots.some(plot=>plot.s===2||S.planterPlan.empty&&plot.s===1);
    if(task)plantingStatus=planterTask.activity;
    else if(choice!=='none'&&plotReady&&!planterSeed()){
      plantingStatus=choice==='auto'?'Thiếu hạt giống':'Thiếu hạt '+CROPS[choice].n.toLowerCase();
    }else if(choice!=='none'&&!plotReady&&S.plots.some(plot=>plot.s===1)){
      plantingStatus='Đang chờ cuốc đất';
    }else plantingStatus='Người gieo giống đã xong lượt';
  }
  const planterText=hiredPlanter?'🌱 '+plantingStatus+
    ' · Còn '+Math.min(FARMHAND_MONTH,S.planter.untilDay-gameDay())+' ngày':'';
  if(planter.textContent!==planterText)planter.textContent=planterText;
  $('renewalNotice').hidden=!S.renewals.length;
}

function farmhandPose(key='farmhand'){
  const task=key==='planter'?planterTask:farmhandTask;
  if(!farmhandOnDuty(t,key)||!task)return null;
  const {x,y,at,activity}=task,age=t-at;
  if(age<0||age>=FARMHAND_LEAVE_TIME)return null;
  const leaving=age>=FARMHAND_WORK_TIME;
  return {x:x+(leaving?(age-FARMHAND_WORK_TIME)*20:0),y,f:leaving?'r':'u',walk:Number(leaving),
    phase:1,c:key==='planter'?'#7e6246':'#617b49',hat:'#92724f',
    watering:!leaving&&(activity==='Tưới rau'||activity==='Xịt thuốc'),harvesting:activity==='Thu hoạch'||activity==='Bón phân'||key==='planter'};
}
