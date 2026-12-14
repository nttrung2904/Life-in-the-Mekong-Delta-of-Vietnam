const CROSSINGS = [
  {...tileRect(20,12.25,2,.65), axis:'h', crossing:true},
  {...tileRect(32.2,18,.65,2), axis:'v', crossing:true},
];
const TRAFFIC_ZONES = [tileRect(20,6,2,2),tileRect(20,18,2,2),...CROSSINGS,...COURIER_TURNAROUNDS];
const TRAFFIC_LIGHTS=[
  {x:21*T,y:7*T,postX:22.45*T,postY:4.65*T,offset:0},
  {x:21*T,y:19*T,postX:22.45*T,postY:16.65*T,offset:12},
];
const TRAFFIC_LIGHT_CYCLE=24,TRAFFIC_LIGHT_GREEN=10,TRAFFIC_LIGHT_YELLOW=2;
TRAFFIC_LIGHTS.forEach((light,index)=>{light.zone=TRAFFIC_ZONES[index];light.zone.light=light});
function normalTrafficLightAspect(light,axis,time=t){
  const phase=(time+light.offset)%TRAFFIC_LIGHT_CYCLE;
  if(axis==='x')return phase<TRAFFIC_LIGHT_GREEN?'green':
    phase<TRAFFIC_LIGHT_GREEN+TRAFFIC_LIGHT_YELLOW?'yellow':'red';
  return phase<TRAFFIC_LIGHT_GREEN+TRAFFIC_LIGHT_YELLOW?'red':
    phase<TRAFFIC_LIGHT_GREEN*2+TRAFFIC_LIGHT_YELLOW?'green':'yellow';
}
function trafficLightAspect(light,axis,time=t){
  const zone=light.zone;
  if(officerOnDuty(zone))return zone.owner&&!zone.owner.ped&&trafficAxis(zone.owner)===axis?'green':'red';
  return normalTrafficLightAspect(light,axis,time);
}
function pedestrianSignalAspect(light,vehicleAxis,time=t){
  return trafficLightAspect(light,vehicleAxis,time)==='red'?'green':'red';
}
const ROAD_MARKED_CROSSINGS=[
  {x:22*T+6,y:6*T+4,w:24,h:2*T-8,axis:'v'},
  {x:22*T+6,y:18*T+4,w:24,h:2*T-8,axis:'v'},
  {x:20*T+4,y:8*T+4,w:2*T-8,h:22,axis:'h'},
  {x:20*T+4,y:20*T+4,w:2*T-8,h:22,axis:'h'},
  {x:29.85*T,y:6*T+4,w:24,h:2*T-8,axis:'v'},
  {x:20*T+4,y:35.65*T,w:2*T-8,h:22,axis:'h'},
];
const COLORS=['#d9534f','#3d7ea6','#e0a21b','#2f9c4a','#f4efe0','#7a5a9a','#e8743b'];
const VEHICLE_SPECS={
  car:{length:20,width:10,pace:68,accel:48,brake:120},
  bicycle:{length:15,width:6,pace:35,accel:38,brake:92},
  motorbike:{length:16,width:7,pace:79,accel:65,brake:135},
  cyclo:{length:20,width:10,pace:28,accel:34,brake:88},
};
const FLEET=[
  ['car',0,.23],['motorbike',1,.82],['cyclo',2,.34],['car',3,.53],['bicycle',4,.58],
  ['car',5,.34],['motorbike',6,.57],['bicycle',7,.27],['car',8,.44],
  ['bicycle',0,.48],['cyclo',3,.38],['motorbike',2,.57],
];
const VEHICLES=[], PEDS=[];

