import * as THREE from 'three';
import {terrainHeight} from './glade-terrain.js';
import { WORLD, PLAYER_SCENE_HEIGHT, settlement, sectors, locations, sectorNumberAt } from './locations.js';
const $=id=>document.getElementById(id);

export function setupExploration({camera,player,orbit,architecture,cells,keys,renderer,getMode,isWon,toast,toggleMap,focusShadows,mazePlan,setView,getNight=()=>false,sleep=()=>{},getActiveSection=()=>7}){
  const {size:N,cell:CELL,mid:MID,clearingHalf:GLADE_HALF}=WORLD,HALF=N*CELL/2;
  const minimap=$('minimap'),ctx=minimap.getContext('2d'),discovered=new Set(),markers=[],mapCache=new Map();
  let sleepBed=null,interactionLocation=null,inspecting=false,mapMode='global',activeSector=1,tourActive=false,tourIndex=0,tourZone=-1,teleportActive=false,teleportIndex=0;
  const numbered=loc=>(loc.number||loc.sectorNumber)?`Setor ${String(loc.number||loc.sectorNumber).padStart(2,'0')} · ${loc.name}`:loc.name;
  function view(){if(mapMode==='global')return {key:'global',minX:-HALF,minZ:-HALF,span:HALF*2};const s=sectors[activeSector-1],b=s.bounds,span=Math.max(s.w,s.d)+64;return {key:s.id,minX:(b.minX+b.maxX-span)/2,minZ:(b.minZ+b.maxZ-span)/2,span};}
  window.addEventListener('glade:maze-change',()=>mapCache.clear());
  function background(v){
    if(mapCache.has(v.key))return mapCache.get(v.key);
    const c=document.createElement('canvas');c.width=c.height=460;const b=c.getContext('2d'),k=426/v.span,toX=x=>17+(x-v.minX)*k,toZ=z=>17+(z-v.minZ)*k;
    b.fillStyle='#15241f';b.fillRect(0,0,460,460);
    for(let z=0;z<N;z++)for(let x=0;x<N;x++){
      const wx=(x-MID)*CELL,wz=(z-MID)*CELL;if(mazePlan.modules[z*N+x]===-2)continue;const xx=toX(wx-CELL/2),zz=toZ(wz-CELL/2),step=CELL*k;if(xx<-step||xx>460||zz<-step||zz>460)continue;
      const glade=Math.abs(wx)<GLADE_HALF&&Math.abs(wz)<GLADE_HALF,number=sectorNumberAt(wx,wz);b.fillStyle=glade?'#5c74412d':sectors[number-1].color+(mapMode==='global'?'16':number===activeSector?'28':'0c');b.fillRect(xx,zz,step+.3,step+.3);
    }
    b.strokeStyle='#89987488';b.lineWidth=mapMode==='global'?.65:1;b.beginPath();
    for(let z=0;z<N;z++)for(let x=0;x<N;x++){
      if(mazePlan.modules[z*N+x]===-2)continue;const cell=cells[z*N+x],xx=toX((x-MID)*CELL-CELL/2),zz=toZ((z-MID)*CELL-CELL/2),step=CELL*k;if(xx<-step||xx>460||zz<-step||zz>460)continue;
      if(cell.walls[0]){b.moveTo(xx,zz);b.lineTo(xx+step,zz);}if(cell.walls[3]){b.moveTo(xx,zz);b.lineTo(xx,zz+step);}if(x===N-1&&cell.walls[1]){b.moveTo(xx+step,zz);b.lineTo(xx+step,zz+step);}if(z===N-1&&cell.walls[2]){b.moveTo(xx,zz+step);b.lineTo(xx+step,zz+step);}
    }b.stroke();
    b.strokeStyle='#c8dba844';b.lineWidth=mapMode==='global'?.9:1.8;
    for(const route of mazePlan.routes){if(mapMode!=='global'&&route.sector!==activeSector)continue;b.beginPath();route.points.forEach(([x,z],i)=>i?b.lineTo(toX(x),toZ(z)):b.moveTo(toX(x),toZ(z)));b.stroke();}
    if(mapMode==='global'){b.font='10px sans-serif';b.fillStyle='#d1dfb7';b.textAlign='center';b.fillText('CLAREIRA',230,225);}
    mapCache.set(v.key,c);return c;
  }
  function drawMap(){
    const v=view(),k=426/v.span,toX=x=>17+(x-v.minX)*k,toZ=z=>17+(z-v.minZ)*k;ctx.drawImage(background(v),0,0);markers.length=0;
    const expanded=document.querySelector('.map-container').classList.contains('expanded');
    for(const loc of locations){
      if(mapMode!=='global'&&(loc.number||loc.sectorNumber!==activeSector))continue;
      const x=toX(loc.x),z=toZ(loc.z);if(x<8||x>452||z<8||z>452)continue;
      if(mapMode==='global'&&loc.sectorNumber){ctx.fillStyle=loc.color+'99';ctx.fillRect(x-1.5,z-1.5,3,3);if(expanded)markers.push({x,z,loc});continue;}
      markers.push({x,z,loc});
      if(loc.number||loc.sectorNumber){ctx.beginPath();ctx.arc(x,z,loc.number?10:8,0,Math.PI*2);ctx.fillStyle='#15241f';ctx.fill();ctx.strokeStyle=loc.color;ctx.lineWidth=1.2;ctx.stroke();ctx.fillStyle=discovered.has(loc.id)?'#eff7d0':loc.color;ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText(String(loc.number||loc.variant+1),x,z+4);if(expanded&&loc.sectorNumber){ctx.font='9px sans-serif';ctx.fillStyle='#d2dfc1';ctx.fillText(loc.name,x,z+21);}}
      else{ctx.fillStyle=discovered.has(loc.id)?'#e8efc2':'#9dab85';ctx.fillRect(x-2,z-2,4,4);}
    }
    const pos=getMode()==='walk'?player:camera.position,px=toX(pos.x),pz=toZ(pos.z),direction=new THREE.Vector3();camera.getWorldDirection(direction);const a=Math.atan2(direction.x,-direction.z);
    ctx.save();ctx.translate(px,pz);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(-5,6);ctx.lineTo(0,3);ctx.lineTo(5,6);ctx.closePath();ctx.fillStyle='#eff8c8';ctx.shadowColor='#d7e9a2';ctx.shadowBlur=8;ctx.fill();ctx.restore();
    $('coordinates').textContent=Math.round(pos.x)+' / '+Math.round(pos.z);$('map-title').textContent=mapMode==='global'?'O labirinto':`Setor ${String(activeSector).padStart(2,'0')}`;$('map-scope').textContent=mapMode==='global'?'Ver setor':'Mapa geral';
  }
  function nearestLocation(x,z){let nearest=null,d=Infinity;for(const loc of locations){if(loc.isSector)continue;const distance=Math.hypot(loc.x-x,loc.z-z);if(distance<loc.radius&&distance<d){d=distance;nearest=loc;}}return nearest;}
  function floorHeight(x,z,currentY){for(const ramp of architecture.ramps)if(x>=ramp.minX&&x<=ramp.maxX&&z>=ramp.minZ&&z<=ramp.maxZ)return THREE.MathUtils.clamp((z-ramp.fromZ)/(ramp.toZ-ramp.fromZ),0,1)*ramp.height;if(currentY-PLAYER_SCENE_HEIGHT>2)for(const floor of architecture.upperFloors)if(x>=floor.minX&&x<=floor.maxX&&z>=floor.minZ&&z<=floor.maxZ)return floor.height;return terrainHeight(x,z);}
  function updateLocation(){
    if(getMode()!=='walk'){$('interaction').hidden=true;return;}
    const safe=Math.abs(player.x)<GLADE_HALF&&Math.abs(player.z)<GLADE_HALF,near=nearestLocation(player.x,player.z),district=safe?null:sectors[sectorNumberAt(player.x,player.z)-1];
    if(district)activeSector=district.number;
    if(!isWon()){$('zone-name').textContent=near?numbered(near):safe?'A clareira':numbered(district);$('zone-description').textContent=near?.kind||(safe?'Zona segura · Clareira de 290 m':district.kind);}
    if(near&&!discovered.has(near.id)){discovered.add(near.id);const mark=document.querySelector(`[data-destination="${near.id}"] .visited-mark`);if(mark)mark.textContent='✓';if(near.sectorNumber){const n=near.sectorNumber,progress=document.querySelector(`[data-sector-progress="${n}"]`);if(progress)progress.textContent=sectors[n-1].sites.filter(p=>discovered.has(p.id)).length+'/6';}}
    interactionLocation=locations.find(loc=>{const a=architecture.actions.get(loc.id);if(!a)return false;const at=a.at||[loc.x,loc.z];return Math.hypot(at[0]-player.x,at[1]-player.z)<(a.range??(a.at?6:loc.radius+2));})||null;
    sleepBed=getNight()?architecture.beds.find(b=>Math.hypot(b.x-player.x,b.z-player.z)<(b.radius??1.6)&&Math.abs(player.y-PLAYER_SCENE_HEIGHT-(b.groundY??0))<.65):null;
    if(sleepBed){$('interaction').hidden=false;$('interaction').textContent='E \u00b7 Dormir at\u00e9 o amanhecer';return;}
    $('interaction').hidden=!interactionLocation;if(interactionLocation){const a=architecture.actions.get(interactionLocation.id);$('interaction').textContent=interactionLocation.id==='tower'&&player.y>10?'E · Descer da torre':inspecting?'E · Encerrar inspeção':a.prompt;}
  }
  function interact(){
    if(getMode()!=='walk')return;if(getNight()&&sleepBed&&Math.hypot(sleepBed.x-player.x,sleepBed.z-player.z)<(sleepBed.radius??1.6)){sleep();sleepBed=null;updateLocation();return;}if(!interactionLocation)return;const id=interactionLocation.id,a=architecture.actions.get(id);
    if(a.destination){if(player.y>10)player.set(a.return[0],PLAYER_SCENE_HEIGHT,a.return[1]);else player.set(...a.destination);camera.position.copy(player);renderer.shadowMap.needsUpdate=true;}
    else if(a.inspect){inspecting=!inspecting;player.set(...a.inspect);camera.position.copy(player);camera.position.y+=inspecting?1.1:0;const look=new THREE.Vector3(...a.lookAt).sub(camera.position),yaw=Math.atan2(-look.x,-look.z),pitch=Math.atan2(look.y,Math.hypot(look.x,look.z));camera.rotation.set(pitch,yaw,0,'YXZ');window.dispatchEvent(new CustomEvent('glade:heading',{detail:{yaw,pitch}}));if(inspecting)toast(a.message);}
    else{const message=architecture.interact(id);if(message)toast(message);}if(a.destination||a.inspect)window.dispatchEvent(new Event('glade:relocate'));updateLocation();
  }
  function closeAtlas(){$('atlas').hidden=true;$('atlas-toggle').setAttribute('aria-expanded','false');}
  function stopSectorTour(){tourActive=false;$('sector-tour-panel').hidden=true;$('sector-tour-toggle').classList.remove('active');$('sector-tour-toggle').setAttribute('aria-pressed','false');document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===getMode()));}
  function stopSectorTeleport(){const wasActive=teleportActive;teleportActive=false;keys.clear();$('sector-teleport-panel').hidden=true;$('sector-teleport-toggle').classList.remove('active');$('sector-teleport-toggle').setAttribute('aria-pressed','false');document.body.classList.remove('teleporting');if(wasActive)document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===getMode()));if(wasActive&&getMode()==='walk')$('control-hint').textContent='WASD para mover · Shift para correr · Clique no cenário para olhar';}
  function resetTour(){stopSectorTour();stopSectorTeleport();inspecting=false;document.body.classList.remove('touring');closeAtlas();$('zone-name').textContent='A clareira';$('zone-description').textContent='Zona segura · Clareira de 290 m';}
  function travelTo(loc,fromTour=false,fromTeleport=false){
    if(!fromTour)stopSectorTour();
    if(!fromTeleport)stopSectorTeleport();
    inspecting=false;if(document.pointerLockElement)document.exitPointerLock();keys.clear();closeAtlas();document.querySelector('.map-container').classList.remove('expanded');
    if(loc.number||loc.sectorNumber){activeSector=loc.number||loc.sectorNumber;mapMode='sector';}else mapMode='global';
    let target=loc.isSector?loc.sites[0]:loc;const number=loc.number||loc.sectorNumber;if(getMode()==='walk'&&number&&number!==getActiveSection()){const s=sectors[number-1];target={...s.sites[0],entry:s.gate.inner};toast('Esta se??o permanece fechada no ciclo de hoje.');}
    if(getMode()==='walk'){player.set(target.entry[0],PLAYER_SCENE_HEIGHT,target.entry[1]);const yaw=Math.atan2(player.x-target.x,player.z-target.z);camera.position.copy(player);camera.rotation.set(0,yaw,0,'YXZ');window.dispatchEvent(new CustomEvent('glade:heading',{detail:{yaw,pitch:0}}));window.dispatchEvent(new Event('glade:relocate'));}
    else{
      if(loc.isSector){const b=loc.bounds,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;camera.position.set(cx+loc.w*.28,loc.d*.85,cz+loc.d*.4);orbit.target.set(cx,5,cz);}
      else if(loc.sectorNumber){camera.position.set(loc.x+loc.w*.23,Math.min(58,loc.d*.48),loc.z+loc.d*.28);orbit.target.set(loc.x,12,loc.z);}
      else{camera.position.set(loc.x+30,loc.id==='tower'?34:24,loc.z+35);orbit.target.set(loc.x,loc.id==='tower'?13:4,loc.z);}
      orbit.update();document.body.classList.add('touring');$('zone-name').textContent=numbered(loc);$('zone-description').textContent=loc.kind;
    }
    document.querySelectorAll('[data-destination]').forEach(b=>b.classList.toggle('active',b.dataset.destination===loc.id));focusShadows(target.x,target.z,getMode()==='walk'?110:loc.isSector?500:160);updateLocation();drawMap();toast(numbered(loc));
  }
  function destination(loc,parent){const button=document.createElement('button');button.className='destination';button.dataset.destination=loc.id;button.style.setProperty('--destination-color',loc.color||'#c7d5ac');const dot=document.createElement('i'),label=document.createElement('span'),small=document.createElement('small'),mark=document.createElement('span');label.textContent=loc.isSector?'Visão geral da região':loc.sectorNumber?`${loc.variant+1}. ${loc.name}`:loc.name;small.textContent=loc.isSector?loc.kind:loc.sectorNumber?`${loc.w} × ${loc.d} m · Visitar zona`:loc.kind;label.append(small);mark.className='visited-mark';button.append(dot,label,mark);button.addEventListener('click',()=>travelTo(loc));parent.append(button);}
  function buildAtlas(){const list=$('atlas-list'),h=document.createElement('h3');h.textContent='A clareira';list.append(h);settlement.forEach(loc=>destination(loc,list));const heading=document.createElement('h3');heading.textContent='Expedições pelos oito setores';list.append(heading);for(const s of sectors){const details=document.createElement('details');details.className='sector-group';const summary=document.createElement('summary'),name=document.createElement('span'),progress=document.createElement('small');name.textContent=`${String(s.number).padStart(2,'0')} · ${s.name}`;progress.dataset.sectorProgress=s.number;progress.textContent='0/6';summary.append(name,progress);details.append(summary);destination(s,details);s.sites.forEach(loc=>destination(loc,details));list.append(details);}$('atlas-toggle').querySelector('span').textContent='48 zonas';}
  buildAtlas();
  function showTourDestination(){const s=sectors[tourIndex],loc=tourZone<0?s:s.sites[tourZone];travelTo(loc,true);$('tour-counter').textContent=String(tourIndex+1).padStart(2,'0')+' / 08';$('tour-title').textContent=s.name;$('tour-description').textContent=tourZone<0?'Visão geral · '+s.kind:`Zona ${tourZone+1} de 6 · ${loc.name}`;$('sector-tour-panel').hidden=false;$('control-hint').textContent='← → Trocar setor · ↑ ↓ Visitar as zonas';}
  function startSectorTour(){const selected=activeSector-1;setView('cinema');tourIndex=selected;tourZone=-1;tourActive=true;document.querySelectorAll('[data-view]').forEach(b=>b.classList.remove('active'));$('sector-tour-toggle').classList.add('active');$('sector-tour-toggle').setAttribute('aria-pressed','true');showTourDestination();}
  function changeTourSector(delta){tourIndex=(tourIndex+delta+sectors.length)%sectors.length;tourZone=-1;showTourDestination();}
  function handleTourKey(e){e.preventDefault();if(e.repeat)return;if(e.code==='ArrowLeft')changeTourSector(-1);else if(e.code==='ArrowRight')changeTourSector(1);else if(e.code==='ArrowDown'){tourZone=tourZone===5?-1:tourZone+1;showTourDestination();}else if(e.code==='ArrowUp'){tourZone=tourZone===-1?5:tourZone-1;showTourDestination();}}
  $('sector-tour-toggle').addEventListener('click',()=>tourActive?setView('cinema'):startSectorTour());$('tour-exit').addEventListener('click',()=>setView('cinema'));$('tour-prev').addEventListener('click',()=>changeTourSector(-1));$('tour-next').addEventListener('click',()=>changeTourSector(1));
  function teleportToCurrent(){
    const s=sectors[teleportIndex];travelTo(s,false,true);
    $('teleport-counter').textContent=String(teleportIndex+1).padStart(2,'0')+' / '+String(sectors.length).padStart(2,'0');$('teleport-title').textContent=s.name;
    const last=teleportIndex===sectors.length-1;
    $('teleport-description').textContent=last?'Você chegou ao último setor. Continue explorando ou recomece no 1.':`Na entrada do setor ${s.number}. Explore ou avance para o próximo.`;
    $('teleport-prev').disabled=teleportIndex===0;$('teleport-next').disabled=last;$('teleport-next').textContent=last?'Último setor':'Próximo setor';
    $('sector-teleport-panel').hidden=false;document.querySelectorAll('[data-view]').forEach(b=>b.classList.remove('active'));$('sector-teleport-toggle').classList.add('active');$('sector-teleport-toggle').setAttribute('aria-pressed','true');document.body.classList.add('teleporting');$('control-hint').textContent='← → Teleportar entre setores · WASD para explorar · Shift para correr';
  }
  function startSectorTeleport(){setView('walk',{capturePointer:false});teleportActive=true;teleportIndex=0;teleportToCurrent();}
  function changeTeleportSector(delta){if(!teleportActive)return;const next=Math.max(0,Math.min(sectors.length-1,teleportIndex+delta));if(next===teleportIndex)return;teleportIndex=next;teleportToCurrent();}
  function handleTeleportKey(e){e.preventDefault();if(e.repeat)return;changeTeleportSector(e.code==='ArrowRight'?1:-1);}
  $('sector-teleport-toggle').addEventListener('click',()=>teleportActive?stopSectorTeleport():startSectorTeleport());$('teleport-exit').addEventListener('click',stopSectorTeleport);$('teleport-prev').addEventListener('click',()=>changeTeleportSector(-1));$('teleport-next').addEventListener('click',()=>changeTeleportSector(1));$('teleport-restart').addEventListener('click',()=>{teleportIndex=0;teleportToCurrent();});
  $('atlas-toggle').addEventListener('click',()=>{if(document.pointerLockElement)document.exitPointerLock();keys.clear();$('atlas').hidden=!$('atlas').hidden;$('atlas-toggle').setAttribute('aria-expanded',String(!$('atlas').hidden));});$('atlas-close').addEventListener('click',closeAtlas);$('interaction').addEventListener('click',interact);
  $('map-scope').addEventListener('click',()=>{mapMode=mapMode==='global'?'sector':'global';drawMap();});
  minimap.addEventListener('click',e=>{if(!document.querySelector('.map-container').classList.contains('expanded')){toggleMap();drawMap();return;}const rect=minimap.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*460,z=(e.clientY-rect.top)/rect.height*460,hit=markers.map(m=>({...m,d:Math.hypot(m.x-x,m.z-z)})).sort((a,b)=>a.d-b.d)[0];if(hit&&hit.d<18)travelTo(hit.loc);});
  return {drawMap,updateLocation,interact,floorHeight,resetTour,discovered,handleTourKey,handleTeleportKey,stopInspect(){inspecting=false;},get eyeOffset(){return inspecting?1.1:0;},get tourActive(){return tourActive;},get tourState(){return {active:tourActive,sector:tourIndex+1,zone:tourZone<0?'overview':tourZone+1};},get teleportActive(){return teleportActive;},get teleportState(){return {active:teleportActive,sector:teleportIndex+1,last:teleportIndex===sectors.length-1};}};
}
