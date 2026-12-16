const MERCHANTS={
  motors:{name:'Anh Khánh',icon:'🔧',color:'#355d69',goods:['🚲','🚗','🛠️'],greeting:'Bạn muốn xem xe, lấy xe hay đưa xe vào xưởng?'},
  drivingSchool:{name:'Thầy Phúc',icon:'🚦',color:'#636b8b',goods:['💻','🪪','🚧'],greeting:'Chọn hạng xe bạn đã mua để thi lý thuyết trên máy và chạy thử trong sân tập.'},
  police:{name:'Trực ban Hòa',icon:'👮',color:'#476b53',goods:['📋','📁','📞'],greeting:'Mời bạn trình báo mất trộm hoặc đăng ký người trông vườn.'},
  fashion:{name:'Chị Mai',icon:'🧵',color:'#a35572',goods:['👚','🧢','🧵'],greeting:'Mời bạn chọn áo và phụ kiện. Đồ đã mua có thể mặc lại bất cứ lúc nào tại đây.'},
  bank:{name:'Giao dịch viên Lan',icon:'🏦',color:'#426685',goods:['📒','🪙','🖋️'],greeting:'Bạn muốn gửi hay rút bao nhiêu tiền?'},
  tap:{name:'Cô Tư',icon:'👵',color:'#b05746',goods:['🧺','🌾','🥬'],greeting:'Chào con! Hôm nay con mua gì?'},
  seed:{name:'Chú Sáu',icon:'🧑‍🌾',color:'#47774e',goods:['🌾','🌱','🪴'],greeting:'Chào bạn! Bạn muốn mua hạt giống hay phân bón?'},
  rest:{name:'Bếp trưởng',icon:'👨‍🍳',color:'#a64b6b',goods:['🍜','🍚','🍵'],greeting:'Mời bạn vào! Hôm nay bạn gọi món gì?'},
  pet:{name:'Cô Năm',icon:'👩‍🌾',color:'#aa6738',goods:['🐤','🦆','🐟'],greeting:'Chào bạn! Bạn muốn mua cá giống, con giống hay nhận nuôi chó?'},
  realty:{name:'Chú Bảy',icon:'🧑‍💼',color:'#a8663e',goods:['📋','🗺️','📐'],greeting:'Chào bạn! Bạn muốn mở rộng phần nào của nông trại?'},
  tackle:{name:'Chú Ba',icon:'🎣',color:'#38787d',goods:['🎣','🪱','🐟'],greeting:'Chào bạn! Bạn cần cần câu, mồi câu hay vợt bắt ếch?'},
};
const MERCHANT_FAREWELL='Cảm ơn bạn đã ghé. Hẹn gặp lại nhé!';
const MAX_PURCHASE_QUANTITY=99;
let shopQuote=null;

function merchantLine(panel,line){
  const merchant=MERCHANTS[curShop.k];
  $(panel+'Avatar').textContent=merchant.icon;
  $(panel+'Owner').textContent=merchant.name;
  $(panel+'Line').textContent=line;
}

function talkMerchant(){
  if(TOWN_SERVICES.includes(curShop))return openTown(curShop.k);
  if(curShop.k==='tackle')return openTackle();
  if(curShop.k==='realty')return openRealty();
  open=true;clearMovement();sfx('bell');
  $('shopTitle').textContent=curShop.n;
  merchantLine('shop',MERCHANTS[curShop.k].greeting);
  $('shop').hidden=false;
  renderShop();
}

function offerInDelivery(offer){
  return Boolean(offer.id&&offer.available&&!offer.stackable&&S.deliveryOrder?.lines?.some(line=>line.item===offer.id));
}

function offerForSale(offer){
  return !offerInDelivery(offer)&&(!offer.available||offer.available());
}

function purchaseRow(list,panel,offer){
  const available=offerForSale(offer);
  const label=available?'Chọn':offerInDelivery(offer)?'Đang giao':offer.owned?.()?offer.ownedLabel:offer.unavailableLabel||offer.ownedLabel;
  row(list,offer.name,offer.detail,label,!available,()=>{
    if(!open||paused||scene!=='merchant'||$(panel).hidden||shopQuote||!offerForSale(offer))return;
    shopQuote={offer,door:curShop,paid:false,quantity:1};
    $('checkoutCount').value='1';
    $(panel).hidden=true;
    $('checkout').hidden=false;
    renderCheckout();
    $('checkoutBack').focus();
  });
}