function trafficRoute(tiles,pedestrian=false,smooth=true){
  const points=tiles.map(([x,y])=>({x:x*T,y:y*T}));
  const corners=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const a=points[i-1],b=points[i],c=points[i+1];
    if(!smooth){corners.push(b);continue}
    const before=Math.hypot(a.x-b.x,a.y-b.y),after=Math.hypot(c.x-b.x,c.y-b.y);
    const radius=Math.min(pedestrian?8:21,before/3,after/3);
    const from={x:b.x+(a.x-b.x)*radius/before,y:b.y+(a.y-b.y)*radius/before};
    const to={x:b.x+(c.x-b.x)*radius/after,y:b.y+(c.y-b.y)*radius/after};
    for(let step=0;step<=6;step++){
      const u=step/6,v=1-u;
      corners.push({
        x:v*v*from.x+2*u*v*b.x+u*u*to.x,
        y:v*v*from.y+2*u*v*b.y+u*u*to.y,
      });
    }
  }
  corners.push(points.at(-1));
  let length=0;
  const legs=corners.slice(1).map((b,i)=>{
    const a=corners[i], dx=b.x-a.x,dy=b.y-a.y, span=Math.hypot(dx,dy);
    const leg={x:a.x,y:a.y,dx:dx/span,dy:dy/span,start:length,end:length+span};
    length+=span;
    return leg;
  });
  const route={legs,length,zones:[]};
  for(const zone of pedestrian?CROSSINGS:TRAFFIC_ZONES){
    // Keep the longest vehicle's nose outside a crossing while it waits.
    const pad=pedestrian?10:42;
    let entry=null;
    for(let distance=0;distance<route.length;distance+=3){
      const {x,y}=trafficPoint(route,distance);
      const inside=x>=zone.x-pad&&x<=zone.x+zone.w+pad&&y>=zone.y-pad&&y<=zone.y+zone.h+pad;
      if(inside)entry??=distance;
      else if(entry!==null){
        route.zones.push({zone,entry,exit:distance});
        entry=null;
      }
    }
    if(entry!==null)route.zones.push({zone,entry,exit:route.length});
  }
  route.zones.sort((a,b)=>a.entry-b.entry);
  return route;
}

function trafficPoint(route,distance){
  const leg=route.legs.find(part=>distance<part.end)||route.legs.at(-1);
  const along=Math.min(distance,route.length)-leg.start;
  return {x:leg.x+leg.dx*along,y:leg.y+leg.dy*along,dx:leg.dx,dy:leg.dy};
}

function trafficRouteOnPublicRoad(route){
  for(let distance=0;distance<route.length;distance+=8){
    const {x,y}=trafficPoint(route,distance);
    if(!vehicleOnDriveSurface(x,y,0))return false;
  }
  const {x,y}=trafficPoint(route,route.length);
  return vehicleOnDriveSurface(x,y,0);
}

const TRAFFIC_ROUTES = [
  [[20.5,-2],[20.5,GH+2]], [[21.5,GH+2],[21.5,-2]],
  [[-2,19.5],[GW+2,19.5]], [[GW+2,18.5],[-2,18.5]],
  [[GW+2,6.5],[20.5,6.5],[20.5,GH+2]],
  [[22.5,7.5],[GW+2,7.5]],
  [[21.5,GH+2],[21.5,7.5],[GW+2,7.5]],
  [[20.5,-2],[20.5,19.5],[GW+2,19.5]],
  [[GW+2,18.5],[21.5,18.5],[21.5,-2]],
].map(points=>trafficRoute(points));
const ROAD_ONLY_TRAFFIC_ROUTES=TRAFFIC_ROUTES.filter(trafficRouteOnPublicRoad);

const WALK_ROUTES = [
  [[19.55,11.94],[19.55,12.575],[22.55,12.575],[22.55,16.55]],
  [[24.5,17.5],[32.525,17.5],[32.525,20.5],[44.5,20.5]],
  [[44.5,17.5],[32.525,17.5],[32.525,20.5],[24.5,20.5]],
  [[25.8,5.72],[46,5.72]],
  [[24,8.5],[46,8.5]],
  [[4.5,20.55],[15.5,20.55]],
  [[54.9,21],[54.9,24.5],[57.8,24.5],[57.8,28.5]],
].map(points=>[trafficRoute(points,true),trafficRoute([...points].reverse(),true)]);

function trafficPose(actor){
  const {x,y,dx,dy}=trafficActorPoint(actor,actor.at);
  actor.x=x;actor.y=y;actor.dx=dx;actor.dy=dy;
  if(actor.ped)actor.f=Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u');
}

