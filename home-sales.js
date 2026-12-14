const HOME_BUYERS=SHOPS.filter(shop=>shop.k!=='seed');
const HOME_SALE_TRUCK_AT=12;
const homeSaleDraft=new Map();

function loadHomeSale(saved,clock){
  if(!saved||!(saved.store==='bulk'||HOME_BUYERS.some(shop=>shop.k===saved.store))||
    !Number.isFinite(saved.placedAt)||saved.placedAt<0||saved.placedAt>clock||
    !Number.isSafeInteger(saved.subtotal)||!Number.isSafeInteger(saved.fee)||
    saved.fee<0||saved.subtotal<=saved.fee||typeof saved.truck!=='boolean')return null;
  const {store,placedAt,subtotal,fee,truck}=saved;
  return {store,placedAt,subtotal,fee,truck,...loadShipmentMotion(saved,clock)};
}

function homeSaleOffers(){
  const bestOffers=new Map();
  for(const buyer of HOME_BUYERS){
    const offers=sells(buyer.k,true);
    if(buyer.k==='rest'&&cartInFarmyard()){
      for(const animal of cartAnimals()){
        const type=ANIMALS[animal.t];
        offers.push({key:'animal_'+animal.tag,name:type.icon+' '+livestockTag(animal),pr:type.price,n:1,
          load:HOME_SALE_TRUCK_AT,remove:()=>S.coop.ch.splice(S.coop.ch.indexOf(animal),1)});
      }
    }
    for(const offer of offers){
      if(!bestOffers.has(offer.key)||bestOffers.get(offer.key).pr<offer.pr)bestOffers.set(offer.key,offer);
    }
  }
  return [...bestOffers.values()];
}

function renderHomeSale(){
  const offers=homeSaleOffers(),list=$('homeSaleRows');list.replaceChildren();
  let canAddAll=false;
  if(!offers.length)list.textContent='Bạn chưa có hàng phù hợp để bán.';
  for(const offer of offers){
    const {key,name,pr,n}=offer,remaining=n-(homeSaleDraft.get(key)||0);
    const line=document.createElement('div'),title=document.createElement('span'),qty=document.createElement('input'),add=document.createElement('button');
    line.className='home-sale-item';title.textContent=name+' · '+pr+'đ / món · Có '+n;
    qty.type='number';qty.min='1';qty.max=String(remaining);qty.step='1';qty.value='1';qty.inputMode='numeric';qty.disabled=remaining<1;
    add.type='button';add.className='b';add.textContent='Thêm';add.disabled=remaining<1;
    add.onclick=()=>{
      const count=qty.valueAsNumber,already=homeSaleDraft.get(key)||0;
      if(!canEditHomeSale()||!Number.isSafeInteger(count)||count<1||count>offer.n-already)return;
      homeSaleDraft.set(key,already+count);renderHomeSale();
    };
    line.append(title,qty,add);list.append(line);
    canAddAll=canAddAll||remaining>0;
  }
  $('homeSaleSelectAll').disabled=!canAddAll;
  renderHomeSaleCart();
}

function quoteHomeSale(){
  if(!homeSaleDraft.size)return null;
  const offers=homeSaleOffers(),lines=[];
  let subtotal=0,load=0;
  for(const [key,qty] of homeSaleDraft){
    const offer=offers.find(item=>item.key===key);
    if(!offer||!Number.isSafeInteger(qty)||qty<1||qty>offer.n)return null;
    lines.push({offer,qty});
    subtotal+=offer.pr*qty;load+=(offer.load||1)*qty;
    if(!Number.isSafeInteger(subtotal)||!Number.isSafeInteger(load))return null;
  }
  const truck=load>=HOME_SALE_TRUCK_AT,fee=truck?12:4;
  return {lines,subtotal,fee,truck};
}

function renderHomeSaleCart(){
  const cart=$('homeSaleCart');cart.replaceChildren();
  if(!homeSaleDraft.size)cart.textContent='Giỏ bán đang trống.';
  for(const [key,qty] of homeSaleDraft){
    const offer=homeSaleOffers().find(item=>item.key===key),quote=offer&&Number.isSafeInteger(qty)?offer.pr*qty:null;
    row(cart,offer?offer.name+' ×'+qty:key,quote!==null?quote+'đ':'Hàng không còn','Bỏ',false,()=>{
      if(!canEditHomeSale()||!homeSaleDraft.has(key))return;
      homeSaleDraft.delete(key);renderHomeSale();
    });
  }
  renderHomeSaleQuote();
}

function renderHomeSaleQuote(){
  const quote=quoteHomeSale();
  $('homeSaleGoods').textContent=quote?quote.subtotal+'đ':'—';
  $('homeSaleFee').textContent=quote?quote.fee+'đ':'—';
  $('homeSaleTotal').textContent=quote?(quote.subtotal-quote.fee)+'đ':'—';
  $('homeSaleConfirm').disabled=!quote;
  $('homeSaleNotice').textContent=homeSaleDraft.size&&!quote?'Kiểm tra lại số lượng hàng hiện có.':'';
}

function canEditHomeSale(){
  return started&&!paused&&open&&scene==='home'&&!$('delivery').hidden&&!$('homeSaleForm').hidden&&!activeShipment();
}

function selectAllHomeSale(){
  if(!canEditHomeSale())return;
  for(const {key,n} of homeSaleOffers()){
    const remaining=n-(homeSaleDraft.get(key)||0);
    if(remaining>0)homeSaleDraft.set(key,n);
  }
  renderHomeSale();
}

function placeHomeSale(){
  if(!canEditHomeSale())return;
  const quote=quoteHomeSale();
  if(!quote){renderHomeSaleQuote();return}
  const {lines,truck,fee,subtotal}=quote;
  for(const {offer,qty} of lines)offer.remove(qty);
  S.homeSale=startShipmentMotion({store:'bulk',placedAt:t,subtotal,fee,truck});homeSaleDraft.clear();
  sfx('bell');say('Cửa hàng đã hẹn shipper tới lấy hàng trước cổng.');hud();save();
}

function finishHomeSale(){
  if(!started||paused||open||scene||boating||!homeSaleReady()||!atDeliveryGate())return;
  const order=S.homeSale;
  S.homeSale=null;
  startShipmentDeparture(order,true);
  const earned=order.subtotal-order.fee;S.money+=earned;
  const buyer=HOME_BUYERS.find(shop=>shop.k===order.store);
  sfx('coin');say('Đã bán cả giỏ'+(buyer?' cho '+buyer.n.toLowerCase():'')+' và nhận '+earned+'đ.');
  hud();save();
}
