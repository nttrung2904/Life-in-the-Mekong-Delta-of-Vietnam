const VEHICLE_CLASSES={cart:'Xe kéo',bicycle:'Xe đạp',motorbike:'Mô tô',car:'Ô tô',truck:'Xe tải'};
const PERSONAL_VEHICLES=[
  {id:'woodcart',kind:'cart',name:'Xe kéo gỗ hai bánh',price:45,color:'#a67747',pace:118},
  {id:'steelcart',kind:'cart',name:'Xe kéo khung thép',price:95,color:'#548987',pace:126},
  {id:'farmcart',kind:'cart',name:'Xe kéo nông sản thùng rộng',price:155,color:'#b46e48',pace:135},
  {id:'townbike',kind:'bicycle',name:'Xe đạp phố giỏ mây',price:90,color:'#6ca193',pace:132},
  {id:'mountainbike',kind:'bicycle',name:'Xe đạp địa hình',price:170,color:'#4c75a0',pace:158},
  {id:'roadbike',kind:'bicycle',name:'Xe đạp đường trường',price:245,color:'#d8af57',pace:176},
  {id:'scooter',kind:'motorbike',name:'Xe tay ga 110',price:270,color:'#ece3cb',pace:190},
  {id:'manualmoto',kind:'motorbike',name:'Xe số 125',price:340,color:'#526ba6',pace:216},
  {id:'touring',kind:'motorbike',name:'Mô tô đường trường 300',price:540,color:'#a75444',pace:246},
  {id:'hatchback',kind:'car',name:'Ô tô hatchback',price:640,color:'#69ac80',pace:218},
  {id:'sedan',kind:'car',name:'Ô tô sedan',price:875,color:'#50759c',pace:249,length:22},
  {id:'wagon',kind:'car',name:'Ô tô gầm cao',price:1120,color:'#d69b5e',pace:242,length:24},
  {id:'flatbed',kind:'truck',name:'Xe tải nhẹ thùng lửng',price:1020,color:'#51837b',pace:169,length:25,bed:'flat'},
  {id:'boxtruck',kind:'truck',name:'Xe tải thùng kín',price:1420,color:'#cc954a',pace:188,length:29},
  {id:'heavytruck',kind:'truck',name:'Xe tải thùng dài',price:1890,color:'#4b708f',pace:184,length:33},
];
const WORKSHOP_SERVICES=[
  {name:'Rửa xe',field:'clean',min:0,gain:100,price:8},
  {name:'Bảo dưỡng định kỳ',field:'condition',min:30,gain:30,price:24},
  {name:'Sửa chữa',field:'condition',min:0,gain:100,price:60},
];
let motorTab='catalog',motorClass='cart',workshopVehicle=null,personalRide=null,drivingExam=null;

function loadPersonalGarage(raw){
  const bounded=(value,fallback,min=0)=>Number.isFinite(value)?Math.min(100,Math.max(min,value)):fallback;
  const owned={};
  for(const {id} of PERSONAL_VEHICLES){
    const state=raw?.owned?.[id];
    if(state)owned[id]={condition:bounded(state.condition,100,15),clean:bounded(state.clean,100)};
  }
  const theory={},licenses={};
  for(const kind of Object.keys(VEHICLE_CLASSES)){
    const score=raw?.theory?.[kind],practice=raw?.licenses?.[kind];
    if(Number.isInteger(score)&&score>=4&&score<=5)theory[kind]=score;
    if(theory[kind]&&Number.isInteger(practice)&&practice>=80&&practice<=100)licenses[kind]=practice;
  }
  const cart=licenses.cart&&owned[raw?.cart]&&PERSONAL_VEHICLES.find(model=>model.id===raw.cart&&model.kind==='cart');
  return {owned,theory,licenses,cart:cart?.id??null};
}

function equippedFarmCart(){
  return PERSONAL_VEHICLES.find(model=>model.id===S.garage.cart);
}

function wearPersonalVehicle(model,distance){
  const state=S.garage.owned[model.id];
  state.condition=Math.max(15,state.condition-distance/280);
  state.clean=Math.max(0,state.clean-distance/(rain>0?80:180));
}

function motorTabs(list,choices,active,select){
  const tabs=document.createElement('div');tabs.className='warehouse-tabs';
  for(const [id,label] of Object.entries(choices)){
    const button=document.createElement('button');button.type='button';
    button.className='b'+(id===active?' on':'');button.textContent=label;
    button.setAttribute('aria-pressed',String(id===active));
    button.onclick=()=>{select(id);renderTown()};
    tabs.append(button);
  }
  list.append(tabs);
}

