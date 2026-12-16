const DELIVERY_STORES=[...SHOPS,TACKLE_SHOP];
const DELIVERY_CLASSES={
  seeds:{fee:4,load:1},supplies:{fee:7,load:3},meal:{fee:6,load:2},live:{fee:10,load:3},
  equipment:{fee:11,load:8},
};
const DELIVERY_TRUCK_MIN=16, DELIVERY_TRUCK_FEE=12, DELIVERY_WALK_TIME=2;
const DELIVERY_GATE=mapPoint('Shipper trước cổng',19.28,7.58);
const DELIVERY_CURB=[22.68,10.55];
const DELIVERY_IN=trafficRoute([[20.55,-1.4],[20.55,9.65],[22.68,9.65],DELIVERY_CURB],false,false);
const DELIVERY_OUT=trafficRoute([DELIVERY_CURB,[22.68,11.2],[20.55,11.2],[20.55,19.45],[26,19.45]],false,false);
const DELIVERY_ON_FOOT=[DELIVERY_CURB,[22.68,8.81],[19.28,8.81],[DELIVERY_GATE.x/T,DELIVERY_GATE.y/T]];
const DELIVERY_TO_GATE=trafficRoute(DELIVERY_ON_FOOT,true);
const DELIVERY_TO_CURB=trafficRoute([...DELIVERY_ON_FOOT].reverse(),true);
const DELIVERY_TRUCK_SPEC={length:31,width:12,pace:92,accel:52,brake:120};
const DELIVERY_ENTRY=mapPoint('Lối vào điểm giao',20.5,9.5);
const DELIVERY_EXIT=mapPoint('Lối ra điểm giao',20.5,11.5);
const DELIVERY_DOCK=mapPoint('Chỗ đỗ giao hàng',...DELIVERY_CURB);
const DELIVERY_IN_TAIL=[DELIVERY_ENTRY,mapPoint('',20.5,9.65),mapPoint('',22.68,9.65),DELIVERY_DOCK];
const DELIVERY_OUT_HEAD=[DELIVERY_DOCK,mapPoint('',22.68,11.2),mapPoint('',20.5,11.2),DELIVERY_EXIT];
const DELIVERY_DISPATCH={
  consolidated:mapPoint('Điểm gom hàng',24,6.5),
  tap:mapPoint('Đường cạnh tiệm tạp hóa',26.5,6.5),
  rest:mapPoint('Đường cạnh nhà hàng',34.5,6.5),
  seed:mapPoint('Đường cạnh tiệm hạt giống',42.5,6.5),
  pet:mapPoint('Đường cạnh tiệm thú nuôi',26.5,18.5),
  tackle:mapPoint('Đường cạnh quầy đồ câu',58.5,25.5),
};
const deliveryRouteCache=new WeakMap();
let deliveryDeparture=null,deliveryRoadActor=null;
let phoneMode='buy';
const deliveryDraft=[];

function deliveryCatalogue(store){
  if(!DELIVERY_STORES.some(place=>place.k===store))return [];
  if(store==='tackle')return [
    ...Object.entries(RODS).filter(([,rod])=>rod.price).map(([id,rod])=>rodShopOffer(id,rod)),
    ...Object.entries(BAITS).filter(([,bait])=>bait.price).map(([id,bait])=>baitShopOffer(id,bait)),
  ];
  if(store==='seed')return [...shopOffers(store),...KEYS.map(id=>seedShopOffer(id,false))];
  return shopOffers(store);
}

function deliveryLineQuote(offer,quantity){
  const category=DELIVERY_CLASSES[offer?.delivery];
  if(!category||!Number.isInteger(quantity)||quantity<1||quantity>(offer.stackable?MAX_PURCHASE_QUANTITY:1))return null;
  return {subtotal:offer.price*quantity,fee:category.fee,load:(offer.load??category.load)*quantity};
}

const deliveryOffer=line=>deliveryCatalogue(line.store).find(offer=>offer.id===line.item);

