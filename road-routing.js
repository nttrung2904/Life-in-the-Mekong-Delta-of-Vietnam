const RIDE_GRID=T/2;
const RIDE_STEPS=[[RIDE_GRID,0],[-RIDE_GRID,0],[0,RIDE_GRID],[0,-RIDE_GRID]];
const RIDE_LANES=ONE_WAY_ROAD_LANES;
const rideGridWidth=GW*2,rideGridHeight=GH*2,roadGridCells=rideGridWidth*rideGridHeight;
let roadTopologyKey='',roadTopology;
const rideCell=({x,y})=>y/RIDE_GRID*rideGridWidth+x/RIDE_GRID;
const rideCellPoint=cell=>({x:cell%rideGridWidth*RIDE_GRID,y:Math.floor(cell/rideGridWidth)*RIDE_GRID});
const onRideGrid=(x,y)=>x>=0&&x<GW*T&&y>=0&&y<GH*T;
const roadGridPoint=point=>point&&Number.isFinite(point.x)&&Number.isFinite(point.y)&&
  point.x%RIDE_GRID===0&&point.y%RIDE_GRID===0&&onRideGrid(point.x,point.y);
const roadDirection=(dx,dy)=>dx?dx>0?0:1:dy>0?2:3;
const sameRoadPoint=(a,b)=>a.x===b.x&&a.y===b.y;

function rideEdgeClear(a,b){
  const directed=RIDE_LANES.some(({axis,fixed,from,to,heading})=>{
    const cross=axis==='x'?'y':'x';
    return a[cross]===fixed*T&&b[cross]===fixed*T&&a[axis]>=from*T&&a[axis]<=to*T&&
      b[axis]>=from*T&&b[axis]<=to*T&&(b[axis]-a[axis])*heading>0;
  });
  const bridgeApproach=[a,b].every(p=>p.x>=22*T&&p.x<=68.5*T&&p.y>=52.2*T&&p.y<=53.8*T);
  if(bridgeApproach&&a.y===b.y&&a.y!==(b.x>a.x?53.5:52.5)*T)return false;
  if(bridgeApproach&&a.x===b.x&&a.x!==22*T&&a.x!==68.5*T&&a.x!==43.5*T)return false;
  const connector=directed||SHIPPER_DRIVEWAYS.some(({x,y,w,h})=>
    [a,b].every(point=>point.x>=x&&point.x<=x+w&&point.y>=y&&point.y<=y+h));
  return connector&&vehicleOnDriveSurface(b.x,b.y,0,true)&&
    vehicleOnDriveSurface((a.x+b.x)/2,(a.y+b.y)/2,0,true)&&
    !blockedOutside(b.x,b.y)&&!blockedOutside((a.x+b.x)/2,(a.y+b.y)/2);
}

const onRideRoad=point=>!blockedOutside(point.x,point.y)&&RIDE_STEPS.some(([dx,dy])=>
  rideEdgeClear(point,{x:point.x+dx,y:point.y+dy}));

function roadTraffic(){
  return [...VEHICLES,...PEDS,C,...rideRoadVehicles(),deliveryRoadActor,personalRide].filter(Boolean);
}

function roadStepTime(a,b,spec,traffic){
  const distance=Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  const point={x:(a.x+b.x)/2,y:(a.y+b.y)/2,dx:Math.sign(b.x-a.x),dy:Math.sign(b.y-a.y)};
  let delay=0;
  for(const other of traffic){
    if(!trafficOverlaps(point,spec,other))continue;
    const speed=other.speed||0;
    delay=Math.max(delay,speed<2?4.25:Math.max(.2,1-speed/spec.pace));
  }
  return distance/spec.pace+delay*distance/RIDE_GRID;
}

const roadTurnTime=(spec,heading,dir)=>heading<0||heading===dir?0:spec.pace/spec.accel*.24;

function roadTravelTime(points,spec,traffic=[],heading=-1){
  let time=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const distance=Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
    if(!distance)continue;
    const dx=(b.x-a.x)/distance,dy=(b.y-a.y)/distance,dir=roadDirection(dx,dy);
    time+=roadTurnTime(spec,heading,dir);
    heading=dir;
    for(let at=0;at<distance;at+=RIDE_GRID){
      const end=Math.min(distance,at+RIDE_GRID);
      time+=roadStepTime({x:a.x+dx*at,y:a.y+dy*at},{x:a.x+dx*end,y:a.y+dy*end},spec,traffic);
    }
  }
  return time;
}