function initTraffic(){
  for(const [i,[kind,routeIndex,preferred]] of FLEET.entries()){
    const route=TRAFFIC_ROUTES[routeIndex],spec=VEHICLE_SPECS[kind];
    if(!route||!trafficRouteOnPublicRoad(route))continue;
    const spots=[preferred,.25,.46,.66,.83,.12].map(fraction=>fraction*route.length);
    const at=spots.find(distance=>{
      if(route.zones.some(zone=>distance>=zone.entry-32&&distance<=zone.exit+32))return false;
      const point=trafficPoint(route,distance);
      return VEHICLES.every(other=>Math.hypot(other.x-point.x,other.y-point.y)>spec.length+other.spec.length+30);
    });
    if(at===undefined)continue;
    const vehicle={kind,spec,route,at,pace:spec.pace+(i%3-1)*3,speed:0,travel:0,
      c:COLORS[i%COLORS.length],braking:false,turn:0,waitForPlayer:0,elevated:Boolean(route.elevated)};
    trafficPose(vehicle);VEHICLES.push(vehicle);
  }
  for(const [i,routes] of WALK_ROUTES.entries()){
    for(const [j,route] of routes.entries()){
      const ped={ped:true,routes,route,at:0,pace:29+(i+j)%4*4,speed:0,idle:.4+j,
        c:COLORS[(i+j+2)%COLORS.length],hat:j?'#3a3a5a':'#e6c75a',phase:i+j,walk:0,
        yieldOffset:0,elevated:Boolean(route.elevated)};
      trafficPose(ped);PEDS.push(ped);
    }
  }
}

function nextTrafficZone(actor){
  return actor.route.zones.find(span=>actor.at<span.exit);
}

function trafficGap(actor,obstacles){
  let gap=Infinity;
  for(const other of obstacles){
    if(other===actor)continue;
    const x=other.x-actor.x,y=other.y-actor.y;
    const ahead=x*actor.dx+y*actor.dy, lateral=Math.abs(x*actor.dy-y*actor.dx);
    const sameKind=other.route&&Boolean(other.ped)===Boolean(actor.ped);
    if(sameKind&&actor.dx*other.dx+actor.dy*other.dy<.55)continue;
    const side=actor.ped?11:actor.spec.width+(other.spec?other.spec.width-3:9);
    if(ahead<=0||lateral>=side)continue;
    const clearance=actor.ped?16:actor.spec.length+(other.spec?other.spec.length+9:14);
    gap=Math.min(gap,Math.max(0,ahead-clearance));
  }
  return gap;
}

function moveTraffic(actor,limit,dt,acceleration,brake){
  const safeSpeed=Math.min(actor.pace,Math.sqrt(2*brake*limit));
  const next=Math.max(actor.speed-brake*dt,Math.min(actor.speed+acceleration*dt,safeSpeed));
  const step=Math.min(limit,actor.route.length-actor.at,next*dt);
  actor.braking=safeSpeed<actor.speed-2||safeSpeed<5;
  actor.speed=step/dt;
  actor.at+=step;
  if(actor.spec)actor.travel+=step;
  trafficPose(actor);
}

const pedestrianFootprint={length:5,width:5};
function trafficHalfSize(point,spec=pedestrianFootprint){
  const x=Math.abs(point.dx??1),y=Math.abs(point.dy??0);
  return {x:x*spec.length+y*spec.width,y:y*spec.length+x*spec.width};
}

function trafficOverlaps(point,spec,obstacle){
  const a=trafficHalfSize(point,spec),b=trafficHalfSize(obstacle,obstacle.spec);
  const dx=obstacle.x-point.x,dy=obstacle.y-point.y;
  if(Math.abs(dx)>=a.x+b.x+3||Math.abs(dy)>=a.y+b.y+3)return false;
  const ux=point.dx??1,uy=point.dy??0;
  if(Math.abs(ux)>.05&&Math.abs(uy)>.05){
    const s=spec||pedestrianFootprint;
    const ax=Math.abs(ux),ay=Math.abs(uy);
    const along=Math.abs(dx*ux+dy*uy),lat=Math.abs(dx*-uy+dy*ux);
    if(along>=s.length+ax*b.x+ay*b.y+3||lat>=s.width+ay*b.x+ax*b.y+3)return false;
  }
  return true;
}

