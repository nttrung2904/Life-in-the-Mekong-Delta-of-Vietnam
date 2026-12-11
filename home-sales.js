const HOME_BUYERS=SHOPS.filter(shop=>shop.k!=='seed');
const HOME_SALE_TRUCK_AT=12;
const homeSaleDraft=new Map();

function loadHomeSale(saved,clock){
  if(!saved||!HOME_BUYERS.some(shop=>shop.k===saved.store)||
    !Number.isFinite(saved.placedAt)||saved.placedAt<0||saved.placedAt>clock||
    !Number.isSafeInteger(saved.subtotal)||!Number.isSafeInteger(saved.fee)||
    saved.fee<0||saved.subtotal<=saved.fee||typeof saved.truck!=='boolean')return null;
  const {store,placedAt,subtotal,fee,truck}=saved;
  return {store,placedAt,subtotal,fee,truck,...loadShipmentMotion(saved,clock)};
}

function homeSaleOffers(store){
  const offers=sells(store,true);
  if(store==='rest'&&cartInFarmyard()){
    for(const animal of cartAnimals()){
      const type=ANIMALS[animal.t];
      offers.push({key:'animal_'+animal.tag,name:type.icon+' '+livestockTag(animal),pr:type.price,n:1,
        load:HOME_SALE_TRUCK_AT,remove:()=>S.coop.ch.splice(S.coop.ch.indexOf(animal),1)});
    }
  }
  return offers;
}

function renderHomeSale(){
  homeSaleDraft.clear();
  const store=$('homeBuyer').value,list=$('homeSaleRows');list.replaceChildren();
  const offers=homeSaleOffers(store);
  if(!offers.length)list.textContent='Bạn chưa có hàng phù hợp với tiệm này.';
  for(const {key,name,pr,n} of offers){
    const line=document.createElement('label'),title=document.createElement('span'),qty=document.createElement('input');
    line.className='home-sale-item';title.textContent=name+' · '+pr+'đ / món · Có '+n;
    qty.type='number';qty.min='0';qty.max=String(n);qty.step='1';qty.value='0';qty.inputMode='numeric';
    line.append(title,qty);list.append(line);
    qty.oninput=()=>{
      if(qty.valueAsNumber===0)homeSaleDraft.delete(key);
      else homeSaleDraft.set(key,qty.valueAsNumber);
      renderHomeSaleQuote();
    };
  }
  renderHomeSaleQuote();
}

function quoteHomeSale(){
  if(!homeSaleDraft.size)return null;
  const offers=homeSaleOffers($('homeBuyer').value),lines=[];
  let subtotal=0,load=0;
  for(const [key,qty] of homeSaleDraft){
    const offer=offers.find(item=>item.key===key);
    if(!offer||!Number.isSafeInteger(qty)||qty<1||qty>offer.n)return null;
    lines.push({offer,qty});
    subtotal+=offer.pr*qty;load+=(offer.load||1)*qty;
  }
  if(!Number.isSafeInteger(subtotal))return null;
  const truck=load>=HOME_SALE_TRUCK_AT,fee=truck?12:4;
  return {lines,subtotal,fee,truck};
}

function renderHomeSaleQuote(){
  const quote=quoteHomeSale();
  $('homeSaleGoods').textContent=quote?quote.subtotal+'đ':'—';
  $('homeSaleFee').textContent=quote?quote.fee+'đ':'—';
  $('homeSaleTotal').textContent=quote?(quote.subtotal-quote.fee)+'đ':'—';
  $('homeSaleConfirm').disabled=!quote;
  $('homeSaleNotice').textContent=homeSaleDraft.size&&!quote?'Kiểm tra lại số lượng hàng hiện có.':'';
}

function placeHomeSale(){
  if(!started||paused||!open||scene!=='home'||$('delivery').hidden||$('homeSaleForm').hidden||activeShipment())return;
  const quote=quoteHomeSale();
  if(!quote){renderHomeSaleQuote();return}
  const {lines,truck,fee,subtotal}=quote,store=$('homeBuyer').value;
  for(const {offer,qty} of lines)offer.remove(qty);
  S.homeSale=startShipmentMotion({store,placedAt:t,subtotal,fee,truck});homeSaleDraft.clear();
  sfx('bell');say('Cửa hàng đã hẹn shipper tới lấy hàng trước cổng.');hud();save();
}

function finishHomeSale(){
  if(!started||paused||open||scene||boating||!homeSaleReady()||!atDeliveryGate())return;
  const order=S.homeSale;
  S.homeSale=null;
  startShipmentDeparture(order,true);
  const earned=order.subtotal-order.fee;S.money+=earned;
  sfx('coin');say('Đã giao hàng cho '+HOME_BUYERS.find(shop=>shop.k===order.store).n.toLowerCase()+' và nhận '+earned+'đ.');
  hud();save();
}