function quoteDeliveryCart(){
  if(!deliveryDraft.length)return null;
  let subtotal=0,baseFee=0,load=0;
  const lines=[];
  for(const line of deliveryDraft){
    const offer=deliveryOffer(line),quote=deliveryLineQuote(offer,line.quantity);
    if(!quote||!offerForSale(offer))return null;
    lines.push({...line,subtotal:quote.subtotal});
    subtotal+=quote.subtotal;baseFee=Math.max(baseFee,quote.fee);load+=quote.load;
  }
  const truck=load>=DELIVERY_TRUCK_MIN,fee=baseFee+(truck?DELIVERY_TRUCK_FEE:0);
  return {lines,subtotal,fee,total:subtotal+fee,truck};
}

function loadDeliveryOrder(raw,clock){
  if(!raw||!Number.isFinite(raw.placedAt)||raw.placedAt<0||raw.placedAt>clock||
    !Number.isSafeInteger(raw.subtotal)||raw.subtotal<1||!Number.isSafeInteger(raw.fee)||raw.fee<0||
    !Number.isSafeInteger(raw.subtotal+raw.fee)||typeof raw.truck!=='boolean')return null;
  const savedLines=Array.isArray(raw.lines)?raw.lines:[raw];
  const lines=[];
  for(const line of savedLines){
    if(!line||!deliveryLineQuote(deliveryOffer(line),line.quantity)||!Number.isSafeInteger(line.subtotal)||line.subtotal<1||
      lines.some(entry=>entry.item===line.item))return null;
    lines.push({store:line.store,item:line.item,quantity:line.quantity,subtotal:line.subtotal});
  }
  if(!lines.length||lines.reduce((sum,line)=>sum+line.subtotal,0)!==raw.subtotal)return null;
  return {lines,subtotal:raw.subtotal,fee:raw.fee,truck:raw.truck,placedAt:raw.placedAt,...loadShipmentMotion(raw,clock)};
}

const deliverySpec=truck=>truck?DELIVERY_TRUCK_SPEC:VEHICLE_SPECS.motorbike;

function shipmentDispatch(order){
  const stores=order.lines?[...new Set(order.lines.map(line=>line.store))]:[order.store];
  return (stores.length===1&&DELIVERY_DISPATCH[stores[0]])||DELIVERY_DISPATCH.consolidated;
}

function freightRoute(start,end,traffic=[]){
  const options={spec:DELIVERY_TRUCK_SPEC,traffic};
  return roadRoute(start,end,options)||roadRoute(DELIVERY_DISPATCH.consolidated,end,options);
}

function shipmentRoute(order){
  if(!Array.isArray(order.roadPath))return DELIVERY_IN;
  if(!deliveryRouteCache.has(order.roadPath)){
    const route=loadServiceRoute(order.roadPath);
    deliveryRouteCache.set(order.roadPath,route&&sameRoadPoint(route.points.at(-1),DELIVERY_DOCK)?route:DELIVERY_IN);
  }
  return deliveryRouteCache.get(order.roadPath);
}

function startShipmentMotion(order){
  const spec=deliverySpec(order.truck),traffic=roadTraffic();
  const dispatch=shipmentDispatch(order);
  let route=order.truck?freightRoute(dispatch,DELIVERY_ENTRY,traffic):
    roadRoute(dispatch,DELIVERY_ENTRY,{spec,traffic});
  let roadPoints=route?.points,eta=route?.eta??Infinity;
  if(!order.lines&&!order.truck){
    const request=fleetDispatches([DELIVERY_ENTRY],traffic).get(0);
    if(request&&plannedRideTime(request.dispatch)<eta){
      order.courierId=request.courierId;
      patrolRides.delete(request.courierId);
      route=request.dispatch;
      roadPoints=route?.points||[DELIVERY_ENTRY];
      eta=plannedRideTime(route);
    }
  }
  if(roadPoints){
    const full=serviceRoute(orthoRoutePoints([...roadPoints,...DELIVERY_IN_TAIL]),eta+roadTravelTime([DELIVERY_ENTRY,...DELIVERY_IN_TAIL],spec,traffic));
    order.roadPath=full.points;
    deliveryRouteCache.set(order.roadPath,full);
  }
  return {...order,roadAt:0,dockedAt:null};
}