function renderMotorShop(list){
  motorTabs(list,{catalog:'Xe đang bán',garage:'Xe của bạn',workshop:'Xưởng dịch vụ'},motorTab,id=>motorTab=id);
  if(motorTab==='catalog'){
    motorTabs(list,VEHICLE_CLASSES,motorClass,id=>motorClass=id);
    for(const model of PERSONAL_VEHICLES.filter(model=>model.kind===motorClass)){
      const detail=model.kind==='cart'?'Tốc độ khi kéo '+model.pace+' · Dùng ở trang trại':
        'Tốc độ tối đa '+model.pace+' · '+VEHICLE_CLASSES[model.kind];
      purchaseRow(list,'town',{name:model.name,detail:detail+' · '+model.price+'đ',price:model.price,
        available:()=>!S.garage.owned[model.id],owned:()=>Boolean(S.garage.owned[model.id]),ownedLabel:'Đã mua',
        give:()=>{S.garage.owned[model.id]={condition:100,clean:100}},
        thanks:'Xe đã được cất trong gara. Hãy ghé trường tập lái để thi bằng hạng '+VEHICLE_CLASSES[model.kind]+'.'});
    }
    return;
  }
  const owned=PERSONAL_VEHICLES.filter(model=>S.garage.owned[model.id]);
  if(!owned.length){list.append('Bạn chưa mua xe.');return}
  if(motorTab==='workshop')return renderMotorWorkshop(list,owned);
  for(const model of owned){
    const hasLicense=Boolean(S.garage.licenses[model.kind]),equipped=S.garage.cart===model.id;
    row(list,model.name,hasLicense?'Đã có bằng '+VEHICLE_CLASSES[model.kind]:'Hãy thi tại trường tập lái',
      !hasLicense?'Chưa có bằng':equipped?'Đang dùng':model.kind==='cart'?'Dùng xe kéo này':'Lấy xe ở bãi',
      !hasLicense||equipped,()=>takePersonalVehicle(model));
  }
}

function renderMotorWorkshop(list,owned){
  if(!owned.some(model=>model.id===workshopVehicle))workshopVehicle=owned[0].id;
  const selector=document.createElement('select');
  selector.className='motor-selector';
  selector.className='motor-selector';
  selector.setAttribute('aria-label','Chọn xe cần chăm sóc');
  selector.replaceChildren(...owned.map(model=>new Option(model.name,model.id)));
  selector.value=workshopVehicle;selector.onchange=()=>{workshopVehicle=selector.value;renderTown()};
  list.append(selector);
  const model=owned.find(model=>model.id===workshopVehicle),state=S.garage.owned[model.id];
  for(const service of WORKSHOP_SERVICES){
    const {name,field,min,gain,price}=service;
    const current=state[field],cost=Math.ceil(price*(model.price>=1000?1.6:1));
    const needed=current<99.95&&current>=min;
    purchaseRow(list,'town',{name,price:cost,
      detail:(field==='clean'?'Độ sạch ':'Tình trạng ')+Math.floor(current)+'% · '+cost+'đ',
      available:()=>needed,unavailableLabel:current<min?'Cần sửa chữa':'Xe còn tốt',
      give:()=>{state[field]=Math.min(100,state[field]+gain)},
      thanks:name+' xong. Xe đã sẵn sàng ở gara.'});
  }
}

function personalVehiclePoint(model,x,y,dx=1,dy=0){
  const template=model.kind==='truck'?DELIVERY_TRUCK_SPEC:VEHICLE_SPECS[model.kind];
  return {model,kind:model.kind,x,y,dx,dy,c:model.color,spec:{...template,length:model.length??template.length},
    speed:0,travel:0,turn:0,braking:false,personal:true};
}

function inVehicleRect(x,y,rect,pad=0){
  return x>=rect.x+pad&&x<=rect.x+rect.w-pad&&y>=rect.y+pad&&y<=rect.y+rect.h-pad;
}

function takePersonalVehicle(model){
  if(!atService('motors')||!S.garage.owned[model.id]||!S.garage.licenses[model.kind])return;
  if(model.kind==='cart'){
    S.garage.cart=model.id;renderTown();save();
    say('Đã đổi xe kéo ở trang trại. Đến cạnh xe và bấm E để móc.');
    return;
  }
  const x=76.15*T,y=5.32*T;
  const vehicle=personalVehiclePoint(model,x,y);
  if(!serviceVehicleClear(vehicle,vehicle.spec)){say('Bãi đang có xe. Bạn hãy đợi lối nhận xe trống.');return}
  closeShop();leave();
  P.x=x;P.y=y;pull=false;P.m=0;personalRide=vehicle;
  tg=target();hud();save();
  say('Dùng WASD hoặc phím mũi tên để lái. Bấm E ở gần lề để xuống và gửi xe về gara.');
}

