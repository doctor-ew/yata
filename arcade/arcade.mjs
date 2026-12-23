import{fetchPublicFeed}from'./shared/catalog-feeds.mjs';
import{validateLauncherCatalog}from'./shared/arcade-catalog.mjs';
import{expansionGames,unsupportedExpansionGames}from'./expansion.mjs';
import {upgradeGame,additionalPorts} from './ports.mjs';
import{curatedGames,preservedOverrides,featuredTitles}from'./games.mjs';
const $=id=>document.getElementById(id),dialog=$('game-dialog'),stage=$('game-stage'),cabinetHeld=new Set();let launcher=null,filter='all',limit=18,games=[...curatedGames.map(upgradeGame),...additionalPorts,...expansionGames,...unsupportedExpansionGames];
const adultSwim=document.documentElement.dataset.shelf==='adult-swim';
const params=new URLSearchParams(location.search);
if(adultSwim&&params.get('show')==='athf')filter='athf';
$('game-search').value=params.get('q')||'';
// Local preservation builds without a publisher field.
const swimOverrides=new Set(['bible-fight','viva-caligula','nine-billion-miles']);
function isSwim(game){
  return game.category==='flash'&&(swimOverrides.has(game.id)||/(^|;\s*)Adult Swim(;|$)/i.test(game.publisher||''));
}
function matchesTab(game,key){
  if(key==='athf')return game.tags?.includes('Aqua Teen Hunger Force');
  if(key==='needs-work')return game.status!=='installed';
  return key==='all';
}
const text=(tag,value,className)=>{const node=document.createElement(tag);node.textContent=value;if(className)node.className=className;return node;};
function card(game){const article=document.createElement('article');article.className='machine '+(game.theme||'archive-machine');article.dataset.category=game.category;const sign=text('div','','machine-sign');sign.append(text('span',game.tag||'ADULT SWIM · FLASH ARCHIVE'));if(game.cover){const img=document.createElement('img');img.src=game.cover;img.alt='';img.loading='lazy';img.className='game-cover';img.onerror=()=>img.remove();sign.append(img);}sign.append(text('b',game.title),text('p',game.review));const info=text('div','','machine-info');info.append(text('span',game.tag||'ADULT SWIM ARCHIVE','tag'),text('h3',game.title),text('p',game.description||[game.developer,game.publisher].filter(Boolean).join(' · ')));const button=text('button',game.status==='installed'?'PLAY ↗':'NEEDS RECOVERY');button.dataset.game=game.id;button.disabled=game.status!=='installed';button.addEventListener('click',()=>startGame(game,button));if(game.portIcon){const icon=document.createElement('img');icon.src=game.portIcon;icon.alt='Preservation build illustration';icon.className='port-icon';icon.loading='lazy';info.prepend(icon);}info.append(button,text('small',game.reason||game.review));if(game.originalFrame){const original=text('button','ARCHIVE BUILD ↗','phone-build');original.addEventListener('click',()=>launch(game.title+' · archive build','Original archive build; preservation controls and mods are on the main PLAY build.',game.originalFrame,original));info.append(original);}if(game.phone&&game.frame!==game.phone.frame){const phone=text('button','PHONE BUILD ↗','phone-build');phone.addEventListener('click',()=>launch(game.title+' · phone build','Modified build copied from your phone. Touch controls and mods are supplied by that preservation build.',game.phone.frame,phone));info.append(phone);}if(game.archiveNotes)info.append(text('small',game.archiveNotes));if(adultSwim){
  article.className='archive-game';
  const screen=text('div',game.title,'screen');
  screen.setAttribute('aria-hidden','true');
  const cover=sign.querySelector('img.game-cover');
  if(cover)screen.append(cover);
  const details=document.createElement('details');
  const title=info.querySelector('h3');
  article.append(title,screen,text('div','','panel'),button);
  button.setAttribute('aria-label',button.textContent+' '+game.title);
  info.querySelector('.tag').remove();
  details.append(text('summary','Game info'),...info.children);
  article.append(details);
  return article;
}
const topper=text('div',game.title,'machine-topper');const deck=text('div','','machine-deck');deck.setAttribute('aria-hidden','true');deck.innerHTML='<i class=mini-stick></i><span class=mini-buttons><i></i><i></i><i></i></span>';const coins=text('div','','coin-door');coins.setAttribute('aria-hidden','true');coins.innerHTML='<span>25¢</span><i></i><small>PUSH TO REJECT</small>';article.append(topper,sign,deck,info,coins);return article;}
function render(){
  const query=$('game-search').value.trim().toLowerCase();
  const matches=g=>[g.title,g.developer,...(g.tags||[])].join(' ').toLowerCase().includes(query);
  const shelf=games.filter(g=>isSwim(g)===adultSwim);
  const shown=shelf.filter(g=>matchesTab(g,filter)&&matches(g));
  const shuffle=$('shuffle');
  if(shuffle){
    const playable=shown.filter(g=>g.status==='installed');
    shuffle.disabled=!playable.length;
    shuffle.onclick=()=>{
      if(playable.length)void startGame(playable[Math.floor(Math.random()*playable.length)],shuffle);
    };
  }
  $('machines').replaceChildren(...shown.slice(0,limit).map(card));
  if($('slot-card'))$('slot-card').hidden=filter==='needs-work'||!!query;
  $('match-count').textContent=`${shown.length} games · ${shown.filter(g=>g.status==='installed').length} installed`;
  $('load-more').hidden=limit>=shown.length;
  $('load-more').textContent=(adultSwim?'MORE GAMES':'MORE MACHINES')+' ('+Math.min(18,shown.length-limit)+')';
  $('empty-games').hidden=!!shown.length;
  const other=$('other-search');
  if(other){
    const count=query?games.filter(g=>isSwim(g)!==adultSwim&&matches(g)).length:0;
    other.hidden=!count;
    other.textContent=(adultSwim?'Arcade':'Adult Swim games')+' ('+count+') ↗';
    other.href=(adultSwim?'/arcade/':'/as/games/')+'?q='+encodeURIComponent(query);
  }
  for(const tab of document.querySelectorAll('[data-filter]')){
    const key=tab.dataset.filter;
    tab.classList.toggle('active',key===filter);
    tab.setAttribute('aria-pressed',String(key===filter));
    tab.querySelector('span').textContent=shelf.filter(g=>matchesTab(g,key)).length;
  }
}
for(const button of document.querySelectorAll('[data-filter]'))button.addEventListener('click',()=>{
  filter=button.dataset.filter;
  limit=18;
  const url=new URL(location.href);
  url.searchParams.delete('game');
  if(filter==='athf')url.searchParams.set('show','athf');else url.searchParams.delete('show');
  history.replaceState(null,'',url);
  render();
});
$('game-search').addEventListener('input',()=>{limit=18;render();});$('load-more').addEventListener('click',()=>{limit+=18;render();});
function stop(){releaseCabinet();stage.replaceChildren();if(document.fullscreenElement===dialog)document.exitFullscreen().catch(()=>{});}
function launch(title,hint,src,button){stop();launcher=button;dialog.classList.toggle('has-game-controls',src.startsWith('assets/ports-v12/'));$('game-title').textContent=title;$('game-hint').textContent=hint;const frame=document.createElement('iframe');frame.title=title+' game player';frame.allow='autoplay; fullscreen; gamepad';frame.src=src;if(src==='console.html')frame.dataset.emulator='1';stage.append(frame);dialog.showModal();return frame;}
async function startGame(game,button){dialog.classList.toggle('six-button-game',!!game.fighter);if(game.core){try{button.disabled=true;const r=await fetch(game.file);if(!r.ok)throw Error('Local cartridge is missing');const file=new File([await r.arrayBuffer()],game.filename||game.id+'.bin');const frame=launch(game.title,game.hint,'console.html',button);frame.addEventListener('load',()=>frame.contentWindow.postMessage({type:'arcade-load',core:game.core,name:game.title,file,bios:null},location.origin),{once:true});}catch(e){$('catalog-note').textContent=e.message;}finally{button.disabled=false;}}else launch(game.title,game.hint||'Keyboard and mouse controls are shown by the original game. This build still needs gameplay checking.',game.frame||'flash.html?game='+encodeURIComponent(game.id),button);}
$('close-game').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{stop();launcher?.focus();});$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await dialog.requestFullscreen();}catch{$('game-hint').textContent='Fullscreen is unavailable in this browser. You can still play in this window.';}});
$('open-cartridge')?.addEventListener('click',()=>{$('file-error').textContent='';$('cartridge-dialog').showModal();});for(const button of document.querySelectorAll('[data-close]'))button.addEventListener('click',()=>$(button.dataset.close).close());
$('cartridge-form')?.addEventListener('submit',event=>{event.preventDefault();const file=$('rom-file').files[0],bios=$('bios-file').files[0];if(!file)return;const allowed=/\.(a26|bin|rom|d64|t64|prg|crt|tap|nes|sfc|smc|md|gen|gb|gbc|zip)$/i;if(!allowed.test(file.name)){$('file-error').textContent='Choose a cartridge, disk or ZIP file supported by this machine.';return;}if(file.size>64*1024*1024||bios?.size>16*1024*1024){$('file-error').textContent='This slot supports game files up to 64 MB and BIOS files up to 16 MB.';return;}$('cartridge-dialog').close();const system=$('system');const frame=launch(file.name,system.selectedOptions[0].textContent+' · Open the emulator menu for controls, controllers and save states.','console.html',$('open-cartridge'));frame.addEventListener('load',()=>frame.contentWindow.postMessage({type:'arcade-load',core:system.value,name:file.name,file,bios:bios||null},location.origin),{once:true});});
let launcherFeedLoaded=false;
const launcherCatalogReady=(async()=>{
 try{const result=await fetchPublicFeed({url:'launcher-catalog.json',validate:validateLauncherCatalog,cacheKey:'yata.arcade-launcher.v1'});games=result.data.games;launcherFeedLoaded=true;render();}
 catch{/* Existing generated shelf remains the offline compatibility fallback. */}
})();
let flashCatalogPromise;
async function loadFlashShelf(){await launcherCatalogReady;if(launcherFeedLoaded)return;return flashCatalogPromise??= (async()=>{
try{const response=await fetch('assets/adult-swim-catalog.json');if(response.ok){const catalog=await response.json();games.push(...catalog.games.filter(g=>!preservedOverrides.has(g.id)).map(upgradeGame));const priority=new Map(featuredTitles.map((title,i)=>[title,i]));games.sort((a,b)=>(a.category==='console'?0:1)-(b.category==='console'?0:1)||(priority.get(a.title)??100)-(priority.get(b.title)??100)||a.title.localeCompare(b.title));$('catalog-note').textContent='Downloaded packages are integrity checked. “Not gameplay checked” means exactly that; archive availability is not a compatibility guarantee.';}else $('catalog-note').textContent='Adult Swim intake has not been run yet. Only local builds are listed.';}catch{$('catalog-note').textContent='Adult Swim catalog could not be loaded. Try again later.';}
})();}
if(adultSwim){$('catalog-note').textContent='Independent preservation project · Availability varies by browser.';void loadFlashShelf().then(render);}else $('catalog-note').textContent='Arcade and cartridge shelf · play-check notes are shown on each machine.';
games.sort((a,b)=>a.title.localeCompare(b.title));render();

