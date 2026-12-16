const T = 32, GW = 120, GH = 104;
const tileRect = (x, y, w, h) => ({ x: x * T, y: y * T, w: w * T, h: h * T });
const mapPoint = (n, x, y) => ({ n, x: x * T, y: y * T });
const SHOP={x:26.5*T,y:4.5*T},POND=tileRect(14.35,8.55,4.1,3.45);
const POND_EXPANDED=tileRect(14.35,8.55,4.1,3.75),POND_EXPANDED_2=tileRect(14.35,8.55,4.1,4.05);
const SHOPS=[{k:'tap',x:26.5*T,y:4.5*T,n:'Tiệm tạp hóa'},{k:'rest',x:34.5*T,y:4.5*T,n:'Nhà hàng'},{k:'seed',x:42*T,y:4.5*T,n:'Tiệm hạt giống'},{k:'pet',x:26.5*T,y:17.25*T,n:'Tiệm thú nuôi'}];
const HOUSEP={x:4*T,y:12.5*T},WHP=mapPoint('Kho và chuồng',9,12.5),CH={max:6,egg:15};
const DUCK_HUT=tileRect(11.45,9.3,2.66,1.8);
const DUCK_DOOR=mapPoint('Nhà vịt cạnh ao',12.78,11.69);
const CART_HOME={x:16*T,y:6.35*T};
const FARM_WALKS=[
  tileRect(1.7,6.85,17.65,1.05),tileRect(18.3,7,1.15,2),
  tileRect(6.18,6.55,.64,6.05),tileRect(15.6,6.05,1,.95),
  tileRect(4.2,5.05,.65,2.15),tileRect(9.9,5.05,.65,2.15),tileRect(14.45,7.55,.65,1.15),
  tileRect(3.75,11.97,10.3,.65),tileRect(12.45,11.08,.68,1.35),
];
const FARM_GATE=mapPoint('Cổng nhà vườn',18.3,7.5);
const FARM_GATE_SPAN=tileRect(19,7,0,2);
const FARM_GATE_SOLID={x:FARM_GATE_SPAN.x-4,y:FARM_GATE_SPAN.y,w:8,h:FARM_GATE_SPAN.h};
const FIELD_PARCEL=tileRect(1,13,6.5,4);
const DOGHOUSE=mapPoint('Nhà chó',12.5,6.5);
const REALTY={...mapPoint('Văn phòng nhà đất',36.5,12.55),k:'realty'};
const ARCADE_HALL=mapPoint('Trung tâm giải trí',44.5,12.55);
const TOWN_SERVICES=[
  {...mapPoint('Đồn công an',59.5,4.65),k:'police',sign:'CÔNG AN',roof:'#476b53'},
  {...mapPoint('Shop thời trang',65,4.65),k:'fashion',sign:'THỜI TRANG',roof:'#a35572'},
  {...mapPoint('Ngân hàng',70.5,4.65),k:'bank',sign:'NGÂN HÀNG',roof:'#426685'},
  {...mapPoint('Cửa hàng xe và xưởng',76,4.65),k:'motors',sign:'CỬA HÀNG XE',roof:'#355d69'},
  {...mapPoint('Trường tập lái',81,4.65),k:'drivingSchool',sign:'TRƯỜNG TẬP LÁI',roof:'#636b8b'},
];
const PERSONAL_GARAGE_BAY=tileRect(74.6,4.66,3.1,1.4);
const TOWNHOUSE_POINT=mapPoint('Dãy nhà lầu',32.5,12.55);
const VILLA_POINT=mapPoint('Biệt thự vườn',49,5);
const NEIGHBOR_HOMES=[
  {...mapPoint('Nhà dì Út',24.5,12.6),id:'ut',name:'Dì Út',roof:'#588466',accent:'#b57655',label:'NHÀ DÌ ÚT'},
  {...mapPoint('Nhà chú Bảy',28.5,12.6),id:'bay',name:'Chú Bảy',roof:'#467e94',accent:'#527a81',label:'NHÀ CHÚ BẢY',style:'townhouse'},
];
const FARM_BED_COLUMNS=5;
const FARM_BEDS = [
  {name:'Vườn phía tây', x:2, y:2.2, start:0, end:15},
  {name:'Vườn phía đông', x:7.72, y:2.2, start:15, end:30},
  {name:'Cụm đất phía nam', x:2, y:14, start:30, end:45, upgrade:'field'},
  {name:'Cụm đất mở rộng', x:9, y:14, start:45, end:60, upgrade:'field2'},
  {name:'Ruộng ven kênh cạnh nhà',x:13.4,y:1.7,start:60,end:80,upgrade:'field3'},
  {name:'Ruộng ven kênh phía nam',x:14,y:13.55,start:80,end:95,upgrade:'field4'},
];
const farmBedArea=({x,y,start,end})=>tileRect(x,y,FARM_BED_COLUMNS,Math.ceil((end-start)/FARM_BED_COLUMNS));
const TREE_LAYOUT=[[14,4],[17,2],[17,4],[1,5]];
const LAKE={x:3*T,y:21*T,w:13*T,h:8*T},BLD=[[32,1,5,3,'#a64b6b','NHÀ HÀNG'],[39,1,6,3,'#2f7d3a','HẠT GIỐNG'],[31,9,3,3,'#ac7254',null,'townhouse'],[35,9,3,3,'#a8663e','NHÀ ĐẤT'],[39,9,3,3,'#7a5a9a'],[43,9,3,3,'#276f69','GIẢI TRÍ'],[24,14,5,3,'#e8743b','THÚ NUÔI'],[31,14,4,3,'#a64b6b','CÀ PHÊ'],[36,14,5,3,'#3d7ea6','BƯU ĐIỆN'],[42,14,4,3,'#2f7d3a','THUỐC'],[2,8.5,4,3.5,'#c0392b','NHÀ'],[7,8.5,4,3.5,'#8a5a34','KHO & CHUỒNG'],[46.5,1,5,3.65,'#9b624d',null,'villa'],[53,1.4,3.4,3.2,'#58867e',null,'townhouse'],[72,57,3.2,2.8,'#8a5a34','NHÀ CHÀI','townhouse'],[79,57,3.2,2.8,'#3d7ea6','TRẠM CÁ'],[72,62.5,3.2,2.6,'#a8663e']];
BLD.push(...NEIGHBOR_HOMES.map(home=>[home.x/T-1.5,9,3,3,home.roof,home.label,home.style]));
BLD.push(...TOWN_SERVICES.map(shop=>[shop.x/T-2.25,1,4.5,3.1,shop.roof,shop.sign]));