function startShipmentDeparture(order,collecting=false){
  deliveryDeparture={truck:order.truck,leftAt:t,collecting,courierId:order.courierId,roadGoal:shipmentDispatch(order)};
}
function loadShipmentMotion(raw,clock){
  if(raw.roadAt===undefined){
    const driveTime=raw.truck?8:5.5,arrival=raw.placedAt+driveTime;
    return {roadAt:DELIVERY_IN.length*Math.min(1,Math.max(0,(clock-raw.placedAt)/driveTime)),
      dockedAt:clock>=arrival?arrival:null};
  }
  const route=shipmentRoute(raw);
  const movedRoute=route===DELIVERY_IN&&Array.isArray(raw.roadPath);
  const alreadyDocked=Number.isFinite(raw.dockedAt)&&raw.dockedAt>=raw.placedAt&&raw.dockedAt<=clock;
  const roadAt=movedRoute?(alreadyDocked?route.length:0):
    Number.isFinite(raw.roadAt)?Math.max(0,Math.min(route.length,raw.roadAt)):0;
  const overtake=loadOvertake(raw.overtake,route,roadAt,deliverySpec(raw.truck));
  const courierId=Object.hasOwn(RIDE_PATROLS,raw.courierId)?raw.courierId:undefined;
  return {roadAt,overtake,courierId,roadPath:route===DELIVERY_IN?undefined:raw.roadPath,dockedAt:roadAt===route.length?
    (Number.isFinite(raw.dockedAt)&&raw.dockedAt>=raw.placedAt&&raw.dockedAt<=clock?raw.dockedAt:clock):null};
}

function shipmentMotion(order){
  if(order.roadAt===undefined)Object.assign(order,loadShipmentMotion(order,t));
  return order;
}

function deliveryRemaining(order=S.deliveryOrder,time=t){
  if(!order)return 0;
  const {roadAt,dockedAt,truck}=shipmentMotion(order);
  if(dockedAt!==null)return Math.max(0,dockedAt+DELIVERY_WALK_TIME-time);
  const route=shipmentRoute(order);
  const eta=route.eta??route.length/deliverySpec(truck).pace;
  return eta*(1-roadAt/route.length)+DELIVERY_WALK_TIME;
}
const deliveryReady=()=>Boolean(S.deliveryOrder&&deliveryRemaining()<=0);
const activeShipment=()=>S.deliveryOrder||S.homeSale;
const homeSaleReady=()=>Boolean(S.homeSale&&deliveryRemaining(S.homeSale)<=0);
const atDeliveryGate=()=>P.x>FARM_GATE_SPAN.x&&Math.hypot(P.x-DELIVERY_GATE.x,P.y-DELIVERY_GATE.y)<30;
const deliveryTransport=truck=>truck?'Xe tải':'Xe máy';

