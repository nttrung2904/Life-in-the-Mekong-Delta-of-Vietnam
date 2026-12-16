const FARMHAND_FEE=450,FARMHAND_MONTH=MONTH_DAYS,FARMHAND_VISIT=2.5;
const FARMHAND_WORK_TIME=1,FARMHAND_LEAVE_TIME=2.3;
const WORKER_ROLES={
  farmhand:{name:'Người chăm nông trại',fee:FARMHAND_FEE,activity:'Tưới, bón phân, xịt thuốc, thu hoạch, chăm vật nuôi và cho cá ăn',rows:'farmhandRows'},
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

function loadWorkerBills(saved){
  return Object.fromEntries(Object.keys(WORKER_ROLES).map(key=>{
    const amount=saved?.[key];
    return [key,Number.isSafeInteger(amount)&&amount>0?amount:0];
  }));
}

function buyWorkerSupply(role,bag,item,quantity,price){
  if(quantity<=0)return;
  bag[item]=(bag[item]||0)+quantity;
  S.workerBills[role]+=quantity*price;
}

function plantingPlots(){
  if(!farmhandOnDuty(t,'planter'))return [];
  const canTill=S.planterPlan.empty||farmhandOnDuty();
  const plots=[];
  for(const {start,end} of plantingBeds()){
    for(let index=start;index<end;index++){
      const plot=S.plots[index];
      if(plot.s===2||canTill&&plot.s===1)plots.push(index);
    }
  }
  return plots;
}

let plantingPromptDay=0;

function openPlantingOrder(manual=false){
  if(!started||paused||open||taxiTrip||fish||(!manual&&plantingPromptDay===gameDay()))return;
  const plots=plantingPlots();
  if(!plots.length)return;
  plantingPromptDay=gameDay();
  open=true;clearMovement();
  const select=$('plantingSeed');
  select.replaceChildren(...KEYS.map(id=>new Option(CROPS[id].n,id)));
  if(Object.hasOwn(CROPS,S.planterPlan.seed))select.value=S.planterPlan.seed;
  const count=$('plantingCount');
  count.max=plots.length;count.value=plots.length;
  select.onchange=count.oninput=updatePlantingQuote;
  $('plantingOrder').hidden=false;
  updatePlantingQuote();select.focus();
}

function seedStock(seed){
  return (S.seeds[seed]||0)+(S.store['s'+seed]||0);
}

function updatePlantingQuote(){
  const seed=$('plantingSeed').value,count=$('plantingCount').valueAsNumber,available=plantingPlots().length;
  const valid=Object.hasOwn(CROPS,seed)&&Number.isSafeInteger(count)&&count>=1&&count<=available;
  const missing=valid?Math.max(0,count-seedStock(seed)):0;
  $('plantingOrderInfo').textContent='Bạn muốn gieo cây gì và gieo bao nhiêu ô? Có '+available+' ô đang trống.';
  $('plantingCost').textContent=valid
    ?missing?'Mua thêm '+missing+' hạt · Ghi nợ '+missing*CROPS[seed].cost+'đ':'Dùng hạt có sẵn trong túi và kho.'
    :'Nhập số ô từ 1 đến '+available+'.';
  $('confirmPlantingOrder').disabled=!valid;
}

function confirmPlantingOrder(){
  if(!open||paused||$('plantingOrder').hidden)return;
  const seed=$('plantingSeed').value,count=$('plantingCount').valueAsNumber,plots=plantingPlots();
  if(!Object.hasOwn(CROPS,seed)||!Number.isSafeInteger(count)||count<1||count>plots.length)return updatePlantingQuote();
  buyWorkerSupply('planter',S.seeds,seed,count-seedStock(seed),CROPS[seed].cost);
  S.planterPlan.seed=seed;
  for(const index of plots.slice(0,count))sowPlot(S.plots[index],seed,true);
  const [x,y]=pc(plots[0]);
  planterTask={x,y:y+12,at:t,activity:'Gieo '+count+' ô '+CROPS[seed].n.toLowerCase()};
  say('Đã gieo '+count+' ô '+CROPS[seed].n.toLowerCase()+'.');
  closeShop();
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
    if(needed&&!cropSupplyCount(needed,true)){
      buyWorkerSupply('farmhand',S.items,needed,1,CROP_TOOLS[needed].price);
    }
    if(needed&&treatCrop(plot,needed,true)){
      if(needed==='fert')fertilized++;
      else sprayed++;
      if(treatmentIndex<0)treatmentIndex=index;
    }
  });
  if(S.pond.some(fish=>fish.p<FRY.time&&fish.f<=0)&&!cropSupplyCount('feed',true)){
    buyWorkerSupply('farmhand',S.items,'feed',1,FEED);
  }
  const fedFish=feedPond(true);
  const fed=feedLivestockPens(pensDueForMeal(),true),wateredAnimals=waterLivestock(barnAnimals());
  const collected=collectLivestockProducts();
  S.farmhand.nextAt=t+FARMHAND_VISIT;
  const tended=fertilized+sprayed,plotIndex=[harvestIndex,treatmentIndex,waterIndex].find(index=>index>=0)??-1;
  if(plotIndex>=0||collected||fed||wateredAnimals||fedFish){
    const [x,y]=plotIndex>=0?pc(plotIndex):fedFish?[PUMP.x,PUMP.y]:[WHP.x+30,WHP.y-2];
    const activity=harvested?'Thu hoạch':collected?'Thu sản phẩm vật nuôi':fertilized?'Bón phân':sprayed?'Xịt thuốc':waterIndex>=0?'Tưới rau':
      fedFish?'Cho cá ăn':fed?'Cho ăn '+fed+' chuồng':'Châm nước cho vật nuôi';
    farmhandTask={x,y:y+12,at:t,activity};
  }
  return Boolean(fed||harvested||collected||tended||fedFish);
}