function roadVehicles(){
  return [...VEHICLES,...rideRoadVehicles(),deliveryActors().vehicle].filter(Boolean);
}

function playerBlockedByVehicle(x,y,vehicles=roadVehicles()){
  const foot={x,y};
  return vehicles.some(vehicle=>trafficOverlaps(foot,pedestrianFootprint,vehicle));
}

function serviceVehicleClear(point,spec){
  const delivery=deliveryActors();
  return ![C,...PEDS,...VEHICLES,...rideRoadVehicles(),delivery.vehicle,delivery.courier,farmhandPose(),farmhandPose('planter')].some(other=>
    other&&other!==point&&trafficOverlaps(point,spec,other));
}

function trafficClearDistance(actor,obstacles){
  const horizon=Math.min(actor.route.length-actor.at,Math.max(12,actor.speed*actor.speed/180+9));
  const nearby=obstacles.filter(other=>other&&other!==actor&&
    Math.abs(actor.x-other.x)<horizon+65&&Math.abs(actor.y-other.y)<horizon+65);
  if(!nearby.length)return Infinity;
  for(let distance=Math.min(2,horizon),previous=0;distance>0;){
    const point=trafficActorPoint(actor,actor.at+distance);
    if(nearby.some(other=>trafficOverlaps(point,actor.spec,other)))return previous;
    if(distance===horizon)break;
    previous=distance;distance=Math.min(horizon,distance+2);
  }
  return Infinity;
}

function vehicleOnDriveSurface(x,y,pad=4){
  if(x<0||y<0||x>GW*T||y>GH*T)return true;
  return [...ROADS,...FREIGHT_ROADS].some(r=>
    x-pad>=r.x&&x+pad<=r.x+r.w&&y-pad>=r.y&&y+pad<=r.y+r.h);
}

function trafficYieldTarget(actor,obstacles,roadObstacles){
  if(!actor.route||actor.overtake)return 0;
  const spec=actor.spec||pedestrianFootprint;
  if((actor.officerYield||0)>t){
    const base=trafficActorPoint({...actor,yieldOffset:0},actor.at);
    const shift=actor.ped?11:13;
    for(const cand of [shift,-shift]){
      const sx=base.x-base.dy*cand,sy=base.y+base.dx*cand;
      if(blockedOutside(sx,sy))continue;
      if(!actor.ped&&!vehicleOnDriveSurface(sx,sy,spec.width-3))continue;
      return cand;
    }
  }
  const maxCheck=actor.ped?42:96;
  const cur=actor.yieldOffset||0;
  let blocker=null,bestAhead=Infinity,alongside=false;
  for(const other of obstacles){
    if(!other||other===actor)continue;
    const dx=other.x-actor.x,dy=other.y-actor.y;
    const ahead=dx*actor.dx+dy*actor.dy,lat=Math.abs(dx*actor.dy-dy*actor.dx);
    const otherW=other.spec?other.spec.width:6,otherL=other.spec?other.spec.length:6;
    if(ahead<=-spec.length-otherL-8||ahead>maxCheck+otherL)continue;
    if(lat>=spec.width+otherW+15)continue;
    if(ahead<=0){alongside=true;continue}
    if(lat>=spec.width+otherW+6)continue;
    const oncoming=other.dx!==undefined&&(actor.dx*(other.dx||0)+actor.dy*(other.dy||0)<-.45);
    const slowOrStatic=!other.spec||(other.speed||0)<Math.max(4,(actor.pace||30)*.45);
    if((oncoming||slowOrStatic)&&ahead<bestAhead){bestAhead=ahead;blocker={other,oncoming}}
  }
  if(!blocker)return alongside?cur:0;
  if(!actor.ped&&reservationGap(actor)<24)return cur;
  const base=trafficActorPoint({...actor,yieldOffset:0},actor.at);
  const shift=actor.ped?10:blocker.oncoming?11:(spec.width<=7?11:13);
  const candidates=blocker.oncoming?[shift,-shift]:[-shift,shift];
  for(const cand of candidates){
    const sx=base.x-base.dy*cand,sy=base.y+base.dx*cand;
    const ax=sx+base.dx*18,ay=sy+base.dy*18;
    if(blockedOutside(sx,sy)||blockedOutside(ax,ay))continue;
    if(actor.ped&&playerBlockedByVehicle(sx,sy,roadObstacles))continue;
    if(!actor.ped){
      if(!vehicleOnDriveSurface(sx,sy,spec.width-2)||!vehicleOnDriveSurface(ax,ay,spec.width-2))continue;
      const probe={x:sx,y:sy,dx:base.dx,dy:base.dy};
      if(roadObstacles.some(other=>other!==actor&&other!==blocker.other&&trafficOverlaps(probe,spec,other)))continue;
    }
    return cand;
  }
  return cur;
}