const ORCHARD = {...mapPoint('Vườn cây ăn trái', 55, 12), label: 'Vườn ổi', area: tileRect(49, 8, 17, 9)};
const FOREST = {...mapPoint('Rừng tràm', 37, 34), label: 'Rừng tràm', area: tileRect(25, 27, 25, 15)};
const MOUNTAIN_RANGE = {...mapPoint('Dãy núi Mây', 96, 3.5), label: 'Núi Mây', area: tileRect(82, 0, GW-82, 6)};
const PINE_FOREST = {...mapPoint('Rừng thông', 96, 15), label: 'Rừng thông', area: tileRect(82, 8, GW-82, 10)};
const MOUNTAIN_GATE = {...mapPoint('Lối lên Núi Mây', 83.55, 9.2), k: 'mountainGate'};
const MOUNTAIN_KIOSK = {...mapPoint('Quầy nước chân núi', 83.55, 12), k: 'mountainKiosk'};
const MOUNTAIN_WORLD = {width: 64*T, height: 64*T};
const MOUNTAIN_ENTRY = mapPoint('Chân núi', 32, 60);
const MOUNTAIN_CABLE_BASE = mapPoint('Trạm cáp chân núi', 34.5, 60);
const MOUNTAIN_TRAILS = [
  tileRect(31, 53, 2, 9), tileRect(31, 53, 16, 2),
  tileRect(45, 41, 2, 14), tileRect(20, 41, 27, 2),
  tileRect(20, 29, 2, 14), tileRect(20, 29, 22, 2),
  tileRect(40, 18, 2, 13), tileRect(14, 18, 28, 2),
  tileRect(14, 8, 2, 12),
];
const SUMMIT_FOREST = tileRect(2, 1, 60, 29);
const SUMMIT_FOREST_PATHS = [
  tileRect(14, 8, 2, 22), tileRect(14, 10, 40, 1.5),
  tileRect(22, 10, 1.5, 9), tileRect(22, 17.5, 31, 1.5),
  tileRect(39, 10, 1.5, 9), tileRect(50, 17.5, 1.5, 10),
  tileRect(14, 25, 38, 1.5), tileRect(32, 18, 1.5, 7),
];
const MOUNTAIN_PATHS = [...MOUNTAIN_TRAILS, ...SUMMIT_FOREST_PATHS];
const MOUNTAIN_STATIONS = [
  {...mapPoint('Trạm cáp treo 1', 49, 46), altitude:27},
  {...mapPoint('Trạm cáp treo 2', 18.5, 34), altitude:50},
  {...mapPoint('Trạm cáp treo 3', 43.5, 22), altitude:73},
];
const MOUNTAIN_WILDLIFE_CLEARINGS=[tileRect(23,4,11,10),tileRect(43,18,11,10)];
const MOUNTAIN_STREAM_POINTS=[[7,1],[9,8],[6,14],[7.5,20],[5,26],[8,32],[5.5,38],[8,44],[5,50],[8,56],[6.5,63]]
  .map(([x,y])=>({x:x*T,y:y*T}));
const MOUNTAIN_STREAM_BANK_WIDTH=22;
const MOUNTAIN_STREAM_SAMPLES=[];
let mountainStreamStart=MOUNTAIN_STREAM_POINTS[0];
for(let i=1;i<MOUNTAIN_STREAM_POINTS.length-1;i++){
  const control=MOUNTAIN_STREAM_POINTS[i],next=MOUNTAIN_STREAM_POINTS[i+1];
  const end={x:(control.x+next.x)/2,y:(control.y+next.y)/2};
  for(let step=1;step<=10;step++){
    const u=step/10,v=1-u;
    MOUNTAIN_STREAM_SAMPLES.push({
      x:v*v*mountainStreamStart.x+2*v*u*control.x+u*u*end.x,
      y:v*v*mountainStreamStart.y+2*v*u*control.y+u*u*end.y,
    });
  }
  mountainStreamStart=end;
}
const mountainStreamEnd=MOUNTAIN_STREAM_POINTS[MOUNTAIN_STREAM_POINTS.length-1];
for(let step=1;step<=10;step++){
  const progress=step/10;
  MOUNTAIN_STREAM_SAMPLES.push({
    x:mountainStreamStart.x+(mountainStreamEnd.x-mountainStreamStart.x)*progress,
    y:mountainStreamStart.y+(mountainStreamEnd.y-mountainStreamStart.y)*progress,
  });
}
const mountainStreamCrossing=y=>{
  let index=1;
  while(index<MOUNTAIN_STREAM_SAMPLES.length-1&&MOUNTAIN_STREAM_SAMPLES[index].y<y)index++;
  const before=MOUNTAIN_STREAM_SAMPLES[index-1],after=MOUNTAIN_STREAM_SAMPLES[index];
  const progress=(y-before.y)/(after.y-before.y);
  return {
    x:before.x+(after.x-before.x)*progress,y,
    angle:Math.atan2(after.y-before.y,after.x-before.x)-Math.PI/2,
  };
};
const MOUNTAIN_STREAM_BRIDGES=[13.5,32,50].map(y=>mountainStreamCrossing(y*T));
function mountainStreamBlocked(x,y,radius=6){
  if(MOUNTAIN_STREAM_BRIDGES.some(bridge=>{
    const dx=x-bridge.x,dy=y-bridge.y,cos=Math.cos(bridge.angle),sin=Math.sin(bridge.angle);
    const across=dx*cos+dy*sin,along=-dx*sin+dy*cos;
    return Math.abs(across)<44+radius&&Math.abs(along)<15+radius;
  }))return false;
  const limit=MOUNTAIN_STREAM_BANK_WIDTH/2+radius,limitSq=limit*limit;
  return MOUNTAIN_STREAM_SAMPLES.some(point=>{
    const dx=x-point.x,dy=y-point.y;
    return dx*dx+dy*dy<limitSq;
  });
}
const mountainNearStream=(x,y,padding)=>
  MOUNTAIN_STREAM_SAMPLES.some(point=>(x-point.x)**2+(y-point.y)**2<padding*padding);