const FARM_DRIVE_AREAS=[...FARM_WALKS,tileRect(18.2,6.85,1.5,2.15)];

function personalFarmDrive(x,y){
  return FARM_DRIVE_AREAS.some(r=>inVehicleRect(x,y,r,-2));
}

function personalDriveAllowed(vehicle,x,y,dx,dy){
  if(blockedOutside(x,y))return false;
  if(inVehicleRect(x,y,PERSONAL_GARAGE_BAY,3))return true;
  if(personalFarmDrive(x,y))return true;
  if(!vehicleOnDriveSurface(x,y,2,true))return false;
  const roads=ROADS.filter(road=>inVehicleRect(x,y,road));
  if(roads.length!==1)return true;
  const road=roads[0];
  if(road.axis==='h'&&dx){
    const laneSplit=road===TRAM_EAST_ROAD?SOUTH_BRIDGE.y+SOUTH_BRIDGE.h/2:road.y+road.h/2;
    return dx*(y>=laneSplit?1:-1)>0;
  }
  if(road.axis==='v'&&dy)return dy*(x<road.x+road.w/2?1:-1)>0;
  return true;
}

function movePersonalVehicle(dt,traffic){
  const vehicle=personalRide,condition=S.garage.owned[vehicle.model.id];
  let dx=(K.r?1:0)-(K.l?1:0),dy=(K.d?1:0)-(K.u?1:0);
  if(dx&&dy){if(vehicle.dx)dy=0;else dx=0}
  const speed=vehicle.model.pace*(.45+.55*condition.condition/100);
  vehicle.speed=0;vehicle.braking=true;
  if(!dx&&!dy)return;
  const x=P.x+dx*speed*dt,y=P.y+dy*speed*dt,point={x,y,dx,dy};
  if(!personalDriveAllowed(vehicle,x,y,dx,dy)||
    [...traffic,...PEDS,C,deliveryActors().courier].some(other=>trafficMoveBlocked(vehicle,point,other)))return;
  Object.assign(vehicle,point,{speed,travel:vehicle.travel+speed*dt,braking:false});
  P.x=x;P.y=y;P.d=dx?(dx>0?'r':'l'):(dy>0?'d':'u');
  wearPersonalVehicle(vehicle.model,speed*dt);
}

function parkPersonalVehicle(){
  const traffic=roadVehicles();
  const spots=[];
  for(const distance of [26,40,56,72,92])for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){
    spots.push({x:P.x+dx*distance,y:P.y+dy*distance});
  }
  const shore=spots.find(({x,y})=>!blockedOutside(x,y)&&!vehicleOnDriveSurface(x,y,0,true)&&
    !inVehicleRect(x,y,PERSONAL_GARAGE_BAY)&&!playerBlockedByVehicle(x,y,traffic));
  if(!shore){say('Chưa có lề trống. Hãy lái đến gần chỗ có thể xuống xe.');return}
  personalRide=null;clearMovement();P.x=shore.x;P.y=shore.y;P.m=0;
  hud();save();say('Bạn đã xuống xe. Xe được gửi về gara.');
}

const DRIVING_QUESTIONS=[
  {q:'Gặp đèn đỏ, bạn làm gì?',choices:['Dừng trước vạch','Tăng tốc qua giao lộ','Bấm còi rồi đi'],answer:0},
  {q:'Có người đang đi trên vạch sang đường. Bạn nên làm gì?',choices:['Lách qua phía sau','Nhường và chờ họ qua','Đi sát để họ tránh'],answer:1},
  {q:'Trước khi đổi hướng, bạn cần làm gì?',choices:['Đổi hướng ngay','Chỉ nhìn phía trước','Quan sát và báo hướng rẽ'],answer:2},
  {q:'Nếu xe phía trước đang chạy chậm, cách an toàn là gì?',choices:['Giữ khoảng cách','Bám sát đuôi xe','Vượt ngay ở giao lộ'],answer:0},
];
const DRIVING_CLASS_QUESTION={
  cart:{q:'Trước khi kéo xe chở hàng, bạn kiểm tra gì?',choices:['Màu xe','Hàng đã buộc chắc và lối đi trống','Chỉ nhìn số hàng'],answer:1},
  bicycle:{q:'Khi đi xe đạp buổi tối, nên chuẩn bị gì?',choices:['Đèn và phản quang','Bật chuông liên tục','Chở thêm người cầm đèn'],answer:0},
  motorbike:{q:'Trang bị cần có khi lái mô tô?',choices:['Mũ vải','Kính râm thay mũ','Mũ bảo hiểm cài quai'],answer:2},
  car:{q:'Việc cần làm trước khi cho ô tô lăn bánh?',choices:['Mở nhạc','Cài dây an toàn và kiểm tra gương','Tắt đèn'],answer:1},
  truck:{q:'Khi chở hàng bằng xe tải, nên làm gì?',choices:['Cố định hàng và kiểm tra tải trọng','Xếp hàng lệch một bên','Để cửa thùng mở'],answer:0},
};
const PRACTICE_POINTS=[[80,216],[200,216],[430,216],[430,70],[245,70],[80,70]];

