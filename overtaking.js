const OVERTAKE_LOOKAHEAD=3*T,TRUCK_OVERTAKE_LOOKAHEAD=4.5*T,OVERTAKE_MAX_LENGTH=18*T;
const OVERTAKE_ZONES=[...TRAFFIC_ZONES,...ROAD_MARKED_CROSSINGS,tileRect(29.85,6,1.3,2)];
const clampUnit=value=>Math.max(0,Math.min(1,value));

function overtakingPoint(route,at,pass){
  const point=trafficPoint(route,at);
  if(!pass||at<=pass.start||at>=pass.end)return point;
  const entering=at<pass.leave,merging=at>pass.merge;
  const length=entering?pass.leave-pass.start:pass.end-pass.merge;
  const ratio=entering?(at-pass.start)/length:merging?(pass.end-at)/length:1;
  const offset=T*ratio*ratio*(3-2*ratio);
  const slope=(entering?1:merging?-1:0)*T*6*ratio*(1-ratio)/length;
  const {x,y,dx,dy}=point,norm=Math.hypot(1,slope);
  return {x:x+dy*offset,y:y-dx*offset,dx:(dx+dy*slope)/norm,dy:(dy-dx*slope)/norm};
}

function trafficActorPoint(actor,at){
  const point=overtakingPoint(actor.route,at,actor.overtake);
  if(!actor.ped)return point;
  const offset=clampUnit(Math.min(at/17,(actor.route.length-at)/17))*6;
  return {...point,x:point.x-point.dy*offset,y:point.y+point.dx*offset};
}

function passRoad(route,pass,spec){
  const leg=route.legs.find(part=>part.end>pass.start);
  if(!leg||pass.end>leg.end||Math.abs(leg.dx)+Math.abs(leg.dy)!==1)return false;
  const a=trafficPoint(route,pass.start),b=trafficPoint(route,pass.end);
  const horizontal=Boolean(leg.dx),axis=horizontal?'x':'y',cross=horizontal?'y':'x';
  const low=Math.min(a[axis],b[axis]),high=Math.max(a[axis],b[axis]);
  const margin=spec.length+7;
  const road=ROADS.find(road=>{
    if(road.axis!==(horizontal?'h':'v'))return false;
    const lane=road[cross]+(horizontal?leg.dx>0?1.5:.5:leg.dy>0?.5:1.5)*T;
    return a[cross]===lane&&low-margin>=road[axis]&&high+margin<=road[axis]+(horizontal?road.w:road.h);
  });
  if(!road)return false;
  const length=horizontal?'w':'h',width=horizontal?'h':'w';
  const clearance=spec.length+T/2;
  const nearCrossing=OVERTAKE_ZONES.some(zone=>zone[axis]<high+clearance&&zone[axis]+zone[length]>low-clearance&&
    zone[cross]<road[cross]+road[width]&&zone[cross]+zone[width]>road[cross]);
  return nearCrossing?null:road;
}

function loadOvertake(pass,route,at,spec){
  if(!pass)return null;
  const {start,leave,merge,end}=pass;
  if(![start,leave,merge,end].every(Number.isFinite)||start<0||start>at||at>=end||
    !(start<leave&&leave<=merge&&merge<end)||end-start>OVERTAKE_MAX_LENGTH||!passRoad(route,pass,spec))return null;
  return {start,leave,merge,end};
}

function overtakeTravelTime(actor,distance){
  const speed=Math.min(actor.pace,actor.speed),accel=actor.spec.accel;
  const accelerate=(actor.pace-speed)/accel;
  const acceleratingDistance=(speed+actor.pace)*accelerate/2;
  return distance<=acceleratingDistance?(Math.sqrt(speed*speed+2*accel*distance)-speed)/accel:
    accelerate+(distance-acceleratingDistance)/actor.pace;
}