const MOUNTAIN_PONDS=[
  tileRect(9.2,21.2,2.4,1.4),tileRect(53.5,32.2,3,1.6),
  tileRect(9.5,45,2.8,1.6),
];
const mountainNearPond=(x,y,padding=0)=>MOUNTAIN_PONDS.some(pond=>
  x>pond.x-padding&&x<pond.x+pond.w+padding&&y>pond.y-padding&&y<pond.y+pond.h+padding);
const mountainTreeOverlapsArea=(c,r,area,padding=0)=>{
  const x=c*T+16,baseY=(r+1)*T-4;
  return x+31>area.x-padding&&x-31<area.x+area.w+padding&&
    baseY-76<area.y+area.h+padding&&baseY+12>area.y-padding;
};
function mountainTreeOverlapsStream(c,r){
  const x=c*T+16,baseY=(r+1)*T-4;
  const left=x-31-MOUNTAIN_STREAM_BANK_WIDTH/2,right=x+31+MOUNTAIN_STREAM_BANK_WIDTH/2;
  const top=baseY-76-MOUNTAIN_STREAM_BANK_WIDTH/2,bottom=baseY+12+MOUNTAIN_STREAM_BANK_WIDTH/2;
  return MOUNTAIN_STREAM_SAMPLES.some(point=>
    point.x>=left&&point.x<=right&&point.y>=top&&point.y<=bottom);
}
const MOUNTAIN_CLIFFS = [
  tileRect(0, 51.5, 45, 1.5), tileRect(47, 51.5, 17, 1.5),
  tileRect(0, 39.5, 20, 1.5), tileRect(22, 39.5, 42, 1.5),
  tileRect(0, 27.5, 40, 1.5), tileRect(42, 27.5, 22, 1.5),
  tileRect(0, 17, 14, 1.5), tileRect(16, 17, 48, 1.5),
];
const MOUNTAIN_STATION_CLEARINGS=[MOUNTAIN_CABLE_BASE,...MOUNTAIN_STATIONS]
  .map(({x,y})=>({x:x-104,y:y-144,w:208,h:190}));
const MOUNTAIN_TREES = [];
for(let r=1;r<30;r+=2){
  for(let c=2+(r%4===1?0:1);c<62;c+=2){
    const cell=tileRect(c,r,1,1);
    if((c*73+r*151)%11<8&&!MOUNTAIN_PATHS.some(path=>
      cell.x<path.x+path.w&&cell.x+cell.w>path.x&&cell.y<path.y+path.h&&cell.y+cell.h>path.y)&&
      !MOUNTAIN_STATION_CLEARINGS.some(clear=>cell.x<clear.x+clear.w&&cell.x+cell.w>clear.x&&cell.y<clear.y+clear.h&&cell.y+cell.h>clear.y)&&
      !MOUNTAIN_WILDLIFE_CLEARINGS.some(clear=>cell.x<clear.x+clear.w&&cell.x+cell.w>clear.x&&cell.y<clear.y+clear.h&&cell.y+cell.h>clear.y)&&
      !mountainTreeOverlapsStream(c,r)&&!MOUNTAIN_PONDS.some(pond=>mountainTreeOverlapsArea(c,r,pond,14))){
      MOUNTAIN_TREES.push([c,r]);
    }
  }
}
for(let r=31;r<64;r+=2){
  for(let c=1+(r%4===1?0:1);c<63;c+=2){
    const cell=tileRect(c,r,1,1);
    if((c*89+r*137)%13<8&&!MOUNTAIN_PATHS.some(path=>
      cell.x<path.x+path.w&&cell.x+cell.w>path.x&&cell.y<path.y+path.h&&cell.y+cell.h>path.y)&&
      !MOUNTAIN_CLIFFS.some(cliff=>
        cell.x<cliff.x+cliff.w&&cell.x+cell.w>cliff.x&&cell.y<cliff.y+cliff.h&&cell.y+cell.h>cliff.y)&&
      !MOUNTAIN_STATION_CLEARINGS.some(clear=>cell.x<clear.x+clear.w&&cell.x+cell.w>clear.x&&cell.y<clear.y+clear.h&&cell.y+cell.h>clear.y)&&
      !MOUNTAIN_WILDLIFE_CLEARINGS.some(clear=>cell.x<clear.x+clear.w&&cell.x+cell.w>clear.x&&cell.y<clear.y+clear.h&&cell.y+cell.h>clear.y)&&
      !mountainTreeOverlapsStream(c,r)&&!MOUNTAIN_PONDS.some(pond=>mountainTreeOverlapsArea(c,r,pond,14))){
      MOUNTAIN_TREES.push([c,r]);
    }
  }
}
const MOUNTAIN_TREE_SOLIDS=MOUNTAIN_TREES.map(([c,r])=>({x:c*T+4,y:r*T+4,w:T-8,h:T-8}));
const ROAD_SIGNS=[
  {x:19.22*T,y:5.05*T,label:'GIAO LỘ',kind:'warning'},
  {x:81.9*T,y:5.05*T,label:'NÚI MÂY →',kind:'mountain'},
];
const DOCK = {...mapPoint('Bến sông', 62, 28), label: 'Bến sông', area: tileRect(53, 24, 7.5, 8)};
const POST = mapPoint('Bưu điện', 38.5, 17.25);
const FLOAT_MARKET = mapPoint('Chợ nổi', 58.2, 28);
const DOCK_FOOD_STALL=tileRect(54.2,29.3,1.7,1.45);
const DOCK_FOOD_SEAT=tileRect(56.1,29.6,.8,.45);
const DOCK_FOOD_VENDOR=mapPoint('Quầy ăn bến sông',55,30.8);
const SEAFOOD_STALL=tileRect(51.4,23.0,2.2,1.55);
const SEAFOOD_VENDOR=mapPoint('Vựa thủy sản',52.5,24.9);
const PUMP = mapPoint('Máy bơm nước', 14.75, 8.35);
const TACKLE_SHOP = {...mapPoint('Quầy đồ câu', 58.65, 25.5),k:'tackle'};
const STOREFRONTS = [...SHOPS,REALTY,TACKLE_SHOP,...TOWN_SERVICES];
const TACKLE_HUT = tileRect(57.5, 23.25, 2.3, 1.75);
const COCONUT_ISLE = {...mapPoint('Cù lao Dừa', 76.5, 42.5), label:'Cù lao Dừa', area:tileRect(68, 38, 15, 8)};
const MUD_BANK = {...mapPoint('Bãi Bồi', 68.8, 48), label:'Bãi Bồi', area:tileRect(68, 45, 15, 8)};
const PICNIC_GARDEN_PATHS=[tileRect(74.2,44,.7,3.8)];
const PICNIC_GARDEN_AREA=tileRect(73.2,47.5,7.4,2.8);
const PICNIC_GARDEN_TABLES=[tileRect(75,48.2,1.4,.65),tileRect(78,48.2,1.4,.65)];
const PICNIC_GARDEN_MAT=tileRect(76.5,49.2,1.2,.7);
const LOTUS = {...mapPoint('Đầm Sen', 77.5, 35.75), label:'Đầm Sen', area:tileRect(71, 27, 12, 11)};
const MEADOW = {...mapPoint('Vườn ven sông', 76, 12.5), label:'Vườn ven sông', area:tileRect(70, 9, 12, 14)};
const EAST_FIELD={...mapPoint('Bờ kênh phía đông',94,25.5),label:'Bờ kênh phía đông',area:tileRect(84,21,GW-85,14)};
const FISHING_VILLAGE={...mapPoint('Làng chài Đông',78.5,61),label:'Làng chài Đông',area:tileRect(70,55,17,13)};
const MANGO_GROVE={...mapPoint('Vườn xoài',105,44.5),label:'Vườn xoài',area:tileRect(94,38,22,13)};
const EAST_LAGOON=tileRect(94,71,20,11);
const EAST_CREEK=tileRect(66,74,29.5,3.2);
const EAST_BRIDGE=tileRect(88.2,73.5,3.4,4.2);
const EAST_WETLAND={...mapPoint('Hồ Bông Súng',104,76.5),label:'Hồ Bông Súng',area:tileRect(92,67,24,19)};
const SOUTH_RICE_FIELD={...mapPoint('Đồng lúa Nam',41.5,93.5),label:'Đồng lúa Nam',area:tileRect(25,87,33,14)};
const SW_PALM_GROVE={...mapPoint('Rừng dừa Tây Nam',10,51),label:'Rừng dừa Tây Nam',area:tileRect(2,39,16,25)};
const SOUTH_LAKE=tileRect(34,55,19,7);
const SOUTH_WETLAND={...mapPoint('Hồ Tràm Nam',43.5,54.4),label:'Hồ Tràm Nam',area:tileRect(28,51,29,13)};
const SOUTH_LAKE_LOOKOUT=tileRect(53.2,59.2,2.6,1.8);
const SOUTH_LAKE_PATHS=[
  tileRect(29,54,28.2,.75),tileRect(29,54,1.05,9.65),
  tileRect(29,62,28.2,1.05),tileRect(56.15,53.4,1.05,9.65),
  tileRect(55,59.8,1.15,.65),
];
const SOUTH_LAKE_SHELTER=tileRect(30.7,55.45,1.8,1.55);
const SOUTH_LAKE_LIGHTS=[mapPoint('Đèn ven hồ',32.1,58.7),mapPoint('Đèn ven hồ',32.1,61.1),
  mapPoint('Đèn ven hồ',55.2,56.2),mapPoint('Đèn ven hồ',55.2,58.3)];