function orthoRoutePoints(points){
  const out=[];
  for(const pt of points){
    if(!pt)continue;
    if(out.length){
      const prev=out.at(-1);
      if(Math.abs(prev.x-pt.x)<1e-3&&Math.abs(prev.y-pt.y)<1e-3)continue;
      if(Math.abs(prev.x-pt.x)>=1e-3&&Math.abs(prev.y-pt.y)>=1e-3){
        out.push({x:pt.x,y:prev.y});
      }
    }
    out.push({x:pt.x,y:pt.y});
  }
  return out;
}

function serviceRoute(points,eta){
  const corners=[];
  for(const {x,y} of points){
    const point={x,y};
    if(corners.length&&sameRoadPoint(corners.at(-1),point))continue;
    if(corners.length>1){
      const a=corners.at(-2),b=corners.at(-1);
      if(roadDirection(b.x-a.x,b.y-a.y)===roadDirection(x-b.x,y-b.y))corners.pop();
    }
    corners.push(point);
  }
  if(corners.length<2)return null;
  return {...trafficRoute(corners.map(({x,y})=>[x/T,y/T]),false,false),points:corners,eta};
}

function laneOffsetForSpec(spec){
  return spec&&(spec.width>=10||spec.length>20)?FOUR_LANE_LARGE_OFFSET:FOUR_LANE_SMALL_OFFSET;
}

function matchFourLane(a,b){
  const dx=b.x-a.x,dy=b.y-a.y;
  if(!dx&&!dy)return null;
  const vertical=a.x===b.x,axis=vertical?'y':'x',heading=Math.sign(vertical?dy:dx);
  const fixed=(vertical?a.x:a.y)/T,lo=Math.min(a[axis],b[axis])/T,hi=Math.max(a[axis],b[axis])/T;
  return ONE_WAY_ROAD_LANES.find(lane=>lane.roadCenter!==undefined&&lane.axis===axis&&
    Math.abs(lane.fixed-fixed)<1e-3&&lane.heading===heading&&lo>=lane.from-.01&&hi<=lane.to+.01)||null;
}

function alignServicePointsToLane(points,spec,{keepStart=false,keepEnd=false}={}){
  if(!Array.isArray(points)||points.length<2)return points;
  const offset=laneOffsetForSpec(spec);
  const segs=[];
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1];
    if(sameRoadPoint(a,b))continue;
    const lane=matchFourLane(a,b);
    if(!lane){segs.push({a:{...a},b:{...b},vertical:a.x===b.x});continue}
    if(lane.axis==='y'){
      const x=(lane.roadCenter-lane.heading*offset)*T;
      segs.push({a:{x,y:a.y},b:{x,y:b.y},vertical:true});
    }else{
      const y=(lane.roadCenter+lane.heading*offset)*T;
      segs.push({a:{x:a.x,y},b:{x:b.x,y},vertical:false});
    }
  }
  if(!segs.length)return points;
  const out=[];
  const pushOrtho=(pt)=>{
    if(!out.length){out.push(pt);return}
    const prev=out.at(-1);
    if(Math.abs(prev.x-pt.x)<1e-3&&Math.abs(prev.y-pt.y)<1e-3)return;
    if(Math.abs(prev.x-pt.x)>=1e-3&&Math.abs(prev.y-pt.y)>=1e-3){
      out.push({x:pt.x,y:prev.y});
    }
    out.push(pt);
  };
  if(keepStart)out.push({...points[0]});
  pushOrtho({...segs[0].a});
  for(let i=0;i<segs.length-1;i++){
    const s1=segs[i],s2=segs[i+1];
    if(s1.vertical!==s2.vertical){
      pushOrtho(s1.vertical?{x:s1.a.x,y:s2.a.y}:{x:s2.a.x,y:s1.a.y});
    }else{
      pushOrtho({...s1.b});
      pushOrtho({...s2.a});
    }
  }
  pushOrtho({...segs.at(-1).b});
  if(keepEnd)pushOrtho({...points.at(-1)});
  return out;
}