function stepTrafficYield(actor,obstacles,roadObstacles,dt){
  const target=trafficYieldTarget(actor,obstacles,roadObstacles);
  const cur=actor.yieldOffset||0;
  const diff=target-cur;
  if(Math.abs(diff)<.1){actor.yieldOffset=target;return}
  const rate=(target===0?20:28)*dt;
  actor.yieldOffset=cur+Math.sign(diff)*Math.min(Math.abs(diff),rate);
  trafficPose(actor);
}

function rerouteStuckVehicle(vehicle,obstacles,force=false){
  if(!force&&((vehicle.jamTime||0)<5||reservationGap(vehicle)<20))return false;
  if(t<(vehicle.nextReroute||0)&&!force)return false;
  vehicle.nextReroute=t+2;
  for(const candRoute of ROAD_ONLY_TRAFFIC_ROUTES){
    if(candRoute===vehicle.route)continue;
    for(const leg of candRoute.legs){
      const len=leg.end-leg.start;
      if(len<24)continue;
      const proj=((vehicle.x-leg.x)*leg.dx+(vehicle.y-leg.y)*leg.dy);
      if(proj<8||proj>len-24)continue;
      const px=leg.x+leg.dx*proj,py=leg.y+leg.dy*proj;
      if(Math.hypot(px-vehicle.x,py-vehicle.y)>36)continue;
      const candAt=leg.start+proj;
      const probe={...vehicle,route:candRoute,at:candAt,overtake:null,yieldOffset:0,x:px,y:py,dx:leg.dx,dy:leg.dy};
      if(obstacles.some(other=>other&&other!==vehicle&&trafficOverlaps(probe,vehicle.spec,other)))continue;
      if(trafficClearDistance(probe,obstacles)>42){
        vehicle.route=candRoute;vehicle.elevated=Boolean(candRoute.elevated);
        vehicle.at=candAt;vehicle.overtake=null;vehicle.yieldOffset=0;vehicle.jamTime=0;
        trafficPose(vehicle);
        return true;
      }
    }
  }
  return false;
}