const PARK={...mapPoint('Công viên',41,74),label:'Công viên',area:tileRect(24,64,34,21)};
const PARK_TREES=[[27,65,'park'],[32,65,'park'],[51,65,'park'],[55,65,'park'],
  [39,65,'park'],[48,65,'park'],[27,71,'park'],[53,71,'park'],
  [29,72,'park'],[53,72,'park'],[27,78,'park'],[53,78,'park'],
  [29,82,'park'],[39,82,'park'],[50,82,'park'],[53,82,'park']];
const PARK_BENCHES=[tileRect(32.6,71.25,1.35,.38),tileRect(49.8,70.45,1.35,.38),
  tileRect(38.65,70.55,1.35,.38),tileRect(51,77,1.35,.38),
  tileRect(34.2,77.9,1.35,.38),tileRect(46,82.6,1.35,.38)];
const PARK_SEATED_VISITORS=[
  {bench:0,shirt:'#d88947',hat:'#e6c75a',skin:'#e7b792'},
  {bench:3,shirt:'#477f7a',hat:'#7191a1',skin:'#bc845d'},
];
const PARK_VISITORS=[
  {route:[[42,68.65],[54.4,68.65],[54.4,74.2],[42,74.2]],pace:28,shirt:'#bc614d',hat:'#d3aa67',skin:'#d6a178'},
  {route:[[28.4,74.2],[39,74.2],[39,79.85],[28.4,79.85]],pace:43,shirt:'#547e9a',hat:'#665342',skin:'#eabf94'},
  {route:[[50,79.85],[42,79.85],[42,75.1],[42,79.85]],pace:26,shirt:'#738d48',hat:'#e0bd79',skin:'#bc845d'},
  {route:[[30,68.65],[39.6,68.65],[39.6,70.1],[30,70.1]],pace:30,shirt:'#996d97',hat:'#8b5a46',skin:'#e7b792'},
].map(visitor=>({...visitor,x:visitor.route[0][0]*T,y:visitor.route[0][1]*T,d:'r',wp:1,walk:0}));
const LAKE_FISHERS=[
  {x:6.2*T,y:20.8*T,d:'d',shirt:'#487f77',hat:'#d5b16b',skin:'#d6a178'},
  {x:13.7*T,y:20.8*T,d:'d',shirt:'#a66a51',hat:'#7d684c',skin:'#eabf94'},
  {x:33.2*T,y:58.2*T,d:'r',shirt:'#8d7449',hat:'#dfbd72',skin:'#bc845d'},
  {x:53.8*T,y:58.2*T,d:'l',shirt:'#426f84',hat:'#d1a462',skin:'#e7b792'},
];
const PARK_FOUNTAIN=tileRect(46.8,70.1,2.35,2.1);
const PARK_FLOWER_BEDS=[tileRect(35,65.3,3.2,.75),tileRect(44,65.3,3.2,.75),
  tileRect(43,81.4,3.1,.75),tileRect(46.5,81.4,3.1,.75)];
const PARK_LIGHTS=[mapPoint('Đèn công viên',29,69.5),mapPoint('Đèn công viên',53,69.5),
  mapPoint('Đèn công viên',29,78),mapPoint('Đèn công viên',53,78)];