function trafficForecast(actor,time){
  if(!actor.route)return actor;
  const pace=Math.max(actor.speed||0,actor.pace||0);
  const movingFor=Math.max(0,time-(actor.idle||0));
  const at=Math.min(actor.route.length,actor.at+pace*movingFor);
  return {...trafficActorPoint(actor,at),spec:actor.spec};
}

function passClear(actor,pass,obstacles,road){
  const head=trafficPoint(actor.route,pass.start),duration=overtakeTravelTime(actor,pass.end-pass.start);
  const nearby=obstacles.filter(other=>other&&other!==actor&&
    Math.hypot(other.x-head.x,other.y-head.y)<(pass.end-pass.start)+(duration+1)*100+120);
  for(const other of nearby){
    if(!other.spec||head.dx*(other.dx||0)+head.dy*(other.dy||0)>-.8)continue;
    const dx=other.x-head.x,dy=other.y-head.y;
    const ahead=dx*head.dx+dy*head.dy,left=dx*head.dy-dy*head.dx;
    if(Math.abs(left-T)<T/2&&ahead>=-32&&
      ahead<pass.end-pass.start+(duration+1)*Math.max(other.pace||0,other.speed||0)+actor.spec.length+other.spec.length+12)return false;
  }
  for(let at=pass.start;;at=Math.min(pass.end,at+4)){
    const point=overtakingPoint(actor.route,at,pass),time=overtakeTravelTime(actor,at-pass.start);
    const size=trafficHalfSize(point,actor.spec);
    if(point.x-size.x<road.x||point.x+size.x>road.x+road.w||
      point.y-size.y<road.y||point.y+size.y>road.y+road.h)return false;
    if(nearby.some(other=>trafficOverlaps(point,actor.spec,trafficForecast(other,time))))return false;
    if(at===pass.end)break;
  }
  return true;
}

function planOvertake(actor,obstacles){
  const {route,at,spec,pace}=actor;
  const leg=route.legs.find(part=>part.end>at);
  if(!leg||leg.end-at<3*T)return null;
  const head=trafficPoint(route,at);
  const truck=spec.length>20;
  let leader=null,leadDistance=truck?TRUCK_OVERTAKE_LOOKAHEAD:OVERTAKE_LOOKAHEAD;
  for(const other of obstacles){
    if(!other?.spec||other===actor||other.parked||other.overtake||
      head.dx*(other.dx||0)+head.dy*(other.dy||0)<.95)continue;
    const x=other.x-head.x,y=other.y-head.y;
    const distance=x*head.dx+y*head.dy,lateral=Math.abs(x*head.dy-y*head.dx);
    if(distance>0&&distance<leadDistance&&lateral<6){leader=other;leadDistance=distance}
  }
  if(!leader)return null;
  const leaderSpeed=Math.max(leader.speed||0,leader.pace||0);
  if(pace-leaderSpeed<10)return null;
  const shift=truck?96:44,clearance=spec.length+leader.spec.length+13;
  const maximum=Math.min(leg.end-at-1,OVERTAKE_MAX_LENGTH);
  for(let merge=Math.max(shift,leadDistance+clearance);merge+shift<maximum;merge+=8){
    if(merge-leadDistance-leaderSpeed*overtakeTravelTime(actor,merge)<clearance)continue;
    const pass={start:at,leave:at+shift,merge:at+merge,end:at+merge+shift};
    const road=passRoad(route,pass,spec);
    return road&&passClear(actor,pass,obstacles,road)?pass:null;
  }
  return null;
}

function updateOvertake(actor,obstacles,dt){
  if(actor.overtake)return;
  actor.passCheck=(actor.passCheck||0)-dt;
  if(actor.passCheck>0)return;
  actor.passCheck=.16;
  actor.overtake=planOvertake(actor,obstacles);
}

function finishOvertakeStep(actor){
  const pass=actor.overtake;
  if(!pass)return;
  if(actor.at>=pass.end)actor.overtake=null;
  actor.turn=actor.at<pass.leave?-1:actor.at>=pass.merge&&actor.at<pass.end?1:0;
}