function cabinetKey(code,down){const frame=stage.querySelector('iframe');if(!frame)return;try{const doc=frame.contentDocument,win=frame.contentWindow;const input={16:2,13:3,38:4,40:5,37:6,39:7,90:8,88:0,65:9,83:1,81:10,87:11}[code];if(frame.dataset.emulator&&win.EJS_emulator?.gameManager&&input!==undefined){if(down){win.EJS_emulator.gameManager.simulateInput(0,input,1);cabinetHeld.add(code);}else{setTimeout(()=>{try{win.EJS_emulator?.gameManager?.simulateInput(0,input,0);}catch{}},80);cabinetHeld.delete(code);}return;}const target=doc.querySelector('ruffle-player')||doc.querySelector('canvas')||doc.body;if(down)target.focus();const key=({13:'Enter',16:'Shift',37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown'})[code]||String.fromCharCode(code).toLowerCase();target.dispatchEvent(new win.KeyboardEvent(down?'keydown':'keyup',{key,code:code>=65&&code<=90?'Key'+String.fromCharCode(code):code===16?'ShiftLeft':key,keyCode:code,which:code,bubbles:true}));if(down)cabinetHeld.add(code);else cabinetHeld.delete(code);}catch{}}
function releaseCabinet(){for(const code of [...cabinetHeld])cabinetKey(code,false);document.getElementById('joystick')?.style.removeProperty('--stick-x');document.getElementById('joystick')?.style.removeProperty('--stick-y');}
const stick=$('joystick');let directions=new Set();
function releaseStick(){for(const key of directions)cabinetKey(key,false);directions.clear();stick.style.setProperty('--stick-x','0px');stick.style.setProperty('--stick-y','0px');}
function moveStick(event){const rect=stick.getBoundingClientRect(),x=event.clientX-rect.left-rect.width/2,y=event.clientY-rect.top-rect.height/2;const map=$('joystick-mapping').value==='wasd'?[65,87,68,83]:[37,38,39,40],next=new Set();if(Math.hypot(x,y)>10){if(x<-12)next.add(map[0]);if(x>12)next.add(map[2]);if(y<-12)next.add(map[1]);if(y>12)next.add(map[3]);}for(const key of directions)if(!next.has(key))cabinetKey(key,false);for(const key of next)if(!directions.has(key))cabinetKey(key,true);directions=next;stick.style.setProperty('--stick-x',Math.max(-18,Math.min(18,x))+'px');stick.style.setProperty('--stick-y',Math.max(-18,Math.min(18,y))+'px');}
stick.addEventListener('pointerdown',event=>{event.preventDefault();stick.setPointerCapture(event.pointerId);moveStick(event);});stick.addEventListener('pointermove',event=>{if(stick.hasPointerCapture(event.pointerId))moveStick(event);});for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,releaseStick);stick.addEventListener('keydown',event=>{const map={ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40};if(map[event.key]){event.preventDefault();cabinetKey(map[event.key],true);}});stick.addEventListener('keyup',event=>{const map={ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40};if(map[event.key]){event.preventDefault();cabinetKey(map[event.key],false);}});$('joystick-mapping').addEventListener('change',releaseStick);
for(const button of document.querySelectorAll('[data-control-key]')){const code=Number(button.dataset.controlKey);button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture(event.pointerId);button.classList.add('pressed');cabinetKey(code,true);});for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>{button.classList.remove('pressed');cabinetKey(code,false);});button.addEventListener('keydown',event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();cabinetKey(code,true);}});button.addEventListener('keyup',event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();cabinetKey(code,false);}});}
window.addEventListener('blur',()=>{if(document.activeElement?.tagName!=='IFRAME'){releaseStick();releaseCabinet();}});document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseStick();releaseCabinet();}});

