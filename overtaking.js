const OVERTAKE_LOOKAHEAD=4*T,TRUCK_OVERTAKE_LOOKAHEAD=5.5*T,OVERTAKE_MAX_LENGTH=18*T;
const OVERTAKE_ZONES=[...TRAFFIC_ZONES,...ROAD_MARKED_CROSSINGS,tileRect(29.85,5.375,1.3,3.25)];

function overtakingPoint(route,at,pass){
  const point=trafficPoint(route,at);
  if(!pass||at<pass.start||at>=pass.end)return point;
  let offset,slope=0;
  if(at<pass.leave){
    const length=Math.max(1,pass.leave-pass.start);
    const ratio=Math.max(0,Math.min(1,(at-pass.start)/length));
    const curve=pass.offset*ratio*ratio*(3-2*ratio);
    const lat=pass.lateral||0;
    const useLat=pass.offset>=0?lat>curve:lat<curve;
    offset=useLat?lat:curve;
    if(!useLat)slope=pass.offset*6*ratio*(1-ratio)/length;
  }else if(at>pass.merge){
    const length=Math.max(1,pass.end-pass.merge);
    const ratio=Math.max(0,Math.min(1,(pass.end-at)/length));
    offset=pass.offset*ratio*ratio*(3-2*ratio);
    slope=-pass.offset*6*ratio*(1-ratio)/length;
  }else{
    offset=pass.offset;
  }
  const {x,y,dx,dy}=point;
  slope=Math.max(-.45,Math.min(.45,slope));
  const norm=Math.hypot(1,slope);
  return {x:x+dy*offset,y:y-dx*offset,dx:(dx+dy*slope)/norm,dy:(dy-dx*slope)/norm};
}

function pedestrianPoint(actor,at,detour){
  const point=trafficPoint(actor.route,at);
  if(!detour||at>=detour.end)return point;
  const side=detour.shift*Math.min(1,(detour.end-at)/20);
  return {...point,x:point.x+detour.nx*side,y:point.y+detour.ny*side};
}

function trafficActorPoint(actor,at){
  if(actor.ped)return pedestrianPoint(actor,at,actor.detour);
  const point=overtakingPoint(actor.route,at,actor.overtake),meeting=actor.roadMeeting;
  return meeting?{...point,x:point.x+meeting.nx*meeting.offset,y:point.y+meeting.ny*meeting.offset}:point;
}

function meetingPointClear(actor,point,road){
  const size=trafficHalfSize(point,actor.spec);
  return point.x-size.x>=road.x&&point.x+size.x<=road.x+road.w&&
    point.y-size.y>=road.y&&point.y+size.y<=road.y+road.h&&
    !blockedOutside(point.x,point.y);
}

function planRoadMeetings(vehicles,obstacles){
  for(const [index,a] of vehicles.entries()){
    if(a.roadMeeting||a.overtake||a.kind!=='motorbike')continue;
    for(const b of vehicles.slice(index+1)){
      if(b.roadMeeting||b.overtake||b.kind!=='motorbike'||a.dx*b.dx+a.dy*b.dy!==-1)continue;
      const dx=b.x-a.x,dy=b.y-a.y,ahead=dx*a.dx+dy*a.dy;
      if(ahead<=0||ahead>96||Math.abs(dx*a.dy-dy*a.dx)>2)continue;
      const gap=a.spec.width+b.spec.width+4;
      const side=gap/2;
      const distance=ahead+a.spec.length+b.spec.length+6;
      const room=SHIPPER_DRIVEWAYS.find(road=>[a,b].every(actor=>{
        const leg=actor.route.legs.find(part=>part.end>actor.at);
        if(!leg||leg.end-actor.at<distance||reservationGap(actor)<distance)return false;
        for(let step=0;;step=Math.min(step+8,distance)){
          const point=trafficPoint(actor.route,actor.at+step);
          point.x-=actor.dy*side;
          point.y+=actor.dx*side;
          if(!meetingPointClear(actor,point,road)||
            obstacles.some(other=>other!==a&&other!==b&&trafficOverlaps(point,actor.spec,other)))return false;
          if(step===distance)break;
        }
        return true;
      }));
      if(!room)continue;
      const meeting={room,side,crossed:false};
      a.roadMeeting={meeting,other:b,nx:-a.dy,ny:a.dx,offset:0};
      b.roadMeeting={meeting,other:a,nx:-b.dy,ny:b.dx,offset:0};
      break;
    }
  }
}