function shipmentRoadVehicle(){
  const order=activeShipment(),run=order||deliveryDeparture;
  if(!run||(order?shipmentMotion(order).dockedAt!==null:t-run.leftAt<DELIVERY_WALK_TIME))return null;
  if(deliveryRoadActor?.shipment===run)return deliveryRoadActor;
  const spec=deliverySpec(run.truck),at=order?order.roadAt:0;
  let route=order?shipmentRoute(order):run.roadRoute;
  if(!route){
    const planned=run.roadGoal&&roadRoute(DELIVERY_EXIT,run.roadGoal,{spec,traffic:roadTraffic(),heading:2});
    route=run.roadRoute=planned?serviceRoute(orthoRoutePoints([...DELIVERY_OUT_HEAD,...planned.points])):DELIVERY_OUT;
  }
  const overtake=order?loadOvertake(order.overtake,route,at,spec):null;
  const point=overtakingPoint(route,at,overtake);
  const occupied=[...roadTraffic(),!scene&&!boating&&!taxiTrip?.passenger?P:null].some(other=>
    other&&other!==deliveryRoadActor&&trafficOverlaps(point,spec,other));
  if(occupied)return null;
  const roadGoal=order?DELIVERY_ENTRY:route===DELIVERY_OUT?null:run.roadGoal;
  deliveryRoadActor={shipment:run,route,kind:run.truck?'truck':'motorbike',roadGoal,roadTail:order?DELIVERY_IN_TAIL:undefined,
    spec,pace:spec.pace,speed:0,at,travel:at,c:'#db8750',turn:0,delivery:true,
    elevated:Boolean(route.elevated),overtake};
  trafficPose(deliveryRoadActor);
  return deliveryRoadActor;
}

function recordShipmentRoad(actor){
  const order=activeShipment();
  if(actor.shipment===order){
    order.roadAt=actor.at;
    order.overtake=actor.overtake;
    if(actor.route.points&&actor.route.points!==order.roadPath){
      order.roadPath=actor.route.points;
      deliveryRouteCache.set(order.roadPath,actor.route);
    }
    if(actor.at>=actor.route.length)order.dockedAt=t;
  }else if(actor.shipment===deliveryDeparture&&actor.at>=actor.route.length){
    const {courierId,roadGoal}=deliveryDeparture;
    deliveryDeparture=null;
    if(courierId&&roadGoal)resumeCourierPatrol(courierId,roadGoal);
    if(courierId)hud();
  }
}

function advanceShipmentWhileResting(seconds){
  const order=activeShipment();
  if(!order||shipmentMotion(order).dockedAt!==null)return;
  const length=shipmentRoute(order).length,pace=deliverySpec(order.truck).pace,time=(length-order.roadAt)/pace;
  order.roadAt=Math.min(length,order.roadAt+pace*seconds);
  if(seconds>=time){order.roadAt=length;order.dockedAt=t-seconds+time}
  if(order.overtake&&order.roadAt>=order.overtake.end)order.overtake=null;
  deliveryRoadActor=null;
}

function deliveryActors(){
  const road=shipmentRoadVehicle();
  if(road)return {vehicle:road};
  const order=activeShipment(),run=order||deliveryDeparture;
  if(!run||(order&&order.dockedAt===null))return {};
  const incoming=Boolean(order),walk=incoming?DELIVERY_TO_GATE:DELIVERY_TO_CURB;
  const age=t-(incoming?order.dockedAt:run.leftAt),progressOnFoot=age/DELIVERY_WALK_TIME;
  const vehicle={...trafficPoint(DELIVERY_IN,DELIVERY_IN.length),kind:run.truck?'truck':'motorbike',
    spec:deliverySpec(run.truck),turn:0,travel:0,braking:true,parked:true,c:'#db8750',delivery:true};
  const courier={...trafficPoint(walk,walk.length*Math.min(1,progressOnFoot)),walk:progressOnFoot<1?1:0,
    carrying:incoming?Boolean(S.deliveryOrder):Boolean(run.collecting),collecting:incoming&&Boolean(S.homeSale),truck:run.truck};
  return {vehicle,courier};
}

function openDeliveryDesk(){
  open=true;clearMovement();sfx('bell');$('delivery').hidden=false;
  const stores=$('deliveryStore'),prev=stores.value||'seed';
  stores.replaceChildren(...DELIVERY_STORES.map(({k,n})=>new Option(n,k)));
  stores.value=prev;
  phoneMode='buy';
  if(!activeShipment()){chooseDeliveryStore();renderDeliveryCart()}
  refreshDeliveryStatus();
}