function renderCheckout(){
  const {offer,paid,quantity}=shopQuote;
  const total=quantity===null?null:quantity*offer.price;
  const available=offerForSale(offer);
  const canPay=total!==null&&S.money>=total&&available;
  $('checkoutTitle').textContent=paid?'Đã thanh toán':curShop.n;
  $('checkoutItem').textContent=offer.name+(paid&&offer.stackable?' ×'+quantity:'')+' · '+(paid?total:offer.price)+'đ'+
    (offer.stackable&&!paid?' / '+(offer.unit||'đơn vị'):'');
  $('checkoutCountLabel').textContent=offer.unit?'Số '+offer.unit:'Số lượng';
  $('checkoutBalance').textContent='Số dư '+S.money+'đ';
  merchantLine('checkout',paid?offer.thanks||MERCHANT_FAREWELL:
    total===null?'Bạn muốn mua bao nhiêu?':'Tổng cộng '+total+'đ. Bạn muốn thanh toán chứ?');
  $('checkoutQuantity').hidden=paid||!offer.stackable;
  $('checkoutCount').setAttribute('aria-invalid',String(total===null));
  $('checkoutLess').disabled=quantity===1;
  $('checkoutMore').disabled=quantity===MAX_PURCHASE_QUANTITY;
  $('checkoutNotice').textContent=paid?'':total===null?'Nhập số nguyên từ 1 đến '+MAX_PURCHASE_QUANTITY+'.':
    !available?(offerInDelivery(offer)?'Món này đang được giao tới nhà.':'Món này hiện không thể mua.'):
    S.money<total?'Bạn còn thiếu '+(total-S.money)+'đ.':'';
  $('checkoutNotice').hidden=!$('checkoutNotice').textContent;
  $('checkoutPay').hidden=paid;
  $('checkoutPay').disabled=!canPay;
  $('checkoutPay').textContent=total===null?'Trả tiền':'Trả '+total+'đ';
  $('checkoutBack').textContent=paid?'Mua tiếp':'Đổi món';
  $('checkoutLeave').hidden=!paid;
  if(paid)$('checkoutLeave').focus();
}

function updateCheckoutQuantity(){
  if(!shopQuote?.offer.stackable||shopQuote.paid)return;
  const count=$('checkoutCount').valueAsNumber;
  shopQuote.quantity=Number.isInteger(count)&&count>=1&&count<=MAX_PURCHASE_QUANTITY?count:null;
  renderCheckout();
}

function stepCheckoutQuantity(step){
  if(!shopQuote?.offer.stackable||shopQuote.paid)return;
  const current=shopQuote.quantity??1;
  $('checkoutCount').value=Math.min(MAX_PURCHASE_QUANTITY,Math.max(1,current+step));
  updateCheckoutQuantity();
}

function payPurchase(){
  if(!shopQuote||shopQuote.paid||paused||!open||$('checkout').hidden||scene!=='merchant'||shopQuote.door!==curShop)return;
  const {offer,quantity}=shopQuote;
  const total=offer.price*quantity;
  if(!Number.isInteger(quantity)||quantity<1||quantity>(offer.stackable?MAX_PURCHASE_QUANTITY:1)||
    S.money<total||!offerForSale(offer))return renderCheckout();
  S.money-=total;
  offer.give(quantity);
  shopQuote.paid=true;
  sfx('coin');hud();save();renderCheckout();
}

function backToCatalog(){
  if(!shopQuote||$('checkout').hidden)return;
  shopQuote=null;
  $('checkout').hidden=true;
  open=false;
  talkMerchant();
}

function leaveShop(){
  const farewell=shopQuote?.paid?(shopQuote.offer.thanks||MERCHANT_FAREWELL):'';
  closeShop();
  if(scene==='merchant')leave();
  if(farewell)say(farewell);
}

function seedShopOffer(id,packed){
  const crop=CROPS[id],count=packed?SEEDS_PER_PACK:1;
  const label=packed?'Gói '+SEEDS_PER_PACK+' hạt ':'Hạt ';
  return {
    id:(packed?'seed_pack_':'seed_')+id,delivery:'seeds',name:crop.e+' '+label+crop.n.toLowerCase(),
    price:packed?crop.pack:crop.cost,unit:packed?'gói':'hạt',stackable:true,
    detail:crop.time+' giây sinh trưởng · Bón 1 lần, xịt 1 lần',
    give:quantity=>S.seeds[id]=(S.seeds[id]||0)+quantity*count,
  };
}