function stepRoadMeeting(actor,vehicles,obstacles,dt){
  const state=actor.roadMeeting;
  if(!state)return false;
  const {meeting,other,nx,ny}=state;
  const ahead=(other.x-actor.x)*ny-(other.y-actor.y)*nx;
  if(!vehicles.includes(other)||ahead<-(actor.spec.length+other.spec.length+5))meeting.crossed=true;
  const target=meeting.crossed?0:meeting.side;
  if(state.offset===target){
    if(meeting.crossed)actor.roadMeeting=null;
    return !meeting.crossed&&other.roadMeeting?.offset!==target;
  }
  const delta=Math.sign(target-state.offset)*Math.min(Math.abs(target-state.offset),dt*18);
  const point={...actor,x:actor.x+nx*delta,y:actor.y+ny*delta};
  actor.speed=0;
  if(meetingPointClear(actor,point,meeting.room)&&!obstacles.some(o=>trafficMoveBlocked(actor,point,o))){
    state.offset+=delta;
    if(meeting.crossed&&state.offset===0)actor.roadMeeting=null;
    trafficPose(actor);
  }
  return true;
}

const PED_CROSSING_SURFACES=[...CROSSINGS,...DRIVEWAY_CROSSINGS,...ROAD_MARKED_CROSSINGS];
function pointInRect(point,rect,pad=0){
  return point.x>=rect.x-pad&&point.x<=rect.x+rect.w+pad&&point.y>=rect.y-pad&&point.y<=rect.y+rect.h+pad;
}

function trySidewalkDetour(ped,obstacles){
  if(ped.detour||t<(ped.nextDetourCheck||0))return false;
  ped.nextDetourCheck=t+.3;
  const end=Math.min(ped.route.turnaroundAt??ped.route.length,ped.at+58);
  if(end-ped.at<14)return false;
  const nearby=obstacles.filter(other=>other&&other!==ped&&Math.hypot(other.x-ped.x,other.y-ped.y)<110);
  const walkable=point=>{
    const onCrossing=PED_CROSSING_SURFACES.some(r=>pointInRect(point,r,2));
    return (onCrossing||!ROADS.some(r=>pointInRect(point,r,0)))&&
      !blockedOutside(point.x,point.y)&&!nearby.some(other=>trafficMoveBlocked(ped,point,other));
  };
  for(const offset of [9,-9,13,-13,17,-17,22,-22]){
    const detour={end,offset,shift:offset,nx:-ped.dy,ny:ped.dx,stall:0};
    let clear=true;
    for(let i=1;i<=6;i++){
      if(!walkable({...ped,x:ped.x+detour.nx*offset*i/6,y:ped.y+detour.ny*offset*i/6})){clear=false;break}
    }
    if(!clear)continue;
    for(let at=ped.at+2;;at=Math.min(end,at+2)){
      const point=pedestrianPoint(ped,at,detour);
      if(!walkable(point)){clear=false;break}
      if(at===end)break;
    }
    if(clear){detour.shift=0;ped.detour=detour;return true}
  }
  return false;
}

function stepSidewalkDetour(ped,dt,obstacles){
  const d=ped.detour;
  if(!d||d.shift===d.offset)return false;
  const delta=Math.sign(d.offset)*Math.min(Math.abs(d.offset-d.shift),dt*ped.pace);
  const point={...ped,x:ped.x+delta*d.nx,y:ped.y+delta*d.ny};
  ped.speed=0;
  if(!obstacles.some(other=>trafficMoveBlocked(ped,point,other))){
    d.shift+=delta;d.stall=0;
    trafficPose(ped);
    ped.speed=Math.abs(delta)/dt;
    ped.f=Math.abs(delta*d.nx)>Math.abs(delta*d.ny)?(delta*d.nx>0?'r':'l'):(delta*d.ny>0?'d':'u');
  }else{
    d.stall=(d.stall||0)+dt;
    if(d.stall>=.4){ped.detour=null;ped.nextDetourCheck=t+.1}
  }
  return true;
}

