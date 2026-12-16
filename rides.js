const RIDE_HOME=mapPoint('Cổng nhà vườn',19.28,7.8);
const RIDE_STOPS={
  town:{name:'Bến xe ở thị trấn',point:mapPoint('Bến xe ở thị trấn',24,5),drop:mapPoint('Quầy đón khách',24.67,5.15)},
  home:{name:'Nhà của bạn · xuống ngoài cổng',point:mapPoint('Lề đường trước cổng',20.5,7.5),drop:RIDE_HOME},
  restaurant:{name:SHOPS[1].n,point:mapPoint('Đường cạnh nhà hàng',34.5,6.5),drop:SHOPS[1]},
  pet:{name:SHOPS[3].n,point:mapPoint('Đường cạnh tiệm thú nuôi',26.5,18.5),drop:SHOPS[3]},
  arcade:{name:ARCADE_HALL.n,point:mapPoint('Đường đến trung tâm giải trí',42.5,12.5),drop:ARCADE_HALL},
  realty:{name:REALTY.n,point:mapPoint('Đường đến văn phòng nhà đất',34.5,12.5),drop:REALTY},
  mountain:{name:'Lối lên Núi Mây',point:mapPoint('Đường vào Núi Mây',84.5,7.5),drop:MOUNTAIN_GATE},
  east:{name:EAST_FIELD.n,point:mapPoint('Đường ven kênh',84.5,25.5),drop:mapPoint(EAST_FIELD.n,84.5,26.45)},
  south:{name:SOUTH_WETLAND.n,point:mapPoint('Đường cạnh hồ Tràm Nam',43.5,54),drop:mapPoint(SOUTH_WETLAND.n,43.5,54.65)},
  dock:{name:'Bến ghe chợ nổi',point:mapPoint('Đường cạnh bến ghe',58.5,30.5),drop:BOAT_RENTAL},
};
const RIDE_MEETING=mapPoint('Điểm đón shipper',0,0);
DEST.push(CANAL_FARM,RIDE_MEETING);
const RIDE_PATROLS={
  town:[RIDE_STOPS.town.point,RIDE_STOPS.restaurant.point,RIDE_STOPS.arcade.point,mapPoint('Đường phía bắc',21.5,3)],
  west:[mapPoint('Đường ven hồ lớn',9.5,18.5),RIDE_STOPS.home.point,RIDE_STOPS.pet.point],
  east:[RIDE_STOPS.east.point,mapPoint('Đường phía đông',87,18.5),RIDE_STOPS.mountain.point],
  river:[RIDE_STOPS.dock.point,RIDE_STOPS.realty.point],
  south:[RIDE_STOPS.south.point,mapPoint('Đường phía nam',21.5,51)],
};
const RIDER_COLORS={town:'#bd7950',west:'#538c78',east:'#526ba3',river:'#9c7645',south:'#897093'};
const RIDE_PICKUP_RADIUS=32;
const RIDE_MIN_WAIT=20,RIDE_WAIT_BUFFER=12;
let rideQuote=null,taxiTrip=null;
const rideReturns=[],patrolRides=new Map();
const patrolRouteFailures=new Map();

function rideFleetReset(){
  taxiTrip=null;rideReturns.length=0;patrolRides.clear();patrolRouteFailures.clear();
}

function patrolTopologySignature(){
  return String(isFloodSeason());
}

function availableRideCouriers(){
  const busy=new Set([taxiTrip?.courierId,activeShipment()?.courierId,deliveryDeparture?.courierId,...rideReturns.map(actor=>actor.courierId)]);
  return Object.keys(RIDE_PATROLS).filter(id=>!busy.has(id));
}

function nextPatrolLeg(id){
  const previous=patrolRides.get(id),stops=RIDE_PATROLS[id];
  const index=previous?.patrolIndex??0;
  if(patrolRouteFailures.get(id)===patrolTopologySignature())return;
  const from=stops[index],patrolIndex=(index+1)%stops.length,roadGoal=stops[patrolIndex];
  const failureKey=patrolTopologySignature();
  const route=roadRoute(from,roadGoal,{traffic:roadTraffic().filter(actor=>actor!==previous)});
  if(route){
    patrolRouteFailures.delete(id);
    patrolRides.set(id,rideVehicle(route,{courierId:id,patrolIndex,roadGoal,waiting:true}));
  }else{
    patrolRouteFailures.set(id,failureKey);
    patrolRides.delete(id);
  }
}

