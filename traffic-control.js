const JUNCTION_STOP_RANGE=18,JUNCTION_GRIDLOCK_TIME=6,JUNCTION_OFFICER_TRAVEL=1.1,ROAD_GRIDLOCK_TIME=30;
const ROAD_OFFICERS=[];
const trafficAxis=actor=>Math.abs(actor.dx)>=Math.abs(actor.dy)?'x':'y';

function clearTrafficControl(){
  for(const zone of TRAFFIC_ZONES){
    zone.owner=null;zone.reservation=null;zone.ownerIdle=0;zone.congestion=0;zone.officer=null;
  }
  ROAD_OFFICERS.length=0;
  for(const actor of [...VEHICLES,...PEDS]){actor.trafficWait=null;actor.jamTime=0;actor.officerGuided=0;actor.officerYield=0}
}

function junctionExitClear(actor,span,obstacles){
  const extra=actor.ped?5:actor.spec.length/2;
  const from=Math.max(actor.at,span.entry),end=Math.min(actor.route.length,span.exit+extra);
  const stop=trafficActorPoint(actor,end);
  const nearby=obstacles.filter(other=>other&&other!==actor&&(actor!==taxiTrip||other!==P)&&
    Math.abs(other.x-stop.x)<6*T&&Math.abs(other.y-stop.y)<6*T);
  for(let at=from;;at=Math.min(end,at+6)){
    const point=trafficActorPoint(actor,at);
    if(nearby.some(other=>trafficOverlaps(point,actor.spec,other)))return false;
    if(at>=end)return true;
  }
}

function junctionOfficer(zone,dt,waiting,stalled){
  zone.congestion=stalled?(zone.congestion||0)+dt:Math.max(0,(zone.congestion||0)-dt*2);
  if(!zone.officer&&zone.congestion>=JUNCTION_GRIDLOCK_TIME)zone.officer={age:0,quiet:0,leaving:false};
  if(!zone.officer)return;
  const officer=zone.officer;
  officer.age+=dt;
  officer.quiet=waiting?0:officer.quiet+dt;
  officer.leaving=officer.quiet>=2;
  if(officer.leaving&&officer.quiet>=2+JUNCTION_OFFICER_TRAVEL)zone.officer=null;
}

function officerOnDuty(zone){
  return zone.officer?.age>=JUNCTION_OFFICER_TRAVEL&&!zone.officer.leaving;
}

function updateTrafficControl(actors,obstacles,dt){
  const approaching=new Map(TRAFFIC_ZONES.map(zone=>[zone,[]])),queues=new Map();
  for(const actor of actors){
    const span=!actor.idle&&actor.route?nextTrafficZone(actor):null;
    const distance=span?span.entry-actor.at:Infinity;
    if(span&&!actor.ped&&actor.speed<4&&distance>=-.5&&distance<4*T){
      queues.set(span.zone,(queues.get(span.zone)||0)+1);
    }
    if(!span||distance>JUNCTION_STOP_RANGE){actor.trafficWait=null;continue}
    const previous=actor.trafficWait?.span===span?actor.trafficWait.seconds:0;
    actor.trafficWait={span,seconds:previous+dt};
    approaching.get(span.zone).push({actor,span,seconds:actor.trafficWait.seconds});
  }
  for(const zone of TRAFFIC_ZONES){
    const waiting=approaching.get(zone),owner=zone.owner;
    const crossing=owner&&actors.includes(owner)&&nextTrafficZone(owner)===zone.reservation;
    zone.ownerIdle=crossing&&owner.speed<2?(zone.ownerIdle||0)+dt:0;
    const heldApproach=crossing&&owner.at<zone.reservation.entry+.5&&zone.ownerIdle>=1.4;
    if(!crossing||heldApproach){zone.owner=null;zone.reservation=null}
    const queuedCars=queues.get(zone)||0;
    const clearing=zone.owner&&zone.owner.speed>=4;
    const stalled=!clearing&&(queuedCars>=2||queuedCars>0&&(zone.ownerIdle||0)>=2);
    junctionOfficer(zone,dt,queuedCars>0||Boolean(zone.owner&&zone.owner.speed<2),stalled);
    if(zone.owner)continue;
    // A vehicle already inside must clear the junction before any new approach enters.
    const inCrossing=waiting.filter(({actor,span})=>actor.at>span.entry+.5);
    const candidates=inCrossing.length?inCrossing:waiting;
    candidates.sort((a,b)=>b.seconds-a.seconds||Number(b.actor.ped)-Number(a.actor.ped));
    const selected=candidates.find(({actor,span})=>{
      if(inCrossing.length)return junctionExitClear(actor,span,obstacles)||inCrossing.length===1;
      if(heldApproach&&actor===owner)return false;
      const crossingTime=crossingSignalAllows(zone,actor);
      return crossingTime&&junctionExitClear(actor,span,obstacles);
    });
    if(selected){
      zone.owner=selected.actor;zone.reservation=selected.span;zone.ownerIdle=0;
    }
  }
  updateRoadGridlock(actors,dt);
}