const PARK_PICNIC_TABLE=tileRect(35.2,71.3,2.35,.82);
const PARK_BIN=tileRect(26.8,70.5,.4,.55);
const PARK_GYM_AREA=tileRect(43.4,74.95,7.15,3.75);
const PARK_FITNESS_EQUIPMENT=[
  {...tileRect(44.3,76.7,1.6,.45),kind:'pullup'},
  {...tileRect(46.5,76.7,1.25,.75),kind:'bike'},
  {...tileRect(48.1,76.7,1.5,.6),kind:'twister'},
];
const PARK_PLAYGROUND_AREA=tileRect(29.35,74.95,10.3,3.75);
const PARK_PLAYGROUND_EQUIPMENT=[
  {...tileRect(29.85,76.52,2.3,.45),kind:'swings'},
  {...tileRect(32.65,76.45,1.8,.85),kind:'slide'},
  {...tileRect(35.3,76.52,1.9,.55),kind:'seesaw'},
];
const PARK_HOPSCOTCH=mapPoint('Ô nhảy lò cò',38.4,77.78);
const PARK_BADMINTON_COURT=tileRect(30.5,80.8,8,3.8);
const PARK_PATHS=[
  tileRect(41.3,62,1.4,6.7),tileRect(25.3,68,30.4,1.3),
  tileRect(25.3,68,1.3,12.4),tileRect(55,68,1.3,12.4),
  tileRect(41.3,68,1.3,12.4),tileRect(25.3,73.5,30.4,1.3),
  tileRect(25.3,79.2,30.4,1.3),tileRect(22,73.5,4.6,1.3),
  tileRect(34,79.2,1.1,1.6),
];
const CANAL_FARM=mapPoint('Ruộng ven kênh cạnh nhà',15.4,6);
const REGIONS = [ORCHARD, FOREST, MOUNTAIN_RANGE, PINE_FOREST, DOCK, COCONUT_ISLE, MUD_BANK, LOTUS, MEADOW,EAST_FIELD,SOUTH_WETLAND,PARK,FISHING_VILLAGE,MANGO_GROVE,EAST_WETLAND,SOUTH_RICE_FIELD,SW_PALM_GROVE];
const RIVER = tileRect(60.5, 22, 7.5, GH-22);
const CANAL = tileRect(0, 32, 61.5, 3);
const DELTA_CHANNEL_MAIN=tileRect(27.5,43.75,34.5,3.5);
const DELTA_CHANNEL_SOUTH=tileRect(43.5,43.5,3.5,13);
const DELTA_CHANNELS=[DELTA_CHANNEL_MAIN,DELTA_CHANNEL_SOUTH];
const BOAT_WATERWAYS=[CANAL,RIVER,...DELTA_CHANNELS,SOUTH_LAKE,EAST_CREEK,EAST_LAGOON];
const PIER = tileRect(60, 27, 3, 2);
const BRIDGE = tileRect(59.8, 36, 8.9, 2);
const SOUTH_BRIDGE = tileRect(59.8, 52, 8.9, 2);
const SOUTH_RICE_BRIDGE = tileRect(59.8, 94, 8.9, 2);
const DELTA_BRIDGE=tileRect(
  DELTA_CHANNEL_SOUTH.x/T+DELTA_CHANNEL_SOUTH.w/(2*T)-SOUTH_BRIDGE.w/(2*T),
  SOUTH_BRIDGE.y/T,SOUTH_BRIDGE.w/T,SOUTH_BRIDGE.h/T);
const RIVER_BRIDGES=[BRIDGE,SOUTH_BRIDGE,SOUTH_RICE_BRIDGE];
const DELTA_BRIDGES=[DELTA_BRIDGE];
const CANAL_BRIDGE = tileRect(19.15, 31.5, 3.7, 4);
const OVERWORLD_BRIDGE_DECKS=new Map([...RIVER_BRIDGES,...DELTA_BRIDGES,CANAL_BRIDGE,EAST_BRIDGE].map(bridge=>{
  const vertical=bridge===CANAL_BRIDGE||bridge===EAST_BRIDGE;
  return [bridge,{x:bridge.x+bridge.w/2,y:bridge.y+bridge.h/2,dx:vertical?0:1,dy:vertical?1:0,
    span:vertical?bridge.h:bridge.w,width:vertical?bridge.w:bridge.h,wooden:bridge===BRIDGE}];
}));
const MOUNTAIN_BRIDGE_DECKS=MOUNTAIN_STREAM_BRIDGES.map(({x,y,angle})=>({
  x,y,dx:Math.cos(angle),dy:Math.sin(angle),span:88,width:30,wooden:true,
}));
const BOAT_BRIDGE_CHANNELS=[
  ...RIVER_BRIDGES.map(bridge=>[bridge,RIVER]),
  [CANAL_BRIDGE,CANAL],[DELTA_BRIDGE,DELTA_CHANNEL_SOUTH],[EAST_BRIDGE,EAST_CREEK],
].map(([bridge,water])=>{
  const deck=OVERWORLD_BRIDGE_DECKS.get(bridge);
  const {x,y,dx,span,width}=deck;
  const center=dx?water.x+water.w/2:water.y+water.h/2;
  const piers=[-.29,.29].map(fraction=>({
    x:x+span*fraction*dx+width*.28*(1-dx),y:y+span*fraction*(1-dx)+width*.28*dx,
    hx:deck.wooden?3:6,hy:deck.wooden?3:6,
  }));
  deck.piers=piers;
  return {deck,axis:dx?'y':'x',along:dx?y:x,center,piers};
});

