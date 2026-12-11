const gameRoot=document.documentElement;
let fullscreenFallback=false,fullscreenPending=false;

const nativeGameFullscreen=()=>document.fullscreenElement===gameRoot;
const gameExpanded=()=>nativeGameFullscreen()||fullscreenFallback;

function syncGameFullscreen(){
  const expanded=gameExpanded();
  const label=expanded?'Thoát toàn màn hình':'Toàn màn hình';
  gameRoot.classList.toggle('game-expanded',expanded);
  if(!expanded){
    gameRoot.classList.remove('game-tools-open');
    $('fullscreenTools').setAttribute('aria-expanded','false');
  }
  const toolbar=$('fullscreenBtn'),menu=$('mFullscreen');
  toolbar.title=label+' (H)';
  toolbar.setAttribute('aria-label',label);
  toolbar.setAttribute('aria-pressed',String(expanded));
  toolbar.textContent=expanded?'⤡':'⛶';
  menu.textContent=label;
  menu.setAttribute('aria-pressed',String(expanded));
}

async function toggleGameFullscreen(){
  if(fullscreenPending)return;
  fullscreenPending=true;
  clearMovement();
  try{
    if(fullscreenFallback)fullscreenFallback=false;
    else if(nativeGameFullscreen())await document.exitFullscreen().catch(()=>{});
    else if(gameRoot.requestFullscreen&&document.fullscreenEnabled){
      try{await gameRoot.requestFullscreen()}
      catch{fullscreenFallback=true}
    }else fullscreenFallback=true;
  }finally{
    fullscreenPending=false;
    syncGameFullscreen();
  }
}

$('fullscreenBtn').onclick=toggleGameFullscreen;
$('mFullscreen').onclick=toggleGameFullscreen;
$('fullscreenTools').onclick=()=>{
  const showing=gameRoot.classList.toggle('game-tools-open');
  $('fullscreenTools').setAttribute('aria-expanded',String(showing));
};
document.addEventListener('fullscreenchange',()=>{
  clearMovement();
  syncGameFullscreen();
});
