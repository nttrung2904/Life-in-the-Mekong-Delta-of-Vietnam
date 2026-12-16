const DOG_COMPANION_PRICE=105;
const FARM_DOGS=[
  {id:'muc',name:'Mực',coat:['#875538','#bf8650','#efd0a1'],collar:'#306956'},
  {id:'mit',name:'Mít',coat:['#604433','#976344','#f1d1ac'],collar:'#b34e65'},
];
let dogWalk=null,dogAtPlay=null,parkConversation=null;

function loadPets(raw){
  return {female:raw?.female===true,
    joy:Number.isFinite(raw?.joy)?Math.max(0,Math.min(100,raw.joy)):55,
    lastPlayAt:Number.isFinite(raw?.lastPlayAt)?Math.max(-60,raw.lastPlayAt):-60};
}

function ownedFarmDogs(){
  return FARM_DOGS.filter(dog=>dog.id==='muc'?S.guardDog:S.pets.female);
}

function petWorldPoses(){
  const dogs=ownedFarmDogs();
  const bounce=dog=>dogAtPlay?.id===dog.id&&t-dogAtPlay.at>=0&&t-dogAtPlay.at<2?
    Math.abs(Math.sin((t-dogAtPlay.at)*11))*6:0;
  if(dogWalk)return dogWalk.dogs.map(entry=>({...entry,bounce:bounce(entry.dog)}));
  const age=watchEvent?t-watchEvent.start:-1;
  return dogs.map(dog=>{
    const main=dogPose(age);
    const pose=dog.id==='muc'?main:{x:main.x+2,y:main.y+17,left:main.left,running:main.running};
    return {...pose,dog,bounce:bounce(dog)};
  });
}

function updateDogWalk(dt){
  if(!dogWalk)return;
  if(boating||taxiTrip||personalRide||isFarmNight()){
    dogWalk=null;
    say('Chó đã về nhà nghỉ và trông vườn.');
    return;
  }
  if(scene||!dt)return;
  const trail=dogWalk.trail,last=trail.at(-1);
  const added=Math.hypot(P.x-last.x,P.y-last.y);
  if(added>96){dogWalk=null;return}
  if(added>=5){
    trail.push({x:P.x,y:P.y,dist:last.dist+added});
    S.pets.joy=Math.min(100,S.pets.joy+added/85);
    if(trail.length>36)trail.shift();
  }
  for(const [index,dog] of dogWalk.dogs.entries()){
    const followDist=trail.at(-1).dist-27-index*16;
    const target=trail.find(point=>point.dist>=(dog.nextDist??0)&&point.dist<=followDist);
    if(!target){dog.running=false;continue}
    const dx=target.x-dog.x,dy=target.y-dog.y,dist=Math.hypot(dx,dy);
    dog.running=dist>5;
    if(!dog.running){dog.nextDist=target.dist+.1;continue}
    const step=Math.min(dist,128*dt),x=dog.x+dx*step/dist,y=dog.y+dy*step/dist;
    if(blockedOutside(x,y,true)||playerBlockedByVehicle(x,y))continue;
    dog.x=x;dog.y=y;if(Math.abs(dx)>1)dog.left=dx<0;
  }
}

function openPetPanel(dog){
  if(!dog)return;
  clearMovement();open=true;
  $('petPanel').hidden=false;
  $('petTitle').textContent=dog.name+(dog.id==='mit'?' · Chó cái':' · Chó giữ vườn');
  $('petPanel').dataset.dog=dog.id;
  renderPetPanel();
}

function renderPetPanel(){
  $('petJoy').textContent='Niềm vui '+Math.floor(S.pets.joy)+'/100'+
    (S.pets.female&&S.guardDog?' · Mực và Mít bầu bạn với nhau':'');
  $('playWithDog').disabled=t-S.pets.lastPlayAt<12;
  $('takeDogWalk').disabled=!dogWalk&&isFarmNight();
  $('takeDogWalk').textContent=dogWalk?'Cho chó về nhà':'Dắt chó đi dạo';
}

function playWithDog(){
  if(!open||paused||$('petPanel').hidden||t-S.pets.lastPlayAt<12)return;
  S.pets.lastPlayAt=t;
  S.pets.joy=Math.min(100,S.pets.joy+(S.pets.female&&S.guardDog?24:16));
  dogAtPlay={id:$('petPanel').dataset.dog,at:t};
  sfx('bark');say('Bạn xoa đầu và chơi đùa với chó. Chó vẫy đuôi mừng rỡ.');
  renderPetPanel();save();
}

function toggleDogWalk(){
  if(!open||paused||$('petPanel').hidden)return;
  if(dogWalk){
    dogWalk=null;say('Bạn tháo dây dắt và cho chó về nhà.');
  }else{
    if(isFarmNight())return;
    const dogs=petWorldPoses();
    if(!dogs.length)return;
    const origin=dogs.find(dog=>dog.dog.id===$('petPanel').dataset.dog)||dogs[0];
    dogWalk={dogs,trail:[{x:origin.x,y:origin.y,dist:0}]};
    say('Chó đang đi theo bạn. Đến gần chó và bấm E để cho chó về nhà.');
  }
  closeShop();
}