function renderDrivingSchool(list){
  const classes=Object.keys(VEHICLE_CLASSES).filter(kind=>
    PERSONAL_VEHICLES.some(model=>model.kind===kind&&S.garage.owned[model.id]));
  if(!classes.length){list.append('Hãy mua một chiếc xe trước để đăng ký hạng tương ứng.');return}
  for(const kind of classes){
    const label=VEHICLE_CLASSES[kind],theory=S.garage.theory[kind],license=S.garage.licenses[kind];
    if(license){
      row(list,label,'Đã cấp bằng · Lý thuyết '+theory+'/5 · Sa hình '+license+'/100','Đã có bằng',true,()=>{});
      continue;
    }
    if(!theory)row(list,label,'Bài kiểm tra trên máy · Đạt ít nhất 4/5','Thi lý thuyết',false,()=>openDrivingExam(kind,false));
    else row(list,label,'Đã đạt lý thuyết '+theory+'/5 · Sa hình cần ít nhất 80/100','Chạy thử',false,()=>openDrivingExam(kind,true));
  }
}

function openDrivingExam(kind,practical){
  if(!atService('drivingSchool'))return;
  const model=PERSONAL_VEHICLES.find(entry=>entry.kind===kind&&S.garage.owned[entry.id]);
  if(!model||S.garage.licenses[kind]||(practical&&!S.garage.theory[kind]))return;
  drivingExam={kind,model,mode:practical?'practice':'theory',index:0,score:0,penalty:0,contact:false,
    x:PRACTICE_POINTS[0][0],y:PRACTICE_POINTS[0][1],dx:1,dy:0,stopTime:0};
  $('town').hidden=true;$('drivingExam').hidden=false;clearMovement();
  renderDrivingExam();
}

function closeDrivingExam(){
  if(!drivingExam)return;
  drivingExam=null;clearMovement();$('drivingExam').hidden=true;
  if(atDrivingCounter()){ $('town').hidden=false;renderTown(); }
}

const atDrivingCounter=()=>open&&scene==='merchant'&&curShop.k==='drivingSchool'&&townPanel==='drivingSchool';

function renderDrivingExam(){
  const exam=drivingExam,practical=exam.mode==='practice';
  $('drivingTitle').textContent='Hạng '+VEHICLE_CLASSES[exam.kind];
  const list=$('drivingAnswers');list.replaceChildren();
  $('practiceCanvas').hidden=!practical;$('practiceControls').hidden=!practical;
  if(practical){paintPractice();return}
  if(exam.mode==='result'){$('drivingMessage').textContent=exam.result;return}
  const question=DRIVING_QUESTIONS[exam.index]||DRIVING_CLASS_QUESTION[exam.kind];
  $('drivingMessage').textContent='Câu '+(exam.index+1)+'/5 · '+question.q;
  for(const [index,choice] of question.choices.entries()){
    const button=document.createElement('button');button.className='b';button.type='button';button.textContent=choice;
    const questionIndex=exam.index;
    button.onclick=()=>{
      if(drivingExam!==exam||exam.mode!=='theory'||exam.index!==questionIndex)return;
      exam.score+=Number(index===question.answer);
      exam.index++;
      if(exam.index===5){
        if(exam.score>=4)S.garage.theory[exam.kind]=exam.score;
        exam.mode='result';exam.result=exam.score+'/5 · '+(exam.score>=4?
          'Đạt lý thuyết. Quay lại quầy để chạy thử xe.':'Chưa đạt. Bạn có thể thi lại.');
        save();
      }
      renderDrivingExam();
    };
    list.append(button);
  }
}

function practiceRoad(x,y){
  return PRACTICE_POINTS.slice(1).some(([bx,by],i)=>{
    const [ax,ay]=PRACTICE_POINTS[i];
    return x>=Math.min(ax,bx)-20&&x<=Math.max(ax,bx)+20&&
      y>=Math.min(ay,by)-20&&y<=Math.max(ay,by)+20;
  });
}