let installPrompt=null;window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});$('install-app')?.addEventListener('click',async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;}else $('catalog-note').textContent='On Android Chrome, open the browser menu and choose Install app or Add to Home screen. An internet connection is needed for games you have not loaded yet.';});if(!adultSwim&&'serviceWorker' in navigator)navigator.serviceWorker.register('/arcade/service-worker.js').catch(()=>{});

export async function launchArcadeGame(id,fromLink=false){
 await launcherCatalogReady;
 let game=games.find(g=>g.id===id);if(!game){await loadFlashShelf();game=games.find(g=>g.id===id);}
 if(game&&isSwim(game)!==adultSwim){
   const dest=(adultSwim?'/arcade/':'/as/games/')+'?game='+encodeURIComponent(game.id);
   if(fromLink)location.replace(dest);else location.assign(dest);
   return true;
 }
 if(!game||game.status!=='installed'){$('catalog-note').textContent='This game could not be loaded. Try again from its machine.';return false;}
 filter='all';limit=games.length;$('game-search').value=game.title;render();const button=document.querySelector('[data-game="'+CSS.escape(id)+'"]');if(!button)return false;await startGame(game,button);return dialog.open;
}
const requestedGame=new URLSearchParams(location.search).get('game');if(requestedGame)void launchArcadeGame(requestedGame,true).catch(()=>{$('catalog-note').textContent='The game could not be opened. Try its machine again.';});