function updateTraffic(dt){
  if(dt<=0)return;
  const delivery=deliveryActors(),serviceVehicles=[...rideRoadVehicles(),delivery.vehicle].filter(Boolean);
  const onFoot=!scene&&!boating&&!taxiTrip?.passenger;
  const people=onFoot?[P,C]:[C];
  const movingVehicles=[...VEHICLES,...serviceVehicles.filter(actor=>!actor.parked)];
  const roadObstacles=[...VEHICLES,...serviceVehicles];
  const obstacles=[...people,...PEDS,...roadObstacles];
  updateTrafficControl([...movingVehicles,...PEDS],obstacles,dt);
  for(const ped of PEDS){
    ped.idle=Math.max(0,ped.idle-dt);
    if(!ped.idle){
      stepTrafficYield(ped,[...people,...PEDS],roadObstacles,dt);
      const gap=trafficGap(ped,[...people,...PEDS]);
      const pedLimit=(ped.officerYield||0)>t?0:Math.min(gap,reservationGap(ped),trafficClearDistance(ped,roadObstacles));
      moveTraffic(ped,pedLimit,dt,95,110);
      if(ped.at>=ped.route.length){
        ped.route=ped.routes.find(route=>route!==ped.route);
        ped.elevated=Boolean(ped.route.elevated);
        ped.at=0;ped.speed=0;ped.yieldOffset=0;ped.idle=1+(ped.phase%3)*.6;
        trafficPose(ped);
      }
    }
    ped.walk=ped.speed/ped.pace;
  }
  for(const vehicle of VEHICLES){
    if(vehicle.at>=vehicle.route.length){
      const route=ROAD_ONLY_TRAFFIC_ROUTES[Math.floor(Math.random()*ROAD_ONLY_TRAFFIC_ROUTES.length)];
      if(!route)continue;
      const point=trafficPoint(route,0);
      if(VEHICLES.some(other=>other!==vehicle&&Math.hypot(other.x-point.x,other.y-point.y)<vehicle.spec.length+other.spec.length+30)||
        roadObstacles.some(other=>trafficOverlaps(point,vehicle.spec,other)))continue;
      vehicle.route=route;vehicle.elevated=Boolean(route.elevated);vehicle.at=0;vehicle.speed=0;vehicle.yieldOffset=0;vehicle.overtake=null;vehicle.jamTime=0;trafficPose(vehicle);
    }
    const guided=(vehicle.officerGuided||0)>t;
    const effObstacles=guided?obstacles.filter(other=>other===vehicle||!((other.officerYield||0)>t)):obstacles;
    updateOvertake(vehicle,effObstacles,dt);
    stepTrafficYield(vehicle,effObstacles,roadObstacles,dt);
    if(!guided&&vehicle.speed<2.5)rerouteStuckVehicle(vehicle,obstacles,false);
    else if(guided&&vehicle.speed<2.5&&(vehicle.jamTime||0)>=31)rerouteStuckVehicle(vehicle,obstacles,true);
    const gap=trafficGap(vehicle,effObstacles);
    const stop=guided?Infinity:reservationGap(vehicle);
    const limit=(vehicle.officerYield||0)>t&&!guided?0:Math.min(gap,stop,trafficClearDistance(vehicle,effObstacles));
    moveTraffic(vehicle,limit,dt,vehicle.spec.accel,vehicle.spec.brake);
    finishOvertakeStep(vehicle);
    if(!scene&&vehicle.speed<2&&trafficGap(vehicle,[P])<2){
      if(vehicle.waitForPlayer<2.5&&vehicle.waitForPlayer+dt>=2.5){
        sfx(vehicle.kind==='bicycle'||vehicle.kind==='cyclo'?'bell':'honk');
      }
      vehicle.waitForPlayer+=dt;
    }else vehicle.waitForPlayer=0;
    if(!vehicle.overtake){
      const ahead=trafficPoint(vehicle.route,vehicle.at+39);
      const direction=vehicle.dx*ahead.dy-vehicle.dy*ahead.dx;
      vehicle.turn=Math.abs(direction)>.25?Math.sign(direction):0;
    }
  }
  const workers=[farmhandPose(),farmhandPose('planter')];
  for(const service of serviceVehicles){
    if(!service||service.parked)continue;
    const blockers=service===taxiTrip?obstacles.filter(other=>other!==P):obstacles;
    const nearby=[...blockers,delivery.courier,...workers];
    const guided=(service.officerGuided||0)>t;
    const effNearby=guided?nearby.filter(other=>other===service||!((other.officerYield||0)>t)):nearby;
    updateOvertake(service,effNearby,dt);
    stepTrafficYield(service,effNearby,roadObstacles,dt);
    const gap=trafficClearDistance(service,effNearby);
    const stop=guided?Infinity:reservationGap(service);
    const limit=(service.officerYield||0)>t&&!guided?0:Math.min(gap,stop);
    moveTraffic(service,limit,dt,service.spec.accel,service.spec.brake);
    finishOvertakeStep(service);
    replanServiceRoad(service,[...blockers,delivery.courier],dt);
    if(service.shipment)recordShipmentRoad(service);
  }
}