function showPhoneMode(mode){
  if(!open||scene!=='home'||$('delivery').hidden||phoneMode===mode)return;
  phoneMode=mode;
  if(!activeShipment()){
    if(mode==='sell')renderHomeSale();
    else{chooseDeliveryStore();renderDeliveryCart()}
  }
  refreshDeliveryStatus();
}

function chooseDeliveryStore(){
  const items=$('deliveryItem');
  const available=deliveryCatalogue($('deliveryStore').value).filter(offerForSale);
  items.replaceChildren(...available.map(({id,name,price})=>new Option(name+' · '+price+'đ',id)));
  chooseDeliveryItem();
}

function currentDeliveryItem(){
  return deliveryCatalogue($('deliveryStore').value).find(offer=>offer.id===$('deliveryItem').value);
}

function chooseDeliveryItem(){
  const field=$('deliveryQuantity'),item=currentDeliveryItem();
  field.value='1';field.disabled=!item?.stackable;
  renderDeliveryQuote();
}

function renderDeliveryQuote(){
  const item=currentDeliveryItem(),quantity=$('deliveryQuantity').valueAsNumber;
  const selected=deliveryLineQuote(item,quantity),inCart=deliveryDraft.find(line=>line.item===item?.id);
  const limit=item?.stackable?MAX_PURCHASE_QUANTITY:1;
  const canAdd=Boolean(selected&&offerForSale(item)&&quantity+(inCart?.quantity||0)<=limit);
  $('deliveryAdd').disabled=!canAdd;
  const quote=quoteDeliveryCart();
  const canPay=Boolean(quote&&S.money>=quote.total);
  $('deliveryGoods').textContent=quote?quote.subtotal+'đ':'—';
  $('deliveryFee').textContent=quote?quote.fee+'đ':'—';
  $('deliveryTotal').textContent=quote?quote.total+'đ':'—';
  $('deliveryMethod').textContent=quote?deliveryTransport(quote.truck):'—';
  $('deliverPay').textContent=quote?'Đặt và trả '+quote.total+'đ':'Đặt hàng';
  $('deliverPay').disabled=!canPay;
  $('deliveryNotice').textContent=deliveryDraft.length&&!quote?'Giỏ có món đã hết hoặc đã mua. Hãy xóa món đó.':
    quote&&!canPay?'Bạn còn thiếu '+(quote.total-S.money)+'đ.':
    item&&!selected?'Chọn số lượng từ 1 đến '+limit+'.':item&&!canAdd&&inCart?'Món này đã đủ số lượng trong giỏ.':'';
}

function canEditDelivery(){
  return started&&!paused&&open&&scene==='home'&&!$('delivery').hidden&&phoneMode==='buy'&&!activeShipment();
}

function addDeliveryItem(){
  if(!canEditDelivery())return;
  const item=currentDeliveryItem(),quantity=$('deliveryQuantity').valueAsNumber;
  const line=deliveryDraft.find(entry=>entry.item===item?.id);
  const combined=quantity+(line?.quantity||0);
  if(!deliveryLineQuote(item,quantity)||!deliveryLineQuote(item,combined)||!offerForSale(item))return;
  if(line)line.quantity=combined;
  else deliveryDraft.push({store:$('deliveryStore').value,item:item.id,quantity});
  renderDeliveryCart();renderDeliveryQuote();
}

function renderDeliveryCart(){
  const cart=$('deliveryCart');cart.replaceChildren();
  if(!deliveryDraft.length){cart.textContent='Giỏ hàng đang trống.';return}
  for(const line of deliveryDraft){
    const offer=deliveryOffer(line),quote=deliveryLineQuote(offer,line.quantity);
    row(cart,(offer?.name||line.item)+' ×'+line.quantity,quote?quote.subtotal+'đ':'Món đã hết','Xóa',false,()=>{
      const index=deliveryDraft.indexOf(line);
      if(!canEditDelivery()||index<0)return;
      deliveryDraft.splice(index,1);renderDeliveryCart();renderDeliveryQuote();
    });
  }
}