function resumeCourierPatrol(id,from){
  const roadGoal=RIDE_PATROLS[id][0];
  const route=roadRoute(from,roadGoal,{traffic:roadTraffic()});
  if(route)patrolRides.set(id,rideVehicle(route,{courierId:id,patrolIndex:0,roadGoal,waiting:true}));
  else nextPatrolLeg(id);
}

function fleetDispatches(points,traffic){
  const best=new Map(),stops=points.map((point,index)=>[index,point]);
  for(const courierId of availableRideCouriers()){
    const actor=patrolRides.get(courierId);
    if(actor?.overtake||actor?.waiting&&!serviceVehicleClear(actor,actor.spec))continue;
    const junction=actor&&!actor.waiting?nextRoadTurn(actor):null;
    const from=junction?.turn??(actor?.waiting?actor.route.points[0]:!actor?RIDE_PATROLS[courierId][0]:null);
    if(!from||!roadGridPoint(from))continue;
    const options={traffic:traffic.filter(other=>other!==actor),heading:junction?.heading??-1};
    const prefix=junction?{x:actor.x,y:actor.y}:from;
    for(const [index,route] of roadRoutes(from,stops,options)){
      const dispatch=serviceRoute(orthoRoutePoints([prefix,...(route?.points||[from])]),
        plannedRideTime(route)+Math.hypot(prefix.x-from.x,prefix.y-from.y)/VEHICLE_SPECS.motorbike.pace);
      const request={courierId,dispatch};
      if(!best.has(index)||plannedRideTime(dispatch)<plannedRideTime(best.get(index).dispatch))best.set(index,request);
    }
  }
  return best;
}

function rideStopForPickup(){
  if(scene||boating||taxiTrip)return null;
  return RIDE_STOPS.town;
}

function nearRideStop(stop){
  return stop&&Math.hypot(P.x-stop.drop.x,P.y-stop.drop.y)<RIDE_PICKUP_RADIUS;
}

function walkToRideClear(a,b){
  const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/5));
  for(let i=0;i<=steps;i++){
    const ratio=i/steps;
    if(blockedOutside(a.x+(b.x-a.x)*ratio,a.y+(b.y-a.y)*ratio,true))return false;
  }
  return true;
}

function findRideMeeting(origin){
  const col=Math.round(origin.x/RIDE_GRID),row=Math.round(origin.y/RIDE_GRID),roots=[];
  for(let y=row-2;y<=row+2;y++)for(let x=col-2;x<=col+2;x++){
    const point={x:x*RIDE_GRID,y:y*RIDE_GRID};
    if(onRideGrid(point.x,point.y)&&walkToRideClear(origin,point))roots.push(point);
  }
  roots.sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y));
  const close=roots.filter(onRideRoad);
  if(close.length)return {close,guide:close[0]};
  const seen=new Uint8Array(rideGridWidth*rideGridHeight),queue=roots.slice();
  for(const point of roots)seen[rideCell(point)]=1;
  for(let head=0;head<queue.length;head++){
    const point=queue[head];
    if(onRideRoad(point))return {close,guide:point};
    for(const [dx,dy] of RIDE_STEPS){
      const next={x:point.x+dx,y:point.y+dy};
      if(!onRideGrid(next.x,next.y)||seen[rideCell(next)]||!walkToRideClear(point,next))continue;
      seen[rideCell(next)]=1;queue.push(next);
    }
  }
  return {close,guide:null};
}

function rideBetween(from,to){
  return roadRoute(from,to,{turnCosts:false});
}

const rideFare=route=>6+Math.ceil(route.length/(5*T))*2;
const plannedRideTime=route=>route?.eta??(route?.length||0)/VEHICLE_SPECS.motorbike.pace;
const rideWaitSeconds=dispatch=>Math.max(RIDE_MIN_WAIT,Math.ceil(plannedRideTime(dispatch)+RIDE_WAIT_BUFFER));