function roadForPass(route,pass,spec,stationaryBypass=false){
  const a=trafficPoint(route,pass.start),b=trafficPoint(route,Math.min(route.length,pass.end));
  const horizontal=Math.abs(a.dx)>=Math.abs(a.dy);
  const axis=horizontal?'x':'y',cross=horizontal?'y':'x';
  const low=Math.min(a[axis],b[axis]),high=Math.max(a[axis],b[axis]);
  const margin=stationaryBypass?4:spec.length+7;
  const road=ROADS.find(r=>{
    if(r.axis!==(horizontal?'h':'v'))return false;
    if(!stationaryBypass&&r.median)return false;
    return a[cross]>=r[cross]&&a[cross]<=r[cross]+(horizontal?r.h:r.w)&&
      low-margin>=r[axis]&&high+margin<=r[axis]+(horizontal?r.w:r.h);
  });
  if(!road)return null;
  if(stationaryBypass)return road;
  const leg=route.legs.find(part=>part.end>pass.start);
  if(!leg||pass.end>leg.end||Math.abs(leg.dx)+Math.abs(leg.dy)!==1)return null;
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
    !(start<leave&&leave<=merge&&merge<end)||end-start>OVERTAKE_MAX_LENGTH||!roadForPass(route,pass,spec,Boolean(pass.stationary)))return null;
  const offset=Number.isFinite(pass.offset)?pass.offset:T;
  return {start,leave,merge,end,offset,lateral:Number.isFinite(pass.lateral)?pass.lateral:0,
    pullout:Boolean(pass.pullout),stationary:Boolean(pass.stationary)};
}

function overtakeTravelTime(actor,distance){
  const speed=Math.min(actor.pace,actor.speed),accel=actor.spec.accel;
  const accelerate=(actor.pace-speed)/accel;
  const acceleratingDistance=(speed+actor.pace)*accelerate/2;
  return distance<=acceleratingDistance?(Math.sqrt(speed*speed+2*accel*distance)-speed)/accel:
    accelerate+(distance-acceleratingDistance)/actor.pace;
}

function trafficForecast(actor,time){
  if(!actor.route||!actor.spec||actor.parked||(actor.speed||0)<4)return actor;
  const pace=Math.max(actor.speed||0,actor.pace||0);
  const movingFor=Math.max(0,time-(actor.idle||0));
  const at=Math.min(actor.route.length,actor.at+pace*movingFor);
  return {...trafficActorPoint(actor,at),spec:actor.spec};
}

function pointClearOnRoad(actor,point,road){
  const spec=actor.spec,curb=3;
  if(road.axis==='h'){
    const halfY=spec.width+Math.min(3,Math.abs(point.dy||0)*spec.length*.25);
    if(point.y-halfY<road.y-curb||point.y+halfY>road.y+road.h+curb)return false;
    return point.x-spec.length>=road.x-curb&&point.x+spec.length<=road.x+road.w+curb;
  }
  const halfX=spec.width+Math.min(3,Math.abs(point.dx||0)*spec.length*.25);
  if(point.x-halfX<road.x-curb||point.x+halfX>road.x+road.w+curb)return false;
  if(point.y-spec.length<road.y-curb||point.y+spec.length>road.y+road.h+curb)return false;
  if(road.median){
    const center=road.center*T;
    if((actor.x<center&&point.x+halfX>center-1)||(actor.x>center&&point.x-halfX<center+1))return false;
  }
  return true;
}

function lateralStepClear(actor,point,other){
  if(!trafficOverlaps(point,actor.spec,other))return true;
  const dx=actor.dx||0,dy=actor.dy||0;
  const ahead=(other.x-actor.x)*dx+(other.y-actor.y)*dy;
  const minAhead=actor.spec.length+(other.spec?.length??pedestrianFootprint.length);
  if(ahead>=minAhead&&trafficOverlapDepth(point,actor.spec,other)<=trafficOverlapDepth(actor,actor.spec,other)+1e-6)return true;
  const sx=point.x-actor.x,sy=point.y-actor.y;
  const ox=other.x-actor.x,oy=other.y-actor.y;
  return ox*sx+oy*sy<=0&&trafficOverlapDepth(point,actor.spec,other)<=trafficOverlapDepth(actor,actor.spec,other)+1e-6;
}