const PARK_CHAT_TOPICS=[
  {name:'Cô Mai',greeting:'Chào cháu! Cô hay đi một vòng công viên rồi mới về.',
    topics:[['Hoa trong công viên','Cô thích luống hoa gần đài phun nước. Sáng sớm còn có sương trên lá.'],['Vụ mùa','Cô thường bón phân khi đất còn ẩm. Lúa của cháu lớn tới đâu rồi?'],['Chợ nổi','Cô thích ngồi ghe ăn sáng. Có thông báo chợ họp thì nhớ đi sớm nhé.']]},
  {name:'Anh Bình',greeting:'Chào bạn! Mình đang chạy một vòng trước khi tập xà.',
    topics:[['Chạy bộ','Mình chạy dọc sân chơi rồi vòng qua sân cầu lông. Đường lát gạch dễ chạy cả khi trời âm u.'],['Cầu lông','Tụi mình đánh nhẹ để người mới cũng theo kịp. Khi rảnh cứ ghé xem nhé.'],['Nghỉ ngơi','Sau khi chạy mình thường ngồi ghế gần sân chơi để lấy lại sức.']]},
  {name:'Chú Tư',greeting:'Chú đang đi bộ cho giãn gân cốt. Cháu muốn hỏi gì?',
    topics:[['Câu cá','Chú thích câu ven hồ Tràm Nam vào sáng sớm. Nước yên thì nhìn phao dễ hơn.'],['Kỷ niệm bến sông','Hồi trước chú hay chở trái cây qua bến bằng ghe gỗ. Lâu lâu chú vẫn ghé bến cũ.'],['Chăm chó','Chó quen đi cùng người thì thấy dây dắt là mừng. Chú thường đi một vòng ngắn lúc trời mát.']]},
  {name:'Chị Lan',greeting:'Chị vừa đi một vòng xem mấy em nhỏ chơi. Công viên hôm nay đông vui quá.',
    topics:[['Sân chơi','Mấy em nhỏ thay nhau chơi cầu trượt. Chị thích nhìn các em cùng chơi bập bênh lúc chờ lượt.'],['Thời trang','Chị thích phối khăn rằn với áo bà ba. Shop của chị Mai có vài màu rất hợp đi dạo.'],['Dã ngoại','Gần đài phun nước có chỗ ngồi mát. Mang ít trái cây theo là có một buổi dã ngoại rồi.']]},
];

function parkChatTargets(){
  if(!parkIsActive())return [];
  const area=PARK.area;
  if(P.x<area.x-40||P.x>area.x+area.w+40||P.y<area.y-40||P.y>area.y+area.h+40)return [];
  const walkers=PARK_VISITORS.map((visitor,index)=>({...PARK_CHAT_TOPICS[index],x:visitor.x,y:visitor.y,walker:visitor}));
  const seated=PARK_SEATED_VISITORS.map(({bench},index)=>{
    const seat=PARK_BENCHES[bench];
    return {...PARK_BENCH_TOPICS[index],x:seat.x+seat.w/2,y:seat.y+seat.h+8};
  });
  return [...walkers,...seated];
}

const PARK_BENCH_TOPICS=[
  {name:'Bác Bảy',greeting:'Bác ngồi nghỉ một chút rồi sang xem đánh cầu.',
    topics:[['Vườn rau','Hồi còn làm vườn bác thích trồng bắp. Sáng tưới sớm thì đến trưa đất còn ẩm.'],['Công viên mới','Có thêm ghế cạnh lối dạo nên đi với cháu nhỏ cũng tiện.'],['Nuôi cá','Nếu cá trong ao lớn chậm, cháu thử kiểm tra xem ao còn thức ăn không.']]},
  {name:'Cô Hạnh',greeting:'Ngồi đây nghe nước chảy mát tai lắm. Cháu có muốn trò chuyện không?',
    topics:[['Dắt chó đi dạo','Cháu đi thong thả trên lối lát gạch thì chó dễ theo kịp.'],['Tập thể dục','Buổi sáng bên giàn xà thường đông hơn. Xế chiều mọi người ra sân cầu lông.'],['Khăn choàng','Cô thích khăn rằn xanh sông, màu dịu và dễ phối với áo sáng màu.']]},
];

function openParkChat(visitor){
  if(!parkIsActive())return;
  parkConversation=visitor;
  if(visitor.walker){
    const dx=P.x-visitor.x,dy=P.y-visitor.y;
    visitor.walker.d=Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u');
    visitor.walker.walk=0;
  }
  clearMovement();open=true;
  $('parkChat').hidden=false;
  $('parkChatTitle').textContent=visitor.name;
  $('parkChatLine').textContent=visitor.greeting;
  const topics=$('parkChatTopics');topics.replaceChildren();
  for(const [title,line] of visitor.topics){
    const button=document.createElement('button');button.className='b';button.type='button';button.textContent=title;
    button.onclick=()=>{
      if(!open||paused||$('parkChat').hidden||parkConversation!==visitor)return;
      $('parkChatLine').textContent=line;
      for(const choice of topics.children)choice.classList.toggle('on',choice===button);
    };
    topics.append(button);
  }
}