function roadRemainingPoints(route,at=0){
  return [trafficPoint(route,at),...route.legs.filter(leg=>leg.end>at).map(leg=>trafficPoint(route,leg.end))];
}

function loadServiceRoute(points){
  if(!Array.isArray(points)||points.length<2||points.length>256)return null;
  for(const [i,point] of points.entries()){
    if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||
      point.x< -3*T||point.x>(GW+3)*T||point.y< -3*T||point.y>(GH+3)*T)return null;
    if(i&&points[i-1].x!==point.x&&points[i-1].y!==point.y)return null;
  }
  const route=serviceRoute(points);
  return trafficRouteOnPublicRoad(route,true)?route:null;
}

function pushRoadState(heap,entry){
  let index=heap.length;
  while(index>0){
    const parent=(index-1)>>1;
    if(heap[parent].priority<=entry.priority)break;
    heap[index]=heap[parent];index=parent;
  }
  heap[index]=entry;
}

function popRoadState(heap){
  const first=heap[0],last=heap.pop();
  if(!heap.length)return first;
  let index=0,left=1;
  while(left<heap.length){
    const right=left+1,child=right<heap.length&&heap[right].priority<heap[left].priority?right:left;
    if(last.priority<=heap[child].priority)break;
    heap[index]=heap[child];index=child;left=index*2+1;
  }
  heap[index]=last;
  return first;
}

function sharedRoadTopology(){
  const key=String(isFloodSeason());
  if(key!==roadTopologyKey){
    roadTopologyKey=key;
    roadTopology=new Int8Array(roadGridCells*4);
  }
  return roadTopology;
}

function roadRoutes(from,stops,{spec=VEHICLE_SPECS.motorbike,traffic=[],heading=-1,turnCosts=true}={}){
  const routes=new Map();
  if(!roadGridPoint(from))return routes;
  const destinations=new Map();
  for(const [id,point] of stops){
    if(!roadGridPoint(point))continue;
    const cell=rideCell(point);
    if(!destinations.has(cell))destinations.set(cell,[]);
    destinations.get(cell).push(id);
  }
  const targets=Array.from(destinations.keys(),rideCellPoint);
  const heuristic=point=>{
    let distance=Infinity;
    for(const target of targets){
      distance=Math.min(distance,Math.abs(point.x-target.x)+Math.abs(point.y-target.y));
    }
    return distance/spec.pace;
  };
  // The cost of leaving an intersection depends on the direction of approach.
  const costs=new Float64Array(roadGridCells*5).fill(Infinity),previous=new Int32Array(roadGridCells*5).fill(-1);
  const edges=new Float64Array(roadGridCells*4).fill(NaN),topology=sharedRoadTopology();
  const start=rideCell(from)*5+heading+1,heap=[];
  let sequence=0;
  costs[start]=0;
  pushRoadState(heap,{state:start,cost:0,priority:heuristic(from)});
  while(heap.length&&destinations.size){
    const {state,cost}=popRoadState(heap);
    if(cost>costs[state])continue;
    const cell=Math.floor(state/5),heading=state%5-1,point=rideCellPoint(cell),stop=destinations.get(cell);
    if(stop){
      const path=[];
      for(let node=state;node>=0;node=previous[node])path.push(rideCellPoint(Math.floor(node/5)));
      const aligned=alignServicePointsToLane(path.reverse(),spec,{keepStart:false,keepEnd:false});
      const route=serviceRoute(aligned,cost);
      for(const id of stop)routes.set(id,route);
      destinations.delete(cell);
    }
    for(let dir=0;dir<RIDE_STEPS.length;dir++){
      const [dx,dy]=RIDE_STEPS[dir],next={x:point.x+dx,y:point.y+dy};
      if(!onRideGrid(next.x,next.y))continue;
      const edge=cell*4+dir;
      if(!topology[edge])topology[edge]=rideEdgeClear(point,next)?1:-1;
      if(topology[edge]<0)continue;
      if(Number.isNaN(edges[edge]))edges[edge]=roadStepTime(point,next,spec,traffic);
      const total=cost+edges[edge]+(turnCosts?roadTurnTime(spec,heading,dir):0),nextState=rideCell(next)*5+dir+1;
      if(total>=costs[nextState])continue;
      costs[nextState]=total;previous[nextState]=state;
      pushRoadState(heap,{state:nextState,cost:total,priority:total+heuristic(next)+(++sequence)*1e-10});
    }
  }
  return routes;
}