function shopOffers(kind,packedSeeds=true){
  switch(kind){
    case 'seed':
      return [
        ...KEYS.map(id=>seedShopOffer(id,packedSeeds)),
        {id:'fert',delivery:'supplies',name:'🌿 Phân hữu cơ',price:CROP_TOOLS.fert.price,stackable:true,
          detail:'Bón một lần khi đất ướt · F để chọn',give:count=>S.items.fert=cropSupplyCount('fert')+count},
        {id:'spray',delivery:'supplies',name:'🧴 Thuốc trừ sâu',price:CROP_TOOLS.spray.price,stackable:true,
          detail:'Xịt một lần khi cây có sâu · X để chọn',give:count=>S.items.spray=cropSupplyCount('spray')+count},
      ];
    case 'tap':
      return [
        {id:'feed',delivery:'supplies',name:'🍚 Thức ăn cá',price:FEED,stackable:true,detail:'Đủ '+FED+' giây cho cả ao',give:count=>S.items.feed+=count},
        {id:'cam',delivery:'supplies',name:'🌾 Cám gia súc',price:6,stackable:true,detail:'Cho cả chuồng ăn một lần',give:count=>S.items.cam=(S.items.cam||0)+count},
        {id:'pump',delivery:'equipment',load:24,name:'Máy bơm nước',price:PUMP_PRICE,detail:'Tưới theo cụm luống',available:()=>!S.pumpOwned,
          ownedLabel:'Đã lắp',give:()=>S.pumpOwned=true,thanks:'Máy bơm đã được lắp cạnh ao. Cảm ơn bạn và hẹn gặp lại!'},
      ];
    case 'pet':
      return [
        ...Object.entries(FISH_SPECIES).map(([id,species])=>({id:fishFryItemId(id),delivery:'live',name:species.icon+' '+species.name+' giống',
          price:species.fryPrice,stackable:true,detail:'Lớn sau '+FRY.time+' giây có thức ăn',
          give:count=>S.items[fishFryItemId(id)]=(S.items[fishFryItemId(id)]||0)+count})),
        ...Object.entries(ANIMALS).map(([id,type])=>({id:type.item,delivery:'live',load:type.load??(id==='bo'||id==='trau'?24:5),name:type.young,price:type.cost,stackable:true,
          detail:type.product?type.yield+' lượt cho '+(type.product.toLowerCase().endsWith('milk')?'sữa':'trứng')+
            (id==='vit'?' khi đủ thức ăn':' khi đủ thức ăn và nước'):'Lớn để bán sau '+type.lay+' giây được chăm',
          available:()=>id==='bo'?S.upgrades.coop||S.upgrades.coop2:id==='trau'?S.upgrades.coop2:true,
          unavailableLabel:id==='trau'?'Cần chuồng cấp 2':'Cần mở rộng chuồng',
          give:count=>S.items[type.item]=(S.items[type.item]||0)+count})),
        {id:'dog',delivery:'live',load:12,name:'🐕 Chó giữ nhà',price:DOG_PRICE,detail:'Đi tuần và đuổi trộm ban đêm',available:()=>!S.guardDog,
          ownedLabel:'Đã nhận nuôi',give:()=>{S.guardDog=true;sfx('bark')},
          thanks:'Chó đã về nhà vườn. Cảm ơn bạn đã nhận nuôi, hẹn gặp lại nhé!'},
        {id:'dogFemale',delivery:'live',load:12,name:'🐕 Chó cái Mít',price:DOG_COMPANION_PRICE,
          detail:'Bạn đồng hành của Mực. Hai chó có thể chơi và đi dạo cùng nhau.',
          owned:()=>S.pets.female,ownedLabel:'Đã nhận nuôi',unavailableLabel:'Nhận nuôi Mực trước',
          available:()=>S.guardDog&&!S.pets.female,give:()=>{
            S.pets.female=true;S.pets.joy=Math.min(100,S.pets.joy+18);sfx('bark');
          }},
      ];
    case 'rest':
      return [
        {id:'pho',delivery:'meal',name:'🍜 Tô phở (+50 ⚡)',price:25,detail:'Ăn ngay',give:()=>S.en=Math.min(100,(S.en??100)+50)},
        {id:'com_ga',delivery:'meal',name:'🍚 Cơm gà (+25 ⚡)',price:12,detail:'Ăn ngay',give:()=>S.en=Math.min(100,(S.en??100)+25)},
      ];
    default:
      return [];
  }
}