function rideOptions(origin,boarding,{courierId,dispatch},traffic){
  const stops=Object.entries(RIDE_STOPS).filter(([,to])=>
    Math.hypot(origin.x-to.drop.x,origin.y-to.drop.y)>=RIDE_PICKUP_RADIUS);
  const routes=roadRoutes(boarding,stops.map(([id,to])=>[id,to.point]),{traffic});
  const options=new Map();
  for(const [id,to] of stops){
    const route=routes.get(id);
    if(!route)continue;
    options.set(id,{id,to,route,fare:rideFare(route),boarding,dispatch,courierId,
      duration:plannedRideTime(route)+plannedRideTime(dispatch)});
  }
  return options;
}

function openRideDesk(){
  if(!started||paused||open||boating||taxiTrip)return;
  if(!availableRideCouriers().length)return say('Các shipper đang bận. Thử gọi lại sau.');
  const {x,y}=scene?sceneDoor():P,origin={x,y};
  const {close,guide}=findRideMeeting(origin);
  const nearby=close.filter(point=>Math.hypot(point.x-x,point.y-y)<RIDE_PICKUP_RADIUS);
  const traffic=roadTraffic(),options=new Map();
  const dispatches=fleetDispatches(nearby,traffic);
  for(const [index,request] of dispatches){
    const point=nearby[index];
    for(const [id,quote] of rideOptions(origin,point,request,traffic)){
      const earlier=options.get(id);
      if(!earlier||quote.duration<earlier.duration)options.set(id,quote);
    }
  }
  if(!options.size){
    if(nearby.length)return say('Đi thêm một đoạn dọc lề đường để tìm điểm đón.');
    if(guide){Object.assign(RIDE_MEETING,guide);dest=DEST.indexOf(RIDE_MEETING)}
    return say(guide?'Đi bộ ra điểm đón ở đường công cộng, rồi gọi shipper lại.':'Không tìm thấy đường công cộng từ vị trí này.');
  }
  open=true;clearMovement();sfx('bell');
  rideQuote=null;
  $('ride').hidden=false;
  const list=$('rideStops');list.replaceChildren();
  for(const id of Object.keys(RIDE_STOPS)){
    const quote=options.get(id);
    if(!quote)continue;
    const button=document.createElement('button'),name=document.createElement('b'),detail=document.createElement('span');
    button.type='button';button.className='b ride-choice';button.dataset.stop=id;
    name.textContent=quote.to.name;detail.textContent=quote.fare+'đ · Khoảng '+Math.ceil(quote.duration)+' giây';
    button.append(name,detail);list.append(button);
    button.onclick=()=>{
      rideQuote=quote;refreshRideQuote();
    };
  }
  refreshRideQuote();
}

function refreshRideQuote(){
  for(const button of $('rideStops').querySelectorAll('button')){
    const active=button.dataset.stop===rideQuote?.id;
    button.classList.toggle('on',active);
    button.setAttribute('aria-pressed',String(active));
  }
  const pay=$('ridePay');
  pay.disabled=!rideQuote||S.money<rideQuote.fare;
  pay.textContent=rideQuote?'Trả '+rideQuote.fare+'đ và gọi xe':'Chọn điểm đến để gọi xe';
  $('rideFare').textContent=rideQuote?
    (S.money<rideQuote.fare?'Bạn còn thiếu '+(rideQuote.fare-S.money)+'đ.':'Điểm đến · '+rideQuote.to.name+' · Tự hủy và hoàn tiền sau '+rideWaitSeconds(rideQuote.dispatch)+' giây nếu xe chưa đến'):
    'Chọn điểm đến. Shipper rảnh đến nhanh nhất sẽ đón bạn gần lề đường.';
}

function startRideLeg(actor,route,at=0,savedPass){
  Object.assign(actor,{route,at:Math.min(at,route.length),speed:0,travel:0,turn:0,braking:false,roadWait:0,nextRoadCheck:0,reroutedAt:-Infinity,
    passCheck:0,overtake:loadOvertake(savedPass,route,at,actor.spec)});
  trafficPose(actor);
  return actor;
}

function rideVehicle(route,details,at=0){
  const spec=VEHICLE_SPECS.motorbike;
  return startRideLeg({kind:'motorbike',spec,pace:spec.pace,c:RIDER_COLORS[details.courierId]||'#c48354',...details},route,at,details.overtake);
}