function nearRoadBridge(x,y){
  for(const bridge of OVERWORLD_BRIDGE_DECKS.keys()){
    const vertical=bridge===CANAL_BRIDGE||bridge===EAST_BRIDGE;
    const endMargin=2*T;
    if(x>=bridge.x-(vertical?0:endMargin)&&x<=bridge.x+bridge.w+(vertical?0:endMargin)&&
      y>=bridge.y-(vertical?endMargin:0)&&y<=bridge.y+bridge.h+(vertical?endMargin:0))return true;
  }
  return false;
}
const BOAT_RENTAL = mapPoint('Bến ghe', 59.2, 30.7);
const BOAT_MOOR = {...mapPoint('Phao về bến', 64.6, 31.2), boatOnly:true};
const MARKET_MOOR={...mapPoint('Ghe chợ nổi',64.95,26.55),boatOnly:true,marketOnly:true};
const BOAT_SPOTS = [
  {...mapPoint('Vũng cá lăng', 64.2, 41.75), boatOnly:true, water:RIVER,
    cast:{x:63.25*T,y:43*T}, pool:{loc:10,chep:14,me:13,lang:45,tra:18}},
  {...mapPoint('Luồng cá tra', 65, 51), boatOnly:true, water:RIVER,
    cast:{x:66*T,y:52*T}, pool:{me:14,lang:24,tra:62}},
  {...mapPoint('Ngã ba kênh',55,45.5),boatOnly:true,water:DELTA_CHANNEL_MAIN,
    cast:{x:56*T,y:45.5*T},pool:{ro:25,tre:15,loc:25,chep:20,tra:15}},
  {...mapPoint('Hồ Bông Súng',102,76.5),boatOnly:true,water:EAST_LAGOON,
    cast:{x:105*T,y:76.5*T},pool:{ro:18,loc:24,chep:26,me:16,tra:16}},
];
const LOTUS_POND = tileRect(73, 29, 9, 6);
const FLOOD_BYPASS = [tileRect(48, 31, 11, 2), tileRect(57, 28, 2, 4)];
const FOUR_LANE_LARGE_OFFSET = 0.45;
const FOUR_LANE_SMALL_OFFSET = 1.30;
const TRAM_EAST_ROAD={...tileRect(68.2,52.25,GW-68.2,1.8),axis:'h'};
const ROADS = [
  {...tileRect(19.375, 0, 3.25, GH), axis:'v', median:true, fourLane:true, center:21},
  {...tileRect(22.625, 5.375, GW-22.625, 3.25), axis:'h', fourLane:true, center:7},
  {...tileRect(0, 17.375, GW, 3.25), axis:'h', fourLane:true, center:19},
  TRAM_EAST_ROAD,
  {...tileRect(89,54,1.8,GH-54),axis:'v'},
  {...tileRect(72,69,17,1.8),axis:'h'},
];
const FREIGHT_ROADS = [];
// The elevated deck is intentionally disabled until a clear right-of-way
// is reserved; a ramp must never cross a building or residential plot.
const FREIGHT_OVERPASSES = [];
const ONE_WAY_ROAD_LANES=[
  {axis:'y',fixed:20.5,from:.5,to:GH-.5,heading:1,roadCenter:21},
  {axis:'y',fixed:21.5,from:.5,to:GH-.5,heading:-1,roadCenter:21},
  {axis:'x',fixed:6.5,from:20.5,to:GW-.5,heading:-1,roadCenter:7},
  {axis:'x',fixed:7.5,from:20.5,to:GW-.5,heading:1,roadCenter:7},
  {axis:'x',fixed:18.5,from:.5,to:GW-.5,heading:-1,roadCenter:19},
  {axis:'x',fixed:19.5,from:.5,to:GW-.5,heading:1,roadCenter:19},
  {axis:'x',fixed:52.5,from:22,to:GW-.5,heading:-1},
  {axis:'x',fixed:53.5,from:22,to:GW-.5,heading:1},
];
const DELIVERY_LAYBY=tileRect(22.6,9.4,.42,2.15);
const RIDE_DEPOT_BAY=tileRect(23.62,4.75,.76,1.85);
const COURIER_TURNAROUNDS=[
  tileRect(.2,17.45,.6,3.1),tileRect(GW-.8,17.45,.6,3.1),tileRect(GW-.8,5.45,.6,3.1),
  tileRect(19.45,.2,3.1,.6),tileRect(19.45,GH-.8,3.1,.6),
  tileRect(GW-.8,52.4,.6,1.2),
];
const DELIVERY_ACCESS=tileRect(19.45,9.48,3.25,2.15);
const SOUTH_LAKE_SERVICE_ROAD=tileRect(20.5,52.2,48.5,1.6);
const SHIPPER_DRIVEWAYS=[
  RIDE_DEPOT_BAY,DELIVERY_LAYBY,...COURIER_TURNAROUNDS,
  tileRect(34.13,5.45,.74,7.3), tileRect(42.13,5.45,.74,7.3),
  tileRect(56.65,17.45,.7,8.3), tileRect(56.65,25.25,2.3,.5),
  tileRect(58.05,25.5,.9,6), tileRect(75.55,17.45,.9,8.4),
  tileRect(75.55,25,10,.85), SOUTH_LAKE_SERVICE_ROAD,
  tileRect(42.75,52.6,1.5,1.6),tileRect(68.2,37,2.1,17.5),
];
const DIRT_PATHS = [
  tileRect(54, 8, 2, 10),
  tileRect(51, 11, 13, 2),
  tileRect(15, 33, 35, 2),
  tileRect(15, 29, 2, 5),
  tileRect(48, 27, 12.5, 2),
  tileRect(48, 28, 2, 6),
  tileRect(54, 20, 2, 8),
  tileRect(51.4, 24.3, 2.8, 1.3),
  tileRect(57.6, 25, 2, 3),
  tileRect(57.6, 27, 2, 7),
  tileRect(58, 32.5, 1.8, 5.5),
  tileRect(58, 36, 2, 2),
  tileRect(68, 36, 10.5, 2),
  tileRect(68.2, 37, 2.1, 17.5),
  tileRect(68.4, 41.5, 12.3, 2),
  tileRect(69.1, 23, 1.5, 14),
  tileRect(69.6, 44, 9.7, 1.2),
  ...PICNIC_GARDEN_PATHS,
  tileRect(75.3, 9, 1.4, 14),
  tileRect(75.3, 22, 1.4, 4.2),
  tileRect(75.3, 24.65, 10.2, 1.7),
  tileRect(83, 8, 1.4, 14),
  tileRect(83, 11.5, 35, 1.25),
  tileRect(90, 11.5, 1.25, 6),
  tileRect(90, 16, 26, 1.25),
  tileRect(97, 16, 1.25, 5),
  tileRect(76, 54, 1.5, 15),
  tileRect(72.5, 60.6, 16.5, 1.4),
  tileRect(96, 40, 1.5, 12.25),
  tileRect(96, 44, 18, 1.4),
  tileRect(90.8, 68.5, 16, 1.4),
  tileRect(90.8, 77.4, 3.2, 1.5),
  tileRect(22, 87.5, 36, 1.3),
  tileRect(22, 94, 36, 1.3),
  tileRect(57.5, 94, 2.4, 1.3),
  tileRect(68.4, 94, 4, 1.3),
  tileRect(41.3, 85, 1.4, 15),
  tileRect(6, 48, 14, 1.5),
  tileRect(8, 41, 1.5, 20),
  tileRect(20.3, 52.25, 39.5, 1.5),
  ...SOUTH_LAKE_PATHS,
  tileRect(42.75, 52.2, 1.5, 3),
  ...PARK_PATHS,
  ...SHIPPER_DRIVEWAYS,
];
const FISHING_SPOTS = [
  {...mapPoint('Hồ lớn', 9.5, 20.82), water:LAKE, pool:{ro:50,tre:28,loc:16,chep:6}},
  {...DOCK, water:RIVER, cast:{x:63.8*T,y:28*T}, pool:{ro:26,tre:26,loc:25,chep:16,lang:7}},
  {...mapPoint('Cầu gỗ', 65.6, 37.1), water:RIVER, cast:{x:65.6*T,y:40.3*T}, pool:{loc:23,chep:27,lang:32,tra:18}},
  {...LOTUS, water:LOTUS_POND, pool:{ro:30,tre:20,loc:18,chep:21,me:11}},
  {...MUD_BANK, water:RIVER, cast:{x:66.75*T,y:48.5*T}, pool:{tre:18,loc:19,me:18,lang:24,tra:21}},
  {...SOUTH_WETLAND,water:SOUTH_LAKE,pool:{ro:22,tre:16,loc:24,chep:27,me:11}},
  {...mapPoint('Bờ Hồ Bông Súng',92.8,77.8),water:EAST_CREEK,cast:{x:92.8*T,y:75.6*T},pool:{ro:24,tre:18,loc:22,chep:22,me:14}},
];
const DEST = [
  FARM_GATE, REALTY, ARCADE_HALL, mapPoint('Nhà của bạn', 4, 12.5),
  WHP, DUCK_DOOR, PUMP, ...NEIGHBOR_HOMES, TOWNHOUSE_POINT, VILLA_POINT, ...SHOPS, POST, FISHING_SPOTS[0], ...REGIONS,
  MOUNTAIN_GATE, MOUNTAIN_KIOSK, FLOAT_MARKET, TACKLE_SHOP, SEAFOOD_VENDOR, DOCK_FOOD_VENDOR, BOAT_RENTAL, FISHING_SPOTS[2], FISHING_SPOTS[6], ...BOAT_SPOTS, BOAT_MOOR,MARKET_MOOR,
  ...TOWN_SERVICES,
];

