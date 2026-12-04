import * as THREE from 'three';
import { WORLD, settlement, sectors, locations } from './locations.js';

const $=id=>document.getElementById(id);

export function setupExploration({camera,player,orbit,architecture,cells,keys,renderer,getMode,isWon,toast,toggleMap,focusShadows}){
  const {size:N,cell:CELL,mid:MID,clearMin:CLEAR_MIN,clearMax:CLEAR_MAX,clearingHalf:GLADE_HALF}=WORLD;
  const HALF=N*CELL/2,index=(x,z)=>z*N+x;
  const minimap=$('minimap'),ctx=minimap.getContext('2d'),discovered=new Set(),markers=[];
  let interactionLocation=null,inspecting=false;
  function drawMap(){
    const s=460,pad=17,k=(s-pad*2)/(N*CELL);ctx.clearRect(0,0,s,s);ctx.fillStyle='#15241f';ctx.fillRect(0,0,s,s);
    for(const district of sectors){ctx.fillStyle=district.color+'18';ctx.fillRect(pad+(district.x+HALF-38)*k,pad+(district.z+HALF-38)*k,76*k,76*k);}
    ctx.strokeStyle='#8f9c758c';ctx.lineWidth=1.05;ctx.beginPath();
    for(let z=0;z<N;z++)for(let x=0;x<N;x++){
      const c=cells[index(x,z)],xx=pad+x*CELL*k,zz=pad+z*CELL*k,step=CELL*k;
      if(c.walls[0]){ctx.moveTo(xx,zz);ctx.lineTo(xx+step,zz);}if(c.walls[3]){ctx.moveTo(xx,zz);ctx.lineTo(xx,zz+step);}
      if(x===N-1&&c.walls[1]){ctx.moveTo(xx+step,zz);ctx.lineTo(xx+step,zz+step);}if(z===N-1&&c.walls[2]){ctx.moveTo(xx,zz+step);ctx.lineTo(xx+step,zz+step);}
    }
    ctx.stroke();const clear=pad+CLEAR_MIN*CELL*k;ctx.fillStyle='#74865c24';ctx.fillRect(clear,clear,(CLEAR_MAX-CLEAR_MIN+1)*CELL*k,(CLEAR_MAX-CLEAR_MIN+1)*CELL*k);
    ctx.fillStyle='#afbc94';ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillText('CLAREIRA',230,clear+14);
    markers.length=0;
    for(const loc of locations){
      const x=pad+(loc.x+HALF)*k,z=pad+(loc.z+HALF)*k;markers.push({x,z,loc});
      if(loc.number){ctx.beginPath();ctx.arc(x,z,10,0,Math.PI*2);ctx.fillStyle='#15241f';ctx.fill();ctx.strokeStyle=loc.color;ctx.lineWidth=1;ctx.stroke();ctx.fillStyle=loc.color;ctx.font='bold 11px sans-serif';ctx.fillText(String(loc.number),x,z+4);}
      else{ctx.fillStyle=discovered.has(loc.id)?'#e8efc2':'#8f9e77';ctx.fillRect(x-2.5,z-2.5,5,5);ctx.strokeStyle='#b4c19850';ctx.strokeRect(x-loc.w*k/2,z-loc.d*k/2,loc.w*k,loc.d*k);}
    }
    const pos=getMode()==='walk'?player:camera.position,px=pad+(pos.x+HALF)*k,pz=pad+(pos.z+HALF)*k,direction=new THREE.Vector3();camera.getWorldDirection(direction);const a=Math.atan2(direction.x,-direction.z);
    ctx.save();ctx.translate(px,pz);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(-5,6);ctx.lineTo(0,3);ctx.lineTo(5,6);ctx.closePath();ctx.fillStyle='#eff8c8';ctx.shadowColor='#d7e9a2';ctx.shadowBlur=8;ctx.fill();ctx.restore();ctx.fillStyle='#d4e6aa';ctx.fillRect(pad+(MID+.25)*CELL*k,pad-4,CELL*k*.5,5);
    $('coordinates').textContent=Math.round(pos.x)+' / '+Math.round(pos.z);
  }
  function sectorAt(x,z){const angle=(Math.atan2(x,-z)+Math.PI*2)%(Math.PI*2);return sectors[Math.round(angle/(Math.PI/4))%8];}
  function nearestLocation(x,z){let nearest=null,d=Infinity;for(const loc of locations){const distance=Math.hypot(loc.x-x,loc.z-z);if(distance<loc.radius&&distance<d){d=distance;nearest=loc;}}return nearest;}
  function floorHeight(x,z,currentY){
    for(const ramp of architecture.ramps){if(x>=ramp.minX&&x<=ramp.maxX&&z>=ramp.minZ&&z<=ramp.maxZ)return THREE.MathUtils.clamp((z-ramp.fromZ)/(ramp.toZ-ramp.fromZ),0,1)*ramp.height;}
    if(currentY>4)for(const floor of architecture.upperFloors){if(x>=floor.minX&&x<=floor.maxX&&z>=floor.minZ&&z<=floor.maxZ)return floor.height;}
    return 0;
  }
  function updateLocation(){
    if(getMode()!=='walk'){$('interaction').hidden=true;return;}
    const safe=Math.abs(player.x)<GLADE_HALF&&Math.abs(player.z)<GLADE_HALF,near=nearestLocation(player.x,player.z),district=safe?null:sectorAt(player.x,player.z);
    if(!isWon()){$('zone-name').textContent=near?(near.number?'Setor '+String(near.number).padStart(2,'0')+' · ':'')+near.name:safe?'A clareira':'Setor '+String(district.number).padStart(2,'0')+' · '+district.name;$('zone-description').textContent=near?.kind||(safe?'Zona segura · Clareira de 240 m':district.kind);}
    if(near&&!discovered.has(near.id)){discovered.add(near.id);document.querySelector('[data-destination="'+near.id+'"]')?.classList.add('discovered');const mark=document.querySelector('[data-destination="'+near.id+'"] .visited-mark');if(mark)mark.textContent='✓';}
    interactionLocation=settlement.find(loc=>architecture.actions.has(loc.id)&&Math.hypot(loc.x-player.x,loc.z-player.z)<loc.radius+2)||null;
    $('interaction').hidden=!interactionLocation;
    if(interactionLocation){const action=architecture.actions.get(interactionLocation.id);$('interaction').textContent=interactionLocation.id==='tower'&&player.y>10?'E · Descer da torre':inspecting?'E · Encerrar inspeção':action.prompt;}
  }
  function interact(){
    if(getMode()!=='walk'||!interactionLocation)return;const id=interactionLocation.id,action=architecture.actions.get(id);
    if(action.destination){if(player.y>10)player.set(action.return[0],1.8,action.return[1]);else player.set(...action.destination);camera.position.copy(player);renderer.shadowMap.needsUpdate=true;}
    else if(action.inspect){inspecting=!inspecting;player.set(...action.inspect);camera.position.copy(player);camera.position.y+=inspecting?1.1:0;const look=new THREE.Vector3(...action.lookAt).sub(camera.position),yaw=Math.atan2(-look.x,-look.z),pitch=Math.atan2(look.y,Math.hypot(look.x,look.z));camera.rotation.set(pitch,yaw,0,'YXZ');window.dispatchEvent(new CustomEvent('glade:heading',{detail:{yaw,pitch}}));if(inspecting)toast(action.message);}
    else{const message=architecture.interact(id);if(message)toast(message);}
    updateLocation();
  }
  function closeAtlas(){$('atlas').hidden=true;$('atlas-toggle').setAttribute('aria-expanded','false');}
  function resetTour(){inspecting=false;document.body.classList.remove('touring');closeAtlas();$('zone-name').textContent='A clareira';$('zone-description').textContent='Zona segura · Clareira de 240 m';}
  function travelTo(loc){
    inspecting=false;if(document.pointerLockElement)document.exitPointerLock();keys.clear();closeAtlas();document.querySelector('.map-container').classList.remove('expanded');
    if(getMode()==='walk'){
      player.set(loc.entry[0],1.8,loc.entry[1]);const yaw=Math.atan2(player.x-loc.x,player.z-loc.z);camera.position.copy(player);camera.rotation.set(0,yaw,0,'YXZ');
      // The owning movement loop observes this event to preserve the new heading.
      window.dispatchEvent(new CustomEvent('glade:heading',{detail:{yaw,pitch:0}}));
    }else{
      // Keep district cameras inside their courtyards, below the surrounding walls.
      camera.position.set(loc.x+(loc.number?19:30),loc.number?29:loc.id==='tower'?34:24,loc.z+(loc.number?20:35));orbit.target.set(loc.x,loc.number?9:loc.id==='tower'?13:4,loc.z);orbit.update();document.body.classList.add('touring');$('zone-name').textContent=(loc.number?'Setor '+String(loc.number).padStart(2,'0')+' · ':'')+loc.name;$('zone-description').textContent=loc.kind;
    }
    document.querySelectorAll('[data-destination]').forEach(button=>button.classList.toggle('active',button.dataset.destination===loc.id));focusShadows(loc.x,loc.z,getMode()==='walk'?100:120);updateLocation();drawMap();toast(loc.name+' · '+loc.kind);
  }
  function buildAtlas(){
    const list=$('atlas-list');
    for(const [title,items]of [['A clareira',settlement],['Os oito setores',sectors]]){
      const heading=document.createElement('h3');heading.textContent=title;list.append(heading);
      for(const loc of items){const button=document.createElement('button');button.className='destination';button.dataset.destination=loc.id;button.style.setProperty('--destination-color',loc.color||'#c7d5ac');const dot=document.createElement('i'),label=document.createElement('span'),small=document.createElement('small'),mark=document.createElement('span');label.textContent=(loc.number?String(loc.number).padStart(2,'0')+' · ':'')+loc.name;small.textContent=loc.kind;label.append(small);mark.className='visited-mark';button.append(dot,label,mark);button.addEventListener('click',()=>travelTo(loc));list.append(button);}
    }
  }
  buildAtlas();
  $('atlas-toggle').addEventListener('click',()=>{if(document.pointerLockElement)document.exitPointerLock();keys.clear();$('atlas').hidden=!$('atlas').hidden;$('atlas-toggle').setAttribute('aria-expanded',String(!$('atlas').hidden));});
  $('atlas-close').addEventListener('click',closeAtlas);$('interaction').addEventListener('click',interact);
  minimap.addEventListener('click',e=>{if(!document.querySelector('.map-container').classList.contains('expanded')){toggleMap();return;}const rect=minimap.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*460,z=(e.clientY-rect.top)/rect.height*460;const hit=markers.map(m=>({...m,d:Math.hypot(m.x-x,m.z-z)})).sort((a,b)=>a.d-b.d)[0];if(hit&&hit.d<18)travelTo(hit.loc);});
  return {drawMap,updateLocation,interact,floorHeight,resetTour,discovered,stopInspect(){inspecting=false;},get eyeOffset(){return inspecting?1.1:0;}};
}