function placeDeliveryOrder(){
  if(!canEditDelivery())return;
  const quote=quoteDeliveryCart();
  if(!quote||S.money<quote.total){renderDeliveryQuote();return}
  const {lines,subtotal,fee,truck}=quote;
  S.money-=quote.total;
  S.deliveryOrder=startShipmentMotion({lines,subtotal,fee,truck,placedAt:t});deliveryDraft.length=0;
  sfx('coin');say('Đã đặt hàng. '+deliveryTransport(truck)+' sẽ chở đơn tới cổng nhà vườn.');hud();save();
}

function refreshDeliveryStatus(){
  const order=activeShipment(),sale=Boolean(S.homeSale),waiting=order?Math.ceil(deliveryRemaining(order)):0;
  const yielding=waiting&&order.dockedAt===null&&deliveryRoadActor?.shipment===order&&
    deliveryRoadActor.at>0&&deliveryRoadActor.braking&&deliveryRoadActor.speed<2;
  const rerouting=waiting&&deliveryRoadActor?.shipment===order&&t-deliveryRoadActor.reroutedAt<3;
  const passing=waiting&&deliveryRoadActor?.shipment===order&&deliveryRoadActor.overtake;
  const roadStatus=passing?'Shipper đang vượt xe':rerouting?'Shipper vừa đổi tuyến':yielding?'Shipper đang nhường đường':'';
  const hud=$('deliveryHud');
  hud.hidden=!order;
  const travelling=(sale?'Đang tới lấy hàng':'Đang giao')+' · '+waiting+' giây';
  const status=order?(waiting?'📦 '+(roadStatus||travelling):
    '📦 Shipper gọi bạn ra trước cổng '+(sale?'giao hàng.':'nhận hàng.')):'';
  if(hud.textContent!==status)hud.textContent=status;
  if($('delivery').hidden)return;
  const selling=phoneMode==='sell';
  $('deliveryForm').hidden=Boolean(order)||selling;
  $('homeSaleForm').hidden=Boolean(order)||!selling;
  $('phoneBuy').classList.toggle('on',!selling);$('phoneSell').classList.toggle('on',selling);
  $('phoneBuy').setAttribute('aria-pressed',String(!selling));$('phoneSell').setAttribute('aria-pressed',String(selling));
  const info=order?(sale?'Đơn bán · '+deliveryTransport(order.truck)+' · Thực nhận '+(order.subtotal-order.fee)+'đ. ':
    order.lines.length+' loại hàng · '+deliveryTransport(order.truck)+' · Đã trả '+(order.subtotal+order.fee)+'đ. ')+
    (waiting?(roadStatus?roadStatus+'.':'Còn khoảng '+waiting+' giây.'):'Ra trước cổng và bấm E để '+(sale?'giao hàng.':'nhận hàng.')):
    selling?'Chọn hàng đang mang hoặc cất trong kho. Shipper sẽ tới cổng để lấy.':'Gom hàng từ nhiều cửa tiệm vào cùng một đơn.';
  if($('deliveryStatus').textContent!==info)$('deliveryStatus').textContent=info;
}

function receiveDelivery(){
  if(!started||paused||open||scene||boating||!deliveryReady()||!atDeliveryGate())return;
  const order=S.deliveryOrder;
  S.deliveryOrder=null;
  startShipmentDeparture(order);
  const received=[];let refund=0,installed=false;
  for(const line of order.lines){
    const offer=deliveryOffer(line);
    if(!offer||!offerForSale(offer)){refund+=line.subtotal;continue}
    offer.give(line.quantity);received.push(offer.name+' ×'+line.quantity);
    if(offer.id==='pump')installed=true;
  }
  if(!received.length)refund+=order.fee;
  S.money+=refund;
  const receipt=received.length?'Đã nhận '+received.join(', ')+'. '+(installed?'Máy bơm đã lắp cạnh ao.':''):'';
  say(receipt+(refund?' Shipper hoàn '+refund+'đ.':''));
  sfx('bell');hud();save();
}