for (let c = 0; c < 48; c++) {
  for (let r = 0; r < 32; r++) {
    const street = c === 20 || c === 21 || c === 22 || (c === 19 && r > 13) ||
      (c >= 22 && r >= 5 && r <= 8) || (r >= 17 && r <= 20);
    const farm = c >= 1 && c <= 19 && r >= 1 && r <= 13;
    const parcel = c <= 7 && r >= 14 && r <= 16;
    const town = c >= 22 && r <= 17;
    const lake = c >= 3 && c <= 16 && r >= 20 && r <= 30;
    const forest = c >= 25 && r >= 27;
    if (!street && !farm && !parcel && !lake && !forest &&
        (c === 0 || r === 0 || (!town && (c * 73 + r * 151) % 17 < 2))) {
      TREE_LAYOUT.push([c, r]);
    }
  }
}

for (let c = 50; c <= 64; c += 2) {
  if (c === 54) continue;
  for (const r of [9, 14, 16]) TREE_LAYOUT.push([c, r, 'guava']);
}
for (let c = 25; c < 50; c++) {
  for (let r = 27; r < 42; r++) {
    if (r === 33 || r === 34 || (c >= 48 && r < 35)) continue;
    if ((c * 73 + r * 151) % 11 < 5) TREE_LAYOUT.push([c, r, 'melaleuca']);
  }
}
for(let c=71;c<83;c+=2){
  for(const r of [39,40,44,46,50]){
    if((c*5+r*3)%7<5)TREE_LAYOUT.push([c,r,'palm']);
  }
  for(const r of [10,12,15,16,21,23]){
    if(c!==75&&(c+r)%3!==0)TREE_LAYOUT.push([c,r,'orchard']);
  }
}
for(let c=30;c<=55;c+=3)for(const r of [51,61,63]){
  if((r===51&&(c===42||c===45))||(r===61&&c>=34&&c<53))continue;
  TREE_LAYOUT.push([c,r,'melaleuca']);
}
for(let c=85;c<GW-1;c+=3){
  for(const r of [21,35,37])if((c+r)%3!==0)TREE_LAYOUT.push([c,r,'palm']);
}
for(let r=9;r<18;r+=2){
  for(let c=82+(r%4===1?0:1);c<GW;c+=2){
    const treeCell=tileRect(c,r,1,1);
    if(!DIRT_PATHS.some(path=>treeCell.x<path.x+path.w&&treeCell.x+treeCell.w>path.x&&treeCell.y<path.y+path.h&&treeCell.y+treeCell.h>path.y)){
      TREE_LAYOUT.push([c,r,'pine']);
    }
  }
}
for(let c=93;c<116;c+=3){
  if(Math.abs(c-96.5)<1.5)continue;
  for(const r of [39,42,47,50])TREE_LAYOUT.push([c,r,'orchard']);
}
for(let c=3;c<=16;c+=3){
  if(Math.abs(c-8.5)<1.5)continue;
  for(let r=40;r<=63;r+=4){
    if(Math.abs(r-48.5)<1.5)continue;
    TREE_LAYOUT.push([c,r,'palm']);
  }
}
for(let c=94;c<=114;c+=4){
  TREE_LAYOUT.push([c,66,'melaleuca'],[c,84,'palm']);
}
for(let c=26;c<=56;c+=6){
  TREE_LAYOUT.push([c,101,'palm']);
}