function payRide(){
  const quote=rideQuote;
  if(!started||paused||!open||$('ride').hidden||!quote||boating||taxiTrip||S.money<quote.fare)return;
  const request=fleetDispatches([quote.boarding],roadTraffic()).get(0);
  if(!request){$('rideFare').textContent='Chưa có shipper rảnh đến điểm đón này. Thử gọi lại sau.';return}
  const {courierId,dispatch}=request,patrol=patrolRides.get(courierId);
  const origin=scene?sceneDoor():P;
  P.x=origin.x;P.y=origin.y;P.m=0;tg=null;
  S.money-=quote.fare;
  patrolRides.delete(courierId);
  taxiTrip=rideVehicle(dispatch||quote.route,{id:quote.id,courierId,to:quote.to,boarding:quote.boarding,
    passengerRoute:quote.route,passenger:!dispatch&&patrol&&!patrol.waiting,waiting:!patrol||patrol.waiting,
    pickupAtDepot:!dispatch,fare:quote.fare,pickupDeadline:t+rideWaitSeconds(dispatch),roadGoal:dispatch?quote.boarding:quote.to.point});
  taxiTrip.speed=patrol?.speed||0;
  if(taxiTrip.passenger){P.x=taxiTrip.x;P.y=taxiTrip.y}
  scene=null;pull=false;fish=null;dest=-1;
  closeShop();
  sfx('coin');say('Shipper đang đến điểm đón. Bạn chờ ở đây nhé.');
}

function interruptedRideReturn(dispatch,progress,options,depot=RIDE_STOPS.town.point){
  const at=Math.min(progress,dispatch.length),here=trafficPoint(dispatch,at);
  if(sameRoadPoint(here,depot))return null;
  const junction=nextRoadTurn({...here,route:dispatch,at});
  const turn=junction?.turn||trafficPoint(dispatch,dispatch.length);
  const back=roadRoute(turn,depot,{heading:junction?.heading??-1,...options});
  if(back===undefined)return null;
  const prefix=junction?[here]:roadRemainingPoints(dispatch,at);
  return serviceRoute(orthoRoutePoints([...prefix,...(back?.points||[depot])]));
}

function expireRidePickup(){
  if(!taxiTrip||taxiTrip.passenger||t<taxiTrip.pickupDeadline)return;
  const {id,at,boarding,fare,route,waiting,overtake,speed,courierId='town'}=taxiTrip;
  taxiTrip=null;
  const roadGoal=RIDE_PATROLS[courierId][0];
  if(!sameRoadPoint(trafficPoint(route,at),roadGoal)){
    const back=interruptedRideReturn(route,overtake?.end??at,{traffic:roadTraffic()},roadGoal);
    if(back){
      let returnRoute=back;
      if(overtake){
        const approach=route.legs.filter(leg=>leg.start<overtake.end);
        returnRoute=serviceRoute([...approach,...back.points]);
      }
      const returning=rideVehicle(returnRoute,{id,courierId,passenger:false,waiting,interrupted:{boarding,at},roadGoal,overtake},overtake?at:0);
      if(overtake)returning.speed=speed;
      rideReturns.push(returning);
    }
  }
  S.money+=fare;
  hud();save();sfx('bell');
  say('Quá thời gian chờ shipper. Chuyến đã hủy và bạn được hoàn '+fare+'đ.');
}

function updateRideDispatch(){
  for(const id of availableRideCouriers()){
    const patrol=patrolRides.get(id);
    if(!patrol||patrol.at>=patrol.route.length)nextPatrolLeg(id);
  }
  for(const actor of [taxiTrip,...rideReturns,...patrolRides.values()]){
    if(!actor?.waiting||!serviceVehicleClear(actor,actor.spec))continue;
    if(actor!==taxiTrip&&!scene&&!boating&&!taxiTrip?.passenger&&trafficOverlaps(actor,actor.spec,P))continue;
    actor.waiting=false;
    if(actor.pickupAtDepot){
      actor.passenger=true;actor.pickupAtDepot=false;
      P.x=actor.x;P.y=actor.y;
    }
  }
}

function rideRoadVehicles(){
  return [taxiTrip,...rideReturns,...patrolRides.values()].filter(actor=>actor&&!actor.waiting);
}