function passClear(actor,pass,obstacles,road){
  const head=trafficPoint(actor.route,pass.start),duration=overtakeTravelTime(actor,pass.end-pass.start);
  const nearby=obstacles.filter(other=>other&&other!==actor&&
    Math.hypot(other.x-head.x,other.y-head.y)<(pass.end-pass.start)+(duration+1)*100+120);
  if(pass.pullout){
    for(let i=1;i<=6;i++){
      const lat=pass.offset*i/6;
      const sidePt={...head,x:head.x+head.dy*lat,y:head.y-head.dx*lat};
      if(!pointClearOnRoad(actor,sidePt,road)||nearby.some(other=>!lateralStepClear(actor,sidePt,other)))return false;
    }
  }
  const fullShift={...pass,lateral:pass.pullout?pass.offset:0};
  for(let at=pass.start;;at=Math.min(pass.end,at+4)){
    const point=overtakingPoint(actor.route,at,fullShift),time=overtakeTravelTime(actor,at-pass.start);
    if(!pointClearOnRoad(actor,point,road))return false;
    if(nearby.some(other=>trafficOverlaps(point,actor.spec,trafficForecast(other,time))))return false;
    if(at===pass.end)break;
  }
  return true;
}

function candidatePassOffsets(actor,head,road,stationary,obsSpec){
  if(road.fourLane){
    const center=road.center*T,horizontal=road.axis==='h';
    const pos=horizontal?head.y:head.x,dir=horizontal?head.dx:head.dy;
    const ourSign=horizontal?(dir>0?1:-1):(dir>0?-1:1);
    const inSmallLane=Math.abs(pos-(center+ourSign*FOUR_LANE_SMALL_OFFSET*T))<Math.abs(pos-(center+ourSign*FOUR_LANE_LARGE_OFFSET*T));
    const laneDiff=(FOUR_LANE_SMALL_OFFSET-FOUR_LANE_LARGE_OFFSET)*T;
    const primary=inSmallLane?laneDiff:-laneDiff;
    if(!stationary)return [primary];
    const list=[primary,primary*.82];
    if((obsSpec?.width??5)<=5)list.push(-Math.sign(primary)*8);
    return list;
  }
  return stationary?[T*.85,-T*.55,T*.55]:[T];
}

function planOvertake(actor,obstacles){
  const {route,at,spec,pace}=actor;
  const leg=route.legs.find(part=>part.end>at);
  if(!leg)return null;
  const head=trafficPoint(route,at);
  const truck=spec.length>20;
  let leader=null,leadDistance=truck?TRUCK_OVERTAKE_LOOKAHEAD:OVERTAKE_LOOKAHEAD;
  for(const other of obstacles){
    if(!other||other===actor||other.overtake)continue;
    const obsSpec=other.spec||pedestrianFootprint;
    const x=other.x-head.x,y=other.y-head.y;
    const distance=x*head.dx+y*head.dy,lateral=Math.abs(x*head.dy-y*head.dx);
    if(distance>0&&distance<leadDistance&&lateral<spec.width+obsSpec.width+4){
      leader=other;leadDistance=distance;
    }
  }
  if(!leader)return null;
  const obsSpec=leader.spec||pedestrianFootprint;
  const stationary=!leader.spec||leader.parked||(leader.speed||0)<6;
  const zoneSpan=nextTrafficZone(actor);
  const zoneWait=zoneSpan&&zoneSpan.entry-at<4.5*T&&
    ((zoneSpan.zone.light&&!crossingSignalAllows(zoneSpan.zone,actor))||(leader.spec&&!leader.parked&&(leader.jamTime||0)<3));
  if(zoneWait&&leader.spec&&!leader.parked)return null;
  if(!stationary){
    if(head.dx*(leader.dx||0)+head.dy*(leader.dy||0)<.55)return null;
    const leaderPace=leader.pace||0,leaderSpeed=leader.speed<leaderPace*.6?leader.speed:Math.max(leader.speed||0,leaderPace);
    if(pace-leaderSpeed<10)return null;
  }
  const road=ROADS.find(r=>r.axis===(Math.abs(head.dx)>=Math.abs(head.dy)?'h':'v')&&pointInRect(head,r,2));
  if(!road)return null;
  const clearance=spec.length+obsSpec.length+12;
  const pullout=stationary&&leadDistance<spec.length+obsSpec.length+26;
  const offsets=candidatePassOffsets(actor,head,road,stationary,obsSpec);
  const maximum=Math.min(route.length-at-1,stationary?8*T:Math.min(leg.end-at-1,OVERTAKE_MAX_LENGTH));
  if(maximum<clearance+16)return null;
  if(stationary){
    const shift=pullout?20:Math.min(44,Math.max(26,leadDistance*.65));
    const exitShift=Math.max(36,shift);
    const merge=Math.min(maximum-exitShift-2,leadDistance+clearance);
    if(merge<shift)return null;
    for(const offset of offsets){
      const pass={start:at,leave:at+shift,merge:at+merge,end:at+merge+exitShift,offset,lateral:0,pullout,stationary:true};
      const passRoadObj=roadForPass(route,pass,spec,true);
      if(!passRoadObj)continue;
      if(passRoadObj.axis==='h'&&!passRoadObj.fourLane&&passRoadObj.h<2*T-2)pass.offset=Math.sign(offset)*Math.min(T*.85,passRoadObj.h*.46);
      if(passClear(actor,pass,obstacles,passRoadObj))return pass;
    }
    return null;
  }
  const leaderSpeed=Math.max(leader.speed||0,leader.pace||0);
  const shift=truck?112:44;
  for(let merge=Math.max(shift,leadDistance+clearance);merge+shift<maximum;merge+=8){
    if(merge-leadDistance-leaderSpeed*overtakeTravelTime(actor,merge)<clearance)continue;
    for(const offset of offsets){
      const pass={start:at,leave:at+shift,merge:at+merge,end:at+merge+shift,offset,lateral:0};
      const passRoadObj=roadForPass(route,pass,spec,false);
      if(!passRoadObj)continue;
      if(passClear(actor,pass,obstacles,passRoadObj))return pass;
    }
  }
  return null;
}