function updateDrivingPractice(dt){
  const exam=drivingExam;
  if(exam?.mode!=='practice')return;
  const dx=(K.r?1:0)-(K.l?1:0),dy=(K.d?1:0)-(K.u?1:0);
  const magnitude=Math.hypot(dx,dy);
  if(magnitude){
    const step=Math.min(exam.model.pace,146)*dt/magnitude;
    const x=exam.x+dx*step,y=exam.y+dy*step;
    const valid=practiceRoad(x,y)&&Math.hypot(x-301,y-232)>13;
    if(valid){
      Object.assign(exam,{x,y,dx,dy,contact:false});
      const next=PRACTICE_POINTS[exam.index+1];
      if(next&&Math.hypot(x-next[0],y-next[1])<15)exam.index++;
    }else if(!exam.contact){exam.penalty+=10;exam.contact=true;sfx('bell')}
  }else exam.contact=false;
  const [finishX,finishY]=PRACTICE_POINTS.at(-1);
  const stopped=exam.index===5&&!magnitude&&Math.hypot(exam.x-finishX,exam.y-finishY)<16;
  exam.stopTime=stopped?exam.stopTime+dt:0;
  if(exam.stopTime>=.6){
    const score=Math.max(0,100-exam.penalty),passed=score>=80;
    if(passed)S.garage.licenses[exam.kind]=score;
    exam.mode='result';exam.result='Sa hình '+score+'/100 · '+(passed?
      'Đã cấp bằng hạng '+VEHICLE_CLASSES[exam.kind]+'. Bạn có thể lấy xe ở cửa hàng.':'Chưa đạt. Về quầy để chạy thử lại.');
    clearMovement();save();renderDrivingExam();
  }else paintPractice();
}

function paintPractice(){
  const exam=drivingExam,cv=$('practiceCanvas'),pen=cv.getContext('2d');
  pen.fillStyle='#78906b';pen.fillRect(0,0,cv.width,cv.height);
  const road=()=>{
    pen.beginPath();
    for(const [i,[x,y]] of PRACTICE_POINTS.entries())i?pen.lineTo(x,y):pen.moveTo(x,y);
  };
  pen.lineJoin='round';pen.lineCap='round';
  pen.strokeStyle='#ded9bb';pen.lineWidth=60;road();pen.stroke();
  pen.strokeStyle='#465659';pen.lineWidth=54;road();pen.stroke();
  pen.setLineDash([12,12]);pen.strokeStyle='#e5c983';pen.lineWidth=1.5;road();pen.stroke();pen.setLineDash([]);
  pen.textAlign='center';pen.textBaseline='middle';pen.font='bold 15px sans-serif';
  for(const [index,[x,y]] of PRACTICE_POINTS.entries()){
    pen.fillStyle=index<=exam.index?'#529676':index===exam.index+1?'#dba943':'#596971';
    pen.beginPath();pen.arc(x,y,16,0,Math.PI*2);pen.fill();
    pen.fillStyle='#fff4d7';pen.fillText(index===0?'▶':index===5?'P':String(index),x,y+1);
  }
  pen.fillStyle='#e68054';pen.beginPath();pen.moveTo(301,224);pen.lineTo(295,237);pen.lineTo(307,237);pen.fill();
  pen.fillStyle='#fff0ce';pen.fillRect(298,232,6,2);
  pen.save();pen.translate(exam.x,exam.y);pen.rotate(Math.atan2(exam.dy,exam.dx));
  const truck=exam.kind==='truck',narrow=exam.kind==='bicycle'||exam.kind==='motorbike';
  const length=truck?34:narrow?21:27,halfWidth=narrow?4:7;
  pen.fillStyle='#293339';pen.fillRect(-length/2-1,-halfWidth-2,length+2,(halfWidth+2)*2);
  pen.fillStyle=exam.model.color;pen.fillRect(-length/2,-halfWidth,length,halfWidth*2);
  pen.fillStyle='#d8eff1';pen.fillRect(length/2-7,-halfWidth+1,4,Math.max(3,halfWidth*2-2));
  pen.restore();
  const instruction=exam.index===5?'Nhả phím và dừng trong ô P.':'Dùng WASD hoặc mũi tên. Lái qua từng mốc vàng theo thứ tự rồi đỗ ở P.';
  const text=instruction+' · Mốc '+exam.index+'/5 · Trừ '+exam.penalty+' điểm';
  if($('drivingMessage').textContent!==text)$('drivingMessage').textContent=text;
}