function updateRoadGridlock(actors,dt){
  const vehicles=actors.filter(actor=>!actor.ped&&!actor.parked&&actor.route);
  for(const actor of vehicles){
    if(actor.speed<2.5)actor.jamTime=(actor.jamTime||0)+dt;
    else if(actor.speed>=6)actor.jamTime=Math.max(0,(actor.jamTime||0)-dt*2.5);
  }
  for(const actor of vehicles){
    if((actor.jamTime||0)<ROAD_GRIDLOCK_TIME)continue;
    const hasZoneOfficer=TRAFFIC_ZONES.some(zone=>zone.officer&&Math.hypot(zone.x+zone.w/2-actor.x,zone.y+zone.h/2-actor.y)<120);
    const hasRoadOfficer=ROAD_OFFICERS.some(off=>Math.hypot(off.x-actor.x,off.y-actor.y)<140);
    if(hasZoneOfficer||hasRoadOfficer)continue;
    const horizontal=Math.abs(actor.dx)>=Math.abs(actor.dy);
    let ox=actor.x+(horizontal?0:-24),oy=actor.y+(horizontal?-24:0);
    if(typeof blockedOutside==='function'&&blockedOutside(ox,oy)){
      const altX=actor.x+(horizontal?0:24),altY=actor.y+(horizontal?24:0);
      if(!blockedOutside(altX,altY)){ox=altX;oy=altY}
    }
    ROAD_OFFICERS.push({x:ox,y:oy,age:0,quiet:0,leaving:false,axis:trafficAxis(actor),priorityActor:actor});
    if(typeof sfx==='function')sfx('bell');
    if(typeof say==='function'&&typeof scene!=='undefined'&&!scene&&!open){
      say('👮 Cảnh sát giao thông đang điều tiết đoạn đường bị kẹt!');
    }
  }
  for(let i=ROAD_OFFICERS.length-1;i>=0;i--){
    const off=ROAD_OFFICERS[i];
    off.age+=dt;
    const nearby=actors.filter(a=>a&&a.route&&Math.hypot(a.x-off.x,a.y-off.y)<135);
    const nearbyVehicles=nearby.filter(a=>!a.ped&&!a.parked);
    if(off.age>=JUNCTION_OFFICER_TRAVEL&&!off.leaving){
      if(!off.priorityActor||!nearbyVehicles.includes(off.priorityActor)||off.priorityActor.at>=off.priorityActor.route.length){
        off.priorityActor=nearbyVehicles.slice().sort((a,b)=>(b.jamTime||0)-(a.jamTime||0))[0]||null;
      }
      if(off.priorityActor){
        off.priorityActor.officerGuided=t+.6;
        off.axis=trafficAxis(off.priorityActor);
        for(const other of nearby){
          if(other===off.priorityActor)continue;
          if(other.ped){
            other.idle=0;
            other.officerYield=t+.8;
          }else{
            const dx=other.x-off.priorityActor.x,dy=other.y-off.priorityActor.y;
            const ahead=dx*off.priorityActor.dx+dy*off.priorityActor.dy;
            const lat=Math.abs(dx*off.priorityActor.dy-dy*off.priorityActor.dx);
            if(ahead>-24&&ahead<95&&lat<26)other.officerYield=t+.8;
          }
        }
      }
    }
    const stillJammed=nearbyVehicles.some(a=>a.speed<5&&(a.jamTime||0)>2);
    off.quiet=!stillJammed&&off.age>=4.5?off.quiet+dt:0;
    off.leaving=off.quiet>=2;
    if(off.leaving&&off.quiet>=2+JUNCTION_OFFICER_TRAVEL){
      for(const a of nearbyVehicles)a.jamTime=0;
      ROAD_OFFICERS.splice(i,1);
    }
  }
}

function crossingSignalAllows(zone,actor){
  if(!zone.light)return true;
  if(actor.ped){
    const vehicleAxis=Math.abs(actor.dx)>=Math.abs(actor.dy)?'y':'x';
    return pedestrianSignalAspect(zone.light,vehicleAxis)==='green';
  }
  if(officerOnDuty(zone))return true;
  return normalTrafficLightAspect(zone.light,trafficAxis(actor))==='green';
}

function reservationGap(actor){
  const span=nextTrafficZone(actor);
  if(!span||span.zone.owner===actor)return Infinity;
  return Math.max(0,span.entry-actor.at);
}

function trafficOfficers(){
  const zoneOfficers=TRAFFIC_ZONES.filter(zone=>zone.officer).map(zone=>{
    const {age,quiet,leaving}=zone.officer;
    const progress=Math.min(1,leaving?1-(quiet-2)/JUNCTION_OFFICER_TRAVEL:age/JUNCTION_OFFICER_TRAVEL);
    return {x:zone.x+zone.w+15,y:zone.y+zone.h*.52-23*(1-progress),walk:progress<1?1:0,
      axis:zone.owner&&!zone.owner.ped?trafficAxis(zone.owner):null};
  });
  const roadOfficers=ROAD_OFFICERS.map(off=>{
    const progress=Math.min(1,off.leaving?1-(off.quiet-2)/JUNCTION_OFFICER_TRAVEL:off.age/JUNCTION_OFFICER_TRAVEL);
    return {x:off.x,y:off.y-20*(1-progress),walk:progress<1?1:0,axis:off.axis,directing:progress>=1&&!off.leaving};
  });
  return [...zoneOfficers,...roadOfficers];
}
