const T = 32, GW = 102, GH = 64;
const tileRect = (x, y, w, h) => ({ x: x * T, y: y * T, w: w * T, h: h * T });
const mapPoint = (n, x, y) => ({ n, x: x * T, y: y * T });
const SHOP={x:26.5*T,y:4.5*T},POND=tileRect(14.35,8.55,4.1,3.45);
const POND_EXPANDED=tileRect(14.35,8.55,4.1,3.75),POND_EXPANDED_2=tileRect(14.35,8.55,4.1,4.05);
const SHOPS=[{k:'tap',x:26.5*T,y:4.5*T,n:'Tiệm tạp hóa'},{k:'rest',x:34.5*T,y:4.5*T,n:'Nhà hàng'},{k:'seed',x:42*T,y:4.5*T,n:'Tiệm hạt giống'},{k:'pet',x:26.5*T,y:17.5*T,n:'Tiệm thú nuôi'}];
const HOUSEP={x:4*T,y:12.5*T},WHP=mapPoint('Kho và chuồng',9,12.5),CH={max:6,egg:15};
const DUCK_HUT=tileRect(11.45,9.3,2.66,1.8);
const DUCK_DOOR=mapPoint('Nhà vịt cạnh ao',12.78,11.69);
const CART_HOME={x:16*T,y:6.35*T};
const FARM_WALKS=[
  tileRect(1.7,6.85,17.65,1.05),tileRect(18.3,7,1.25,2),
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
const LAKE={x:3*T,y:21*T,w:13*T,h:8*T},BLD=[[32,1,5,3,'#a64b6b','NHÀ HÀNG'],[39,1,6,3,'#2f7d3a','HẠT GIỐNG'],[31,9,3,3,'#ac7254',null,'townhouse'],[35,9,3,3,'#a8663e','NHÀ ĐẤT'],[39,9,3,3,'#7a5a9a'],[43,9,3,3,'#276f69','GIẢI TRÍ'],[24,14,5,3,'#e8743b','THÚ NUÔI'],[31,14,4,3,'#a64b6b','CÀ PHÊ'],[36,14,5,3,'#3d7ea6','BƯU ĐIỆN'],[42,14,4,3,'#2f7d3a','THUỐC'],[2,8.5,4,3.5,'#c0392b','NHÀ'],[7,8.5,4,3.5,'#8a5a34','KHO & CHUỒNG'],[46.5,1,5,3.65,'#9b624d',null,'villa'],[53,1.4,3.4,3.2,'#58867e',null,'townhouse']];
BLD.push(...NEIGHBOR_HOMES.map(home=>[home.x/T-1.5,9,3,3,home.roof,home.label,home.style]));

const ORCHARD = {...mapPoint('Vườn cây ăn trái', 55, 12), label: 'Vườn ổi', area: tileRect(49, 8, 17, 9)};
const FOREST = {...mapPoint('Rừng tràm', 37, 34), label: 'Rừng tràm', area: tileRect(25, 27, 25, 15)};
const MOUNTAIN_RANGE = {...mapPoint('Dãy núi Mây', 92, 3.5), label: 'Núi Mây', area: tileRect(82, 0, 20, 6)};
const PINE_FOREST = {...mapPoint('Rừng thông', 92, 15), label: 'Rừng thông', area: tileRect(82, 8, 20, 10)};
const DOCK = {...mapPoint('Bến sông', 62, 28), label: 'Bến sông', area: tileRect(53, 24, 7.5, 8)};
const POST = mapPoint('Bưu điện', 38.5, 17.5);
const FLOAT_MARKET = mapPoint('Chợ nổi', 58.2, 28);
const PUMP = mapPoint('Máy bơm nước', 14.75, 8.35);
const TACKLE_SHOP = {...mapPoint('Quầy đồ câu', 58.65, 25.5),k:'tackle'};
const STOREFRONTS = [...SHOPS,REALTY,TACKLE_SHOP];
const TACKLE_HUT = tileRect(57.5, 23.25, 2.3, 1.75);
const COCONUT_ISLE = {...mapPoint('Cù lao Dừa', 76.5, 42.5), label:'Cù lao Dừa', area:tileRect(68, 38, 15, 8)};
const MUD_BANK = {...mapPoint('Bãi Bồi', 68.8, 48), label:'Bãi Bồi', area:tileRect(68, 45, 15, 8)};
const LOTUS = {...mapPoint('Đầm Sen', 77.5, 35.75), label:'Đầm Sen', area:tileRect(71, 27, 12, 11)};
const MEADOW = {...mapPoint('Vườn ven sông', 76, 12.5), label:'Vườn ven sông', area:tileRect(70, 9, 12, 14)};
const EAST_FIELD={...mapPoint('Bờ kênh phía đông',84.3,25.5),label:'Bờ kênh phía đông',area:tileRect(84,21,17,14)};
const SOUTH_LAKE=tileRect(34,55,19,7);
const SOUTH_WETLAND={...mapPoint('Hồ Tràm Nam',43.5,54.4),label:'Hồ Tràm Nam',area:tileRect(28,51,29,13)};
const CANAL_FARM=mapPoint('Ruộng ven kênh cạnh nhà',15.4,6);
const REGIONS = [ORCHARD, FOREST, MOUNTAIN_RANGE, PINE_FOREST, DOCK, COCONUT_ISLE, MUD_BANK, LOTUS, MEADOW,EAST_FIELD,SOUTH_WETLAND];
const RIVER = tileRect(60.5, 22, 7.5, GH-22);
const PIER = tileRect(60, 27, 3, 2);
const BRIDGE = tileRect(59.8, 36, 8.9, 2);
const BOAT_RENTAL = mapPoint('Bến ghe', 59.2, 30.7);
const BOAT_MOOR = {...mapPoint('Phao về bến', 64.6, 31.2), boatOnly:true};
const MARKET_MOOR={...mapPoint('Ghe chợ nổi',64.95,26.55),boatOnly:true,marketOnly:true};
const BOAT_SPOTS = [
  {...mapPoint('Vũng cá lăng', 64.2, 41.75), boatOnly:true, water:RIVER,
    cast:{x:63.25*T,y:43*T}, pool:{loc:10,chep:14,me:13,lang:45,tra:18}},
  {...mapPoint('Luồng cá tra', 65, 51), boatOnly:true, water:RIVER,
    cast:{x:66*T,y:52*T}, pool:{me:14,lang:24,tra:62}},
];
const LOTUS_POND = tileRect(73, 29, 9, 6);
const FLOOD_PLAIN = tileRect(50, 26, 7, 5);
const FLOOD_BYPASS = [tileRect(48, 31, 11, 2), tileRect(57, 28, 2, 4)];
const ROADS = [
  {...tileRect(20, 0, 2, GH), axis:'v'},
  {...tileRect(22, 6, GW-22, 2), axis:'h'},
  {...tileRect(0, 18, GW, 2), axis:'h'},
];
const DELIVERY_LAYBY=tileRect(19.36,9.25,1.12,2.22);
const RIDE_DEPOT_BAY=tileRect(23.62,5.17,.76,1.4);
const COURIER_TURNAROUNDS=[
  tileRect(.2,18.4,.6,1.2),tileRect(GW-.8,18.4,.6,1.2),
  tileRect(20.4,.2,1.2,.6),tileRect(20.4,GH-.8,1.2,.6),
];
const SHIPPER_DRIVEWAYS=[
  RIDE_DEPOT_BAY,...COURIER_TURNAROUNDS,
  tileRect(34.13,6.5,.74,6.25), tileRect(42.13,6.5,.74,6.25),
  tileRect(56.65,18.5,.7,7.25), tileRect(56.65,25.25,2.3,.5),
  tileRect(58.05,25.5,.9,6), tileRect(75.55,18.5,.9,7.35),
  tileRect(75.55,25,10,.85), tileRect(20.5,52.6,24.5,.8),
  tileRect(42.75,52.6,1.5,1.6),
];
const DIRT_PATHS = [
  tileRect(54, 8, 2, 10),
  tileRect(51, 11, 13, 2),
  tileRect(15, 33, 35, 2),
  tileRect(15, 29, 2, 5),
  tileRect(48, 27, 12.5, 2),
  tileRect(48, 28, 2, 6),
  tileRect(54, 20, 2, 8),
  tileRect(57.6, 25, 2, 3),
  tileRect(57.6, 27, 2, 7),
  tileRect(58, 32.5, 1.8, 5.5),
  tileRect(58, 36, 2, 2),
  tileRect(68, 36, 10.5, 2),
  tileRect(68.2, 37, 2.1, 12),
  tileRect(68.4, 41.5, 12.3, 2),
  tileRect(69.1, 23, 1.5, 14),
  tileRect(69.6, 44, 9.7, 1.2),
  tileRect(75.3, 9, 1.4, 14),
  tileRect(75.3, 22, 1.4, 4.2),
  tileRect(75.3, 24.65, 10.2, 1.7),
  tileRect(83, 8, 1.4, 14),
  tileRect(83, 11.5, 18, 1.25),
  tileRect(90, 11.5, 1.25, 6),
  tileRect(90, 16, 11, 1.25),
  tileRect(97, 16, 1.25, 5),
  tileRect(20.3, 52.25, 25, 1.5),
  tileRect(42.75, 52.2, 1.5, 3),
  ...SHIPPER_DRIVEWAYS,
];
const FISHING_SPOTS = [
  {...mapPoint('Hồ lớn', 9.5, 20.6), water:LAKE, pool:{ro:50,tre:28,loc:16,chep:6}},
  {...DOCK, water:RIVER, cast:{x:63.8*T,y:28*T}, pool:{ro:26,tre:26,loc:25,chep:16,lang:7}},
  {...mapPoint('Bãi câu cá linh', 55.5, 31.8), seasonal:true, water:FLOOD_PLAIN, pool:{linh:100}},
  {...mapPoint('Cầu gỗ', 65.6, 37.1), water:RIVER, cast:{x:65.6*T,y:40.3*T}, pool:{loc:23,chep:27,lang:32,tra:18}},
  {...LOTUS, water:LOTUS_POND, pool:{ro:30,tre:20,loc:18,chep:21,me:11}},
  {...MUD_BANK, water:RIVER, cast:{x:66.75*T,y:48.5*T}, pool:{tre:18,loc:19,me:18,lang:24,tra:21}},
  {...SOUTH_WETLAND,water:SOUTH_LAKE,pool:{ro:22,tre:16,loc:24,chep:27,me:11}},
];
const DEST = [
  FARM_GATE, REALTY, ARCADE_HALL, mapPoint('Nhà của bạn', 4, 12.5),
  WHP, DUCK_DOOR, PUMP, ...NEIGHBOR_HOMES, TOWNHOUSE_POINT, VILLA_POINT, ...SHOPS, POST, FISHING_SPOTS[0], ...REGIONS,
  FLOAT_MARKET, TACKLE_SHOP, BOAT_RENTAL, FISHING_SPOTS[2], FISHING_SPOTS[3], ...BOAT_SPOTS, BOAT_MOOR,MARKET_MOOR,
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
for(let c=85;c<101;c+=3){
  for(const r of [21,35,37])if((c+r)%3!==0)TREE_LAYOUT.push([c,r,'palm']);
}
for(let r=9;r<18;r+=2){
  for(let c=82+(r%4===1?0:1);c<102;c+=2){
    const treeCell=tileRect(c,r,1,1);
    if(!DIRT_PATHS.some(path=>treeCell.x<path.x+path.w&&treeCell.x+treeCell.w>path.x&&treeCell.y<path.y+path.h&&treeCell.y+treeCell.h>path.y)){
      TREE_LAYOUT.push([c,r,'pine']);
    }
  }
}

const farmBedAreas=FARM_BEDS.map(farmBedArea);
const TREES=TREE_LAYOUT.filter(([col,row,type])=>{
  const center=(col+.5)*T,base=(row+1)*T-4;
  const radius=type==='palm'?36:22,height=type==='palm'?70:48;
  return !farmBedAreas.some(({x,y,w,h})=>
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
  LAKE, SOUTH_LAKE, LOTUS_POND, TACKLE_HUT, DUCK_HUT,
  tileRect(60.5, 22, 7.5, 5), tileRect(60.5, 29, 7.5, 7),
  tileRect(60.5, 38, 7.5, GH-38), tileRect(63, 27, 5, 2),
  ...BLD.map(([x, y, w, h]) => tileRect(x, y, w, h)),
  ...TREES.map(([c, r]) => ({x:c*T+4,y:r*T+4,w:T-8,h:T-8})),
];

let seed = 7;
const terrainRandom = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const FL = Array.from({length: 850}, () => [terrainRandom() * GW * T, terrainRandom() * GH * T]);

function pc(i) {
  const {x,y,start} = FARM_BEDS.find(bed=>i<bed.end), offset=i-start;
  return [(x + offset % FARM_BED_COLUMNS + .5) * T, (y + Math.floor(offset / FARM_BED_COLUMNS) + .5) * T];
}

const SW=[[19*T+3,0,T-3,GH*T],[22*T,0,T,GH*T],[22*T,5*T,GW*T-22*T,T],[22*T,8*T,GW*T-22*T,T],[0,17*T,GW*T,T],[0,20*T,GW*T,T]];
const LAMPS=[];
for(let y=2;y<GH;y+=5){if(y>=5&&y<=9||y>=17&&y<=21)continue;LAMPS.push([22.3*T,y*T],[19.8*T,y*T])}
for(let x=24;x<GW-1;x+=5)LAMPS.push([x*T,5.9*T],[x*T+2.5*T,8.3*T]);
for(let x=2;x<GW-1;x+=5){if(x>=18&&x<=23)continue;LAMPS.push([x*T,17.9*T],[x*T+2.5*T,20.3*T])}