function stepOvertakePullout(actor,obstacles,dt){
  const pass=actor.overtake;
  if(!pass?.pullout)return;
  const remaining=pass.offset-(pass.lateral||0);
  if(Math.abs(remaining)<.25){pass.lateral=pass.offset;return}
  const step=Math.sign(remaining)*Math.min(Math.abs(remaining),Math.max(28,actor.pace*.55)*dt);
  const prev=pass.lateral||0;
  pass.lateral=prev+step;
  const point=trafficActorPoint(actor,actor.at);
  if(vehicleOnDriveSurface(point.x,point.y,0,Boolean(actor.roadGoal))&&
    !obstacles.some(other=>other&&other!==actor&&!lateralStepClear(actor,point,other))){
    trafficPose(actor);
  }else{
    pass.lateral=prev;
  }
}

function updateOvertake(actor,obstacles,dt){
  if(actor.overtake||actor.roadMeeting)return;
  actor.passCheck=(actor.passCheck||0)-dt;
  if(actor.passCheck>0)return;
  actor.passCheck=actor.speed<4?.08:.16;
  actor.overtake=planOvertake(actor,obstacles);
}

function finishOvertakeStep(actor,obstacles=[]){
  const pass=actor.overtake;
  if(!pass)return;
  if(actor.speed<2){
    pass.stall=(pass.stall||0)+1/20;
    if(pass.stall>=1.2&&Math.abs(pass.lateral||0)<4&&actor.at<=pass.start+6){
      actor.overtake=null;actor.passCheck=.1;return;
    }
  }else pass.stall=0;
  if(actor.at>=pass.merge&&actor.at<pass.end&&actor.speed<2&&actor.at+32<actor.route.length){
    const shifted={...pass,merge:pass.merge+24,end:pass.end+24};
    if(roadForPass(actor.route,shifted,actor.spec,Boolean(pass.stationary))){
      pass.merge=shifted.merge;pass.end=shifted.end;
    }
  }
  if(actor.at>=pass.end){actor.overtake=null;return}
  const lat=pass.lateral||0;
  actor.turn=actor.at<pass.leave&&(Math.abs(lat)<Math.abs(pass.offset)-1)?-Math.sign(pass.offset):
    actor.at>=pass.merge&&actor.at<pass.end?Math.sign(pass.offset):0;
}