function roadRoute(from,to,options){
  return roadRoutes(from,[['end',to]],options).get('end');
}

function snapActorToGridLane(actor){
  const {x,y,dx,dy}=actor;
  const heading=dx?Math.sign(dx):Math.sign(dy);
  if(dx){
    const lane=ONE_WAY_ROAD_LANES.find(l=>l.roadCenter!==undefined&&l.axis==='x'&&l.heading===heading&&
      Math.abs(y-l.roadCenter*T)<1.6*T&&x>=l.from*T&&x<=l.to*T);
    if(lane)return {x,y:lane.fixed*T};
  }else if(dy){
    const lane=ONE_WAY_ROAD_LANES.find(l=>l.roadCenter!==undefined&&l.axis==='y'&&l.heading===heading&&
      Math.abs(x-l.roadCenter*T)<1.6*T&&y>=l.from*T&&y<=l.to*T);
    if(lane)return {x:lane.fixed*T,y};
  }
  return {x,y};
}

function nextRoadTurn(actor){
  const {dx,dy,route,at}=actor,heading=roadDirection(dx,dy);
  const snapped=snapActorToGridLane(actor);
  const axis=dx?'x':'y',value=dx?snapped.x:snapped.y,step=dx||dy;
  const target=Math[step>0?'ceil':'floor'](value/RIDE_GRID)*RIDE_GRID;
  const turn={x:snapped.x,y:snapped.y,[axis]:target},distance=Math.abs(value-target);
  const leg=route.legs.find(part=>part.end>at);
  if(!leg||!roadGridPoint(turn)||distance>leg.end-at+1e-6)return null;
  return {turn,at:at+distance,heading};
}

function replanServiceRoad(actor,blockers,dt){
  if(actor.overtake||actor.roadMeeting||!actor.roadGoal||actor.at>=actor.route.length)return false;
  const crossing=nextTrafficZone(actor);
  if(crossing&&actor.at>crossing.entry+.01)return false;
  actor.roadWait=actor.speed<2?(actor.roadWait||0)+dt:0;
  if(t<(actor.nextRoadCheck||0))return false;
  actor.nextRoadCheck=t+2.5;
  const junction=nextRoadTurn(actor);
  if(!junction)return false;
  const {turn,at,heading}=junction;
  if(nearRoadBridge(actor.x,actor.y)||nearRoadBridge(turn.x,turn.y))return false;
  const traffic=blockers.filter(other=>other&&other!==actor);
  const remainder=roadRemainingPoints(actor.route,at);
  const estimated=roadTravelTime(remainder,actor.spec,traffic,heading);
  if(actor.roadWait<1.2&&estimated-roadTravelTime(remainder,actor.spec,[],heading)<2.5)return false;
  const alternative=roadRoute(turn,actor.roadGoal,{spec:actor.spec,traffic,heading});
  if(alternative===undefined)return false;
  const basePoints=[...(alternative?.points||[turn]),...(actor.roadTail||[])];
  const points=alignServicePointsToLane(basePoints,actor.spec,{keepEnd:Boolean(actor.roadTail?.length)});
  const firstStep=points.find(point=>!sameRoadPoint(point,points[0]));
  if(firstStep&&(firstStep.x-points[0].x)*actor.dx+(firstStep.y-points[0].y)*actor.dy<0)return false;
  const revised=roadTravelTime(points,actor.spec,traffic,heading);
  if(estimated-revised<1.25)return false;
  const prefix=[{x:actor.x,y:actor.y}];
  if(Math.abs(actor.x-points[0].x)>=1e-3&&Math.abs(actor.y-points[0].y)>=1e-3){
    prefix.push(actor.dx?{x:points[0].x,y:actor.y}:{x:actor.x,y:points[0].y});
  }
  const route=serviceRoute([...prefix,...points],revised+Math.max(0,at-actor.at)/actor.spec.pace);
  if(!route||!trafficRouteOnPublicRoad(route,true)||traffic.some(other=>trafficOverlaps(trafficPoint(route,0),actor.spec,other)))return false;
  actor.route=route;actor.at=0;actor.roadWait=0;actor.reroutedAt=t;
  trafficPose(actor);
  return true;
}