function loadPlanterPlan(saved){
  const choice=saved?.seed;
  return {seed:choice==='none'||Object.hasOwn(CROPS,choice)?choice:'auto',
    empty:saved?.empty!==false,animals:saved?.animals!==false,fish:saved?.fish!==false};
}

function renderPlanterPlan(){
  for(const key of ['empty','animals','fish'])$('planter_'+key).checked=S.planterPlan[key];
}

function updatePlanterPlan(){
  if(!started||paused||$('realty').hidden)return;
  S.planterPlan=loadPlanterPlan({seed:S.planterPlan.seed,empty:$('planter_empty').checked,
    animals:$('planter_animals').checked,fish:$('planter_fish').checked});
  save();
}

function visitPlanter(){
  const plan=S.planterPlan;
  let animals=0,firstAnimal=null,fish=0;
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
  if(!animals&&!fish)return false;
  const spot=animals?(firstAnimal==='vit'?DUCK_DOOR:WHP):PUMP;
  const {x,y}=spot;
  const activity=animals?'Thả '+animals+' con giống':'Thả cá giống';
  planterTask={x,y:y+12,at:t,activity};
  return true;
}

function signWorkerContract(key){
  const firstDay=gameDay()+Number(isFarmNight());
  S[key]={untilDay:firstDay+FARMHAND_MONTH,nextAt:t};
  S.renewals=S.renewals.filter(role=>role!==key);
  renewalSeen.delete(key);
  if(key==='planter')plantingPromptDay=0;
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
  renewalSeen.add(key);renewalWorker=key;open=true;clearMovement();sfx('bell');
  $('workerRenewal').hidden=false;
  renderWorkerRenewal(key);
}