function moveWithShipper(){
  for(let index=rideReturns.length-1;index>=0;index--){
    const actor=rideReturns[index];
    if(actor.waiting||actor.at<actor.route.length)continue;
    rideReturns.splice(index,1);nextPatrolLeg(actor.courierId);
    hud();save();
  }
  if(!taxiTrip||taxiTrip.waiting)return;
  const {id,route,to,at,x,y,courierId='town'}=taxiTrip;
  if(!taxiTrip.passenger){
    if(at<route.length)return;
    const road=roadRoute(taxiTrip.boarding,to.point,{traffic:roadTraffic().filter(actor=>actor!==taxiTrip)});
    startRideLeg(taxiTrip,road||taxiTrip.passengerRoute);
    taxiTrip.roadGoal=to.point;
    taxiTrip.passenger=true;P.x=taxiTrip.x;P.y=taxiTrip.y;
    sfx('bell');say('Shipper đã đón bạn. Đang đi đến '+to.name.toLowerCase()+'.');save();
    return;
  }
  if(at<route.length){
    P.x=x;P.y=y;return;
  }
  P.x=to.drop.x;P.y=to.drop.y;P.d='d';
  const roadGoal=RIDE_PATROLS[courierId][0];
  const back=roadRoute(to.point,roadGoal,{traffic:roadTraffic().filter(actor=>actor!==taxiTrip)});
  if(back)rideReturns.push(rideVehicle(back,{id,courierId,passenger:false,roadGoal}));
  taxiTrip=null;clearMovement();sfx('bell');
  say(to===RIDE_STOPS.home?'Đã đến cổng nhà vườn. Bạn có thể đi bộ vào nhà.':'Đã đến '+to.name.toLowerCase()+'.');hud();save();
}

function saveRide(){
  if(!taxiTrip)return null;
  const {id,courierId,boarding,at,passenger,pickupAtDepot,fare,pickupDeadline,overtake}=taxiTrip;
  return {id,courierId,boarding,at,passenger,pickupAtDepot,fare,pickupDeadline,path:taxiTrip.route.points,overtake};
}

function saveRideReturns(){
  return rideReturns.map(({id,courierId,at,interrupted,route,overtake})=>
    ({id,courierId,at,returning:true,interrupted,path:route.points,overtake}));
}

function restoreRide(saved){
  if(!saved||!Object.hasOwn(RIDE_STOPS,saved.id)||!Number.isFinite(saved.at)||saved.at<0||boating)return;
  const {id,at,interrupted,overtake}=saved,to=RIDE_STOPS[id];
  const courierId=Object.hasOwn(RIDE_PATROLS,saved.courierId)?saved.courierId:'town',depot=RIDE_PATROLS[courierId][0];
  if(!availableRideCouriers().includes(courierId))return;
  let route=loadServiceRoute(saved.path);
  if(saved.returning===true){
    if(route&&!sameRoadPoint(route.points.at(-1),depot))route=null;
    if(!route&&interrupted&&roadGridPoint(interrupted.boarding)&&Number.isFinite(interrupted.at)&&interrupted.at>0){
      const dispatch=rideBetween(depot,interrupted.boarding);
      if(dispatch)route=interruptedRideReturn(dispatch,interrupted.at,{turnCosts:false},depot);
    }
    route??=rideBetween(to.point,depot);
    if(route&&at<route.length)rideReturns.push(rideVehicle(route,{id,courierId,passenger:false,waiting:true,interrupted,roadGoal:depot,overtake},at));
    return;
  }
  const boarding=saved.boarding;
  if(!roadGridPoint(boarding))return;
  const passengerRoute=rideBetween(boarding,to.point),dispatch=rideBetween(depot,boarding);
  if(!passengerRoute||dispatch===undefined)return;
  const passenger=saved.passenger===true,pickupAtDepot=!passenger&&(saved.pickupAtDepot??!dispatch);
  const roadGoal=passenger||pickupAtDepot?to.point:boarding;
  if(!route||!sameRoadPoint(route.points.at(-1),roadGoal))route=passenger||pickupAtDepot?passengerRoute:dispatch;
  const fare=Number.isSafeInteger(saved.fare)&&saved.fare>0?saved.fare:rideFare(passengerRoute);
  const pickupDeadline=Number.isFinite(saved.pickupDeadline)?saved.pickupDeadline:t+rideWaitSeconds(dispatch);
  taxiTrip=rideVehicle(route,{id,courierId,to,boarding,passengerRoute,passenger,waiting:true,pickupAtDepot,fare,pickupDeadline,roadGoal,overtake},at);
}

function rideActors(){
  const stop=rideStopForPickup();
  if(!stop)return {};
  return {courier:{...stop.drop,walk:0,taxi:true}};
}