const farmBedAreas=FARM_BEDS.map(farmBedArea);
const TREES=TREE_LAYOUT.filter(([col,row,type])=>{
  const center=(col+.5)*T,base=(row+1)*T-4;
  const radius=type==='palm'?36:22,height=type==='palm'?70:48;
  const overlapsCanal=center+radius>CANAL.x&&center-radius<CANAL.x+CANAL.w&&
    base+6>CANAL.y&&base-height<CANAL.y+CANAL.h;
  const overlapsDeltaChannel=DELTA_CHANNELS.some(({x,y,w,h})=>
    center+radius>x&&center-radius<x+w&&base+6>y&&base-height<y+h);
  const overlapsEastWater=[EAST_CREEK,EAST_LAGOON].some(({x,y,w,h})=>
    center+radius>x&&center-radius<x+w&&base+6>y&&base-height<y+h);
  const overlapsRoad=ROADS.some(({x,y,w,h})=>
    center+radius>x&&center-radius<x+w&&base+6>y&&base-height<y+h);
  const overlapsFreightRoad=FREIGHT_ROADS.some(({x,y,w,h})=>
    center+radius>x&&center-radius<x+w&&base+6>y&&base-height<y+h);
  const overlapsLakePath=SOUTH_LAKE_PATHS.some(({x,y,w,h})=>
    center+radius>x&&center-radius<x+w&&base+6>y&&base-height<y+h);
  const overlapsParkPath=PARK_PATHS.some(({x,y,w,h})=>
    center+radius>x&&center-radius<x+w&&base+6>y&&base-height<y+h);
  return !overlapsCanal&&!overlapsDeltaChannel&&!overlapsEastWater&&!overlapsRoad&&!overlapsFreightRoad&&!overlapsLakePath&&!overlapsParkPath&&!farmBedAreas.some(({x,y,w,h})=>
    center+radius>x&&center-radius<x+w&&base+6>y&&base-height<y+h);
});

const FARM_FENCE_COMMON = [[1,1,19,1],[19,1,19,7],[19,9,19,13]];
const FULL_FARM_FENCE=[...FARM_FENCE_COMMON.slice(0,2),[19,9,19,17],[1,1,1,17],[1,17,19,17]];
const CANAL_NORTH_FENCE=[[13.12,1,13.12,5.8],[13.12,5.8,14.7,5.8],[16.1,5.8,19,5.8]];
const CANAL_SOUTH_FENCE=[[13.9,13.32,15.85,13.32],[17.15,13.32,19,13.32]];
const FARM_FENCES = [
  [...FARM_FENCE_COMMON,[1,1,1,13],[1,13,19,13]],
  [...FARM_FENCE_COMMON,[1,1,1,17],[1,17,7.5,17],[7.5,13,7.5,17],[7.5,13,19,13]],
  FULL_FARM_FENCE,
  [...FULL_FARM_FENCE,...CANAL_NORTH_FENCE],
  [...FULL_FARM_FENCE,...CANAL_NORTH_FENCE,...CANAL_SOUTH_FENCE],
].map(outline=>outline.map(([x1,y1,x2,y2])=>({
  x1:x1*T,y1:y1*T,x2:x2*T,y2:y2*T,
  solid:x1===x2?{x:x1*T-4,y:y1*T,w:8,h:(y2-y1)*T}:{x:x1*T,y:y1*T-4,w:(x2-x1)*T,h:8},
})));
const SOLID = [
  tileRect(24, 1, 5, 3),
  LAKE, SOUTH_LAKE, LOTUS_POND, TACKLE_HUT, DUCK_HUT, SEAFOOD_STALL,
  EAST_LAGOON, tileRect(67.5,74,20.7,3.2), tileRect(91.6,74,2.4,3.2),
  DELTA_CHANNEL_MAIN,
  tileRect(43.5,43.5,3.5,8.5),tileRect(43.5,54,3.5,2.5),
  tileRect(0, 32, 19.15, 3), tileRect(22.85, 32, 37.65, 3),
  tileRect(60.5, 22, 7.5, 5), tileRect(60.5, 29, 7.5, 7),
  tileRect(60.5, 38, 7.5, SOUTH_BRIDGE.y/T-38),
  tileRect(60.5, (SOUTH_BRIDGE.y+SOUTH_BRIDGE.h)/T, 7.5, SOUTH_RICE_BRIDGE.y/T-(SOUTH_BRIDGE.y+SOUTH_BRIDGE.h)/T),
  tileRect(60.5, (SOUTH_RICE_BRIDGE.y+SOUTH_RICE_BRIDGE.h)/T, 7.5,
    GH-(SOUTH_RICE_BRIDGE.y+SOUTH_RICE_BRIDGE.h)/T),
  tileRect(63, 27, 5, 2),
  DOCK_FOOD_STALL,DOCK_FOOD_SEAT,...PICNIC_GARDEN_TABLES,
  SOUTH_LAKE_SHELTER,...SOUTH_LAKE_LIGHTS.map(({x,y})=>tileRect(x/T-.12,y/T-.12,.24,.35)),
  PARK_FOUNTAIN,...PARK_BENCHES,
  ...PARK_FLOWER_BEDS,PARK_PICNIC_TABLE,PARK_BIN,...PARK_FITNESS_EQUIPMENT,...PARK_PLAYGROUND_EQUIPMENT,
  ...PARK_LIGHTS.map(({x,y})=>tileRect(x/T-.12,y/T-.12,.24,.35)),
  ...PARK_TREES.map(([c,r])=>({x:c*T+4,y:r*T+4,w:T-8,h:T-8})),
  ...BLD.map(([x, y, w, h]) => tileRect(x, y, w, h)),
  ...TREES.map(([c, r]) => ({x:c*T+4,y:r*T+4,w:T-8,h:T-8})),
];

let seed = 7;
const terrainRandom = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const FL = Array.from({length: 1200}, () => [terrainRandom() * GW * T, terrainRandom() * GH * T]);

function pc(i) {
  const {x,y,start} = FARM_BEDS.find(bed=>i<bed.end), offset=i-start;
  return [(x + offset % FARM_BED_COLUMNS + .5) * T, (y + Math.floor(offset / FARM_BED_COLUMNS) + .5) * T];
}

const SW=[[19*T+3,0,.375*T-3,GH*T],[22.625*T,0,.375*T,GH*T],[22.625*T,4.65*T,GW*T-22.625*T,.725*T],[22.625*T,8.625*T,GW*T-22.625*T,.375*T],[0,17*T,GW*T,.375*T],[0,20.625*T,GW*T,.375*T]];
const LAMPS=[];
for(let y=2;y<GH;y+=5){if(y>=4&&y<=9||y>=17&&y<=21)continue;LAMPS.push([22.8*T,y*T],[19.22*T,y*T])}
for(let x=24;x<GW-1;x+=5){if(x!==24)LAMPS.push([x*T,5.22*T]);LAMPS.push([x*T+2.5*T,8.8*T])}
for(let x=2;x<GW-1;x+=5){if(x>=18&&x<=23)continue;LAMPS.push([x*T,17.22*T],[x*T+2.5*T,20.8*T])}