function renderWorkerRenewal(key){
  const {name,fee}=WORKER_ROLES[key],bill=S.workerBills[key];
  $('workerRenewalText').textContent='Hợp đồng với '+name.toLowerCase()+' đã hết. Bạn có muốn ký tiếp '+FARMHAND_MONTH+' ngày không?';
  $('renewWorker').textContent='Ký tiếp · '+(fee+bill)+'đ';
  $('renewWorker').disabled=S.money<fee+bill;
  $('declineWorker').textContent=bill?'Để sau':'Dừng hợp đồng';
  $('payWorkerBill').hidden=!bill;
  $('payWorkerBill').disabled=S.money<bill;
  $('payWorkerBill').textContent='Trả vật tư · '+bill+'đ';
  $('renewalBalance').textContent=(bill?'Vật tư đã mua hộ '+bill+'đ · ':'')+'Tiền mặt '+S.money+'đ';
}

function settleWorkerBill(){
  const key=renewalWorker;
  if(!open||paused||$('workerRenewal').hidden||!key)return;
  const bill=S.workerBills[key];
  if(!bill||S.money<bill)return;
  S.money-=bill;S.workerBills[key]=0;
  renderWorkerRenewal(key);sfx('coin');hud();save();
}

function answerWorkerRenewal(renew){
  const key=renewalWorker;
  if(!started||paused||!open||$('workerRenewal').hidden||!key||!S.renewals.includes(key))return;
  const {fee}=WORKER_ROLES[key];
  if(renew){
    const total=fee+S.workerBills[key];
    if(S.money<total)return;
    S.money-=total;S.workerBills[key]=0;signWorkerContract(key);sfx('coin');
    say('Đã ký tiếp hợp đồng '+FARMHAND_MONTH+' ngày.');
  }else if(!S.workerBills[key])S.renewals=S.renewals.filter(role=>role!==key);
  closeShop();
}

function refreshFarmhandOffer(force=false){
  const catalog=$('realty'),quote=$('checkout');
  const hiringQuote=Object.hasOwn(WORKER_ROLES,shopQuote?.offer.id)&&!shopQuote.paid&&!quote.hidden;
  if(catalog.hidden&&!hiringQuote)return;
  const mode=Object.keys(WORKER_ROLES).map(key=>[farmhandHasContract(t,key),S.workerBills[key]]).join(',');
  if(!force&&farmhandOfferStamp===mode)return;
  farmhandOfferStamp=mode;
  if(hiringQuote){renderCheckout();return}
  for(const [key,{name,fee,activity,rows}] of Object.entries(WORKER_ROLES)){
    const list=$(rows);list.replaceChildren();
    purchaseRow(list,'realty',{
      id:key,name:'Thuê '+name.toLowerCase()+' theo tháng',price:fee,
      detail:fee+'đ / '+FARMHAND_MONTH+' ngày · '+activity+'.',
      owned:()=>farmhandHasContract(t,key),ownedLabel:'Còn hợp đồng',unavailableLabel:'Còn nợ vật tư',available:()=>!farmhandHasContract(t,key)&&!S.workerBills[key],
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
  const farmhandText=text+(hired&&S.workerBills.farmhand?' · Vật tư ghi nợ '+S.workerBills.farmhand+'đ':'');
  if(status.textContent!==farmhandText)status.textContent=farmhandText;
  const planter=$('planterHud'),hiredPlanter=farmhandHasContract(t,'planter');
  planter.hidden=!hiredPlanter;
  const planting=farmhandOnDuty(t,'planter'),task=planterTask&&t-planterTask.at<FARMHAND_WORK_TIME;
  const available=planting&&S.plots.some(plot=>plot.s===2||(S.planterPlan.empty||onDuty)&&plot.s===1);
  $('openPlantingOrder').hidden=!available;
  const plantingStatus=!planting?'Người gieo giống nghỉ đến sáng':
    task?planterTask.activity:available?'Đang chờ bạn chọn cây và số ô':'Chưa có ô phù hợp để gieo';
  const planterText=hiredPlanter?'🌱 '+plantingStatus+
    ' · Còn '+Math.min(FARMHAND_MONTH,S.planter.untilDay-gameDay())+' ngày'+(S.workerBills.planter?' · Hạt giống ghi nợ '+S.workerBills.planter+'đ':''):'';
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
