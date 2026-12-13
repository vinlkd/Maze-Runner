import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { WORLD, GLADE, POND, sectors, sectorSites, PLAYER_SCENE_HEIGHT, moduleAt, regionAt, BRIDGES } from './locations.js';
import { gateOpenness, intersectsPanel, setMazeEdge, dailyCycle, samplePatrolPath } from './maze-dynamics.js';

import {bridgeFloorHeight} from './exit-mechanics.js';
import {buildSectionSeven} from './section-seven.js';
import { CLIMATES, createWeatherTransition } from './weather-transition.js';

export function createImmersion({scene,renderer,camera,sun,sky,concrete,darkConcrete,box,cells,random,range,worldChunks,mazePlan}) {
  const dynamicColliders=[],entrances=[],sectionDoors=[],shutters=[],feeds=[],creatures=[];
  let shiftedDay=-1,activeSection=7,nextShadowUpdate=0;
  const atmosphere=createWeatherTransition();
  let weatherElapsed=0;
  const steel=new THREE.MeshStandardMaterial({color:'#313b3c',metalness:.75,roughness:.42});
  const black=new THREE.MeshStandardMaterial({color:'#0f181b',metalness:.35,roughness:.5});
  const skin=new THREE.MeshStandardMaterial({color:'#454739',roughness:.6,metalness:.07});
  const glass=new THREE.MeshPhysicalMaterial({color:'#20303a',metalness:.55,roughness:.08,clearcoat:1});
  const hemi=scene.children.find(o=>o.isHemisphereLight);
  let weather='clear',autoWeather=false,dayCycle=true,gateMode='auto',clock=80,nextShift=240,lastTime=0,nextWeather=100,nextBolt=12,flash=0,feedTime=0,feedIndex=0,reconfigurations=0;
  const returnPosition=new THREE.Vector3(0,PLAYER_SCENE_HEIGHT,27);
  function mesh(geo,mat,x,y,z,sx=1,sy=1,sz=1,parent=scene){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;m.userData.dynamic=true;parent.add(m);return m;}
  function block(mat,x,y,z,w,h,d,parent=scene){return mesh(box,mat,x,y,z,w,h,d,parent);}
  function collider(){const c={minX:0,maxX:0,minZ:0,maxZ:0,minY:0,maxY:42,active:false};dynamicColliders.push(c);return c;}
  function bound(c,x,z,w,d,minY=0,maxY=42){Object.assign(c,{minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY,maxY,active:true});}
  const cylinder=new THREE.CylinderGeometry(1,1,1,10);
  function beam(a,b,r,mat,parent=scene){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),v=end.clone().sub(start),mid=start.clone().add(end).multiplyScalar(.5);const m=mesh(cylinder,mat,mid.x,mid.y,mid.z,r,v.length(),r,parent);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;}

  // Two full-height concrete leaves disappear sideways into the perimeter.
  for(let side=0;side<4;side++){
    const angle=side*Math.PI/2,root=new THREE.Group();root.position.set(Math.sin(angle)*(GLADE.half+7.5),0,-Math.cos(angle)*(GLADE.half+7.5));root.rotation.y=-angle;scene.add(root);
    const leaves=[-1,1].map(sign=>({sign,mesh:block(concrete,sign*9,50,0,6,100,15,root),c:collider()}));
    for(const leaf of leaves)bound(leaf.c,root.position.x+Math.cos(angle)*leaf.mesh.position.x,root.position.z+Math.sin(angle)*leaf.mesh.position.x,side%2?15:6,side%2?6:15,0,100);
    const positions=new Float32Array(96*3);for(let i=0;i<96;i++){positions[i*3]=range(-4,4);positions[i*3+1]=range(.1,3);positions[i*3+2]=range(-1.5,1.5);}
    const dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:'#bdb49e',size:.13,transparent:true,opacity:0,depthWrite:false}));root.add(dust);
    entrances.push({root,leaves,angle,openness:1,closed:false,side,dust});
    block(steel,0,-.025,0,12,.05,15,root);
  }

  // Sealed radial modules have one horizontal sliding gate each.
  for(const sector of sectors){
    const g=sector.gate,root=new THREE.Group();root.position.set(g.x,0,g.z);root.rotation.y=g.horizontal?0:Math.PI/2;scene.add(root);
    for(const sign of [-1,1]){block(concrete,sign*5.5,21,0,1.6,42,4,root);block(steel,sign*5.5,17,0,.2,34,4.2,root);}
    block(concrete,0,39,0,13,6,4,root);
    const leaves=[-1,1].map(sign=>({sign,mesh:block(concrete,sign*2.2,17,0,4.4,34,2.2,root),c:collider()}));
    const open=sector.number===7?1:0;for(const leaf of leaves){leaf.mesh.position.x=leaf.sign*(2.2+open*5);bound(leaf.c,g.x+(g.horizontal?leaf.mesh.position.x:0),g.z+(g.horizontal?0:-leaf.mesh.position.x),g.horizontal?4.4:2.2,g.horizontal?2.2:4.4,0,34);}
    sectionDoors.push({sector,g,root,leaves,openness:open,closed:!open});
    setMazeEdge(cells,WORLD.size,g.col,g.row,g.direction,!open);
  }
  for(let row=3;row<WORLD.size-3&&shutters.length<20;row+=7)for(let col=3;col<WORLD.size-3&&shutters.length<20;col+=11){
    const x=(col-WORLD.mid)*WORLD.cell,z=(row-WORLD.mid)*WORLD.cell;
    if(regionAt(x,z)!=='middle'||random()>.3)continue;
    const d=!cells[row*WORLD.size+col].walls[1]?1:!cells[row*WORLD.size+col].walls[2]?2:-1;if(d<0)continue;
    const xx=x+(d===1?WORLD.cell/2:0),zz=z+(d===2?WORLD.cell/2:0),m=block(concrete,xx,21,zz,d===1?1.5:10,42,d===1?10:1.5);
    shutters.push({mesh:m,c:collider(),x:xx,z:zz,col,row,d,open:1,target:1,closed:false});
  }
  for(const b of BRIDGES){
    const alongZ=b.axis==='z';block(black,b.x,-22,b.z,alongZ?30:12,2,alongZ?12:30);block(steel,b.x,-.25,b.z,alongZ?8.8:16,.5,alongZ?16:8.8);
    for(const side of [-1,1]){
      const x1=b.x+(alongZ?side*4.2:-8),x2=b.x+(alongZ?side*4.2:8),z1=b.z+(alongZ?-8:side*4.2),z2=b.z+(alongZ?8:side*4.2);
      beam([x1,1.3,z1],[x2,1.3,z2],.07,steel);beam([x1,0,z1],[x1,1.3,z1],.07,steel);beam([x2,0,z2],[x2,1.3,z2],.07,steel);
    }
  }
  const sectionSeven=buildSectionSeven({scene,block,mesh,beam,concrete,darkConcrete,steel,black,collider,bound});

  // Tiny recessed lenses are mounted on actual walls, well above eye level.
  const lensGeo=new THREE.SphereGeometry(1,10,8);
  for(const sector of sectors){
    const site=sector.sites[2],candidates=[];
    for(let row=1;row<WORLD.size-1;row++)for(let col=1;col<WORLD.size-1;col++){
      const x=(col-WORLD.mid)*WORLD.cell,z=(row-WORLD.mid)*WORLD.cell;
      if(Math.hypot(x-site.x,z-site.z)>115)continue;
      if(cells[row*WORLD.size+col].walls[0]&&site.z>z)candidates.push({x,z:z-WORLD.cell/2+.75,d:Math.hypot(x-site.x,z-WORLD.cell/2-site.z)});
    }
    const mount=candidates.sort((a,b)=>a.d-b.d)[0];if(!mount)continue;
    block(black,mount.x,33,mount.z,.72,.46,.42);
    mesh(lensGeo,glass,mount.x,32.97,mount.z+.24,.105,.105,.07);
    for(let j=0;j<3;j++)block(darkConcrete,mount.x,33.15+j*.13,mount.z+.25,.95,.065,.55);
    const view=new THREE.PerspectiveCamera(63,16/9,.2,480);view.position.set(mount.x,32.9,mount.z+.4);view.lookAt(site.x,5,site.z);
    const target=new THREE.WebGLRenderTarget(320,180);target.texture.colorSpace=THREE.SRGBColorSpace;
    feeds.push({camera:view,target,sector:sector.number});
  }

  // The observation room lives beyond the maze, with eight live sector feeds.
  const room=new THREE.Group();room.position.set(0,0,1100);scene.add(room);
  const white=new THREE.MeshStandardMaterial({color:'#c6d1d2',roughness:.48,metalness:.25});
  const floor=new THREE.MeshStandardMaterial({color:'#4a555c',roughness:.3,metalness:.45});
  const strip=new THREE.MeshBasicMaterial({color:'#b5e4ff'});
  block(floor,0,-.3,0,68,.6,52,room);block(white,0,16,-26,68,32,1,room);block(white,-34,16,0,1,32,52,room);block(white,34,16,0,1,32,52,room);block(black,0,16,26,68,32,1,room);block(black,0,32,0,68,1,52,room);
  block(floor,0,4.75,18,66,.5,13,room);
  for(const x of [-32,32])beam([x,5,12],[x,6.5,12],.09,steel,room);
  for(let x=-31;x<32;x+=8)beam([x,5,11.5],[x,6.5,11.5],.06,steel,room);
  beam([-32,6.5,11.5],[32,6.5,11.5],.06,steel,room);
  for(let x=-30;x<=30;x+=6){block(black,x,.03,0,.035,.02,52,room);block(strip,x,31,-2,.17,.1,43,room);}
  for(let z=-24;z<25;z+=6)block(black,0,.035,z,68,.02,.035,room);
  for(let i=0;i<feeds.length;i++){
    const x=(i%4-1.5)*15.2,y=9+Math.floor(i/4)*9;
    block(black,x,y,-25.25,14.6,8.4,.6,room);
    mesh(new THREE.PlaneGeometry(13.8,7.76),new THREE.MeshBasicMaterial({map:feeds[i].target.texture,toneMapped:false}),x,y,-24.9,1,1,1,room);
  }
  for(let row=0;row<2;row++)for(let i=0;i<5;i++){
    const x=(i-2)*11.4,z=-9+row*17;
    block(black,x,2,z,9.4,4,4.4,room);const desk=block(white,x,4.2,z,10,.3,5.3,room);desk.rotation.x=.14;
    block(black,x,6.2,z-1.2,5,3,.3,room);
    const feed=feeds[(i+row*3)%feeds.length];if(feed)mesh(new THREE.PlaneGeometry(4.7,2.64),new THREE.MeshBasicMaterial({map:feed.target.texture,toneMapped:false}),x,6.2,z-1,1,1,1,room);
    for(let k=0;k<5;k++)block(strip,x-1.5+k*.7,4.44,z+1.3,.25,.03,.18,room);
    mesh(cylinder,black,x,1.4,z+4,1.8,.3,1.8,room);block(black,x,2.7,z+5.1,3.4,3, .4,room);mesh(cylinder,steel,x,.6,z+4,.15,1.2,.15,room);
  }
  for(const x of [-24,0,24]){const light=new THREE.PointLight('#b8dcf7',1000,90,2);light.position.set(x,23,1100);scene.add(light);}
  const roomFill=new THREE.HemisphereLight('#b6d9ef','#18242e',0);scene.add(roomFill);

  const actorMaterial=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.4,roughness:.58});
  function batchActor(group){
    const parts=group.children.filter(o=>o.isMesh);if(parts.length<2)return;
    const geometries=parts.map(part=>{part.updateMatrix();const geo=part.geometry.clone().applyMatrix4(part.matrix),colors=new Float32Array(geo.attributes.position.count*3);for(let i=0;i<geo.attributes.position.count;i++)part.material.color.toArray(colors,i*3);geo.setAttribute('color',new THREE.BufferAttribute(colors,3));return geo;});
    const merged=mergeGeometries(geometries);if(merged){const m=new THREE.Mesh(merged,actorMaterial);m.castShadow=m.receiveShadow=true;m.userData.dynamic=true;group.add(m);parts.forEach(p=>p.removeFromParent());}geometries.forEach(g=>g.dispose());
  }
  // Organic bodies, articulated spider limbs, pistons, mandibles and a stinger.
  const sphere=new THREE.SphereGeometry(1,18,12);
  for(const sector of sectors)for(const side of [-1,1]){
    const site=sector.nest;
    const root=new THREE.Group();root.position.set(site.x+side*8,0,site.z+8);scene.add(root);
    mesh(sphere,skin,0,4.3,0,3.1,2.5,5.2,root);mesh(sphere,skin,0,4,-4.5,2.5,2,2.1,root);
    for(let j=0;j<8;j++){mesh(sphere,black,0,4.1,-3.5+j*1.05,3.22,1.9,.2,root);for(const sign of [-1,1])mesh(sphere,skin,sign*2.2,5.2,-3.5+j*1.05,.65,.65,.7,root);}
    const legs=[];
    for(const sign of [-1,1])for(let j=0;j<4;j++){
      const limb=new THREE.Group();limb.position.set(sign*2,4,-3.2+j*2.2);root.add(limb);
      const knee=[sign*3.4,2.4,(j-1.5)*.8],foot=[sign*6.7,-3.7,(j-1.5)*1.6];
      beam([0,0,0],knee,.26,steel,limb);beam(knee,foot,.18,steel,limb);
      beam([sign*.3,.3,.2],[sign*2.9,2,.2],.11,white,limb);mesh(sphere,black,...knee,.55,.55,.55,limb);
      const claw=mesh(new THREE.ConeGeometry(.45,1.7,6),steel,...foot,1,1,1,limb);claw.rotation.z=sign*.5;legs.push({limb,phase:j*Math.PI*.7+sign});
    }
    for(const sign of [-1,1]){beam([sign*1.5,3.5,-5],[sign*2.3,2.7,-7],.25,steel,root);beam([sign*2.3,2.7,-7],[sign*.35,3,-7.6],.2,steel,root);}
    const tail=new THREE.Group();tail.position.set(0,5,3.7);root.add(tail);
    const points=[[0,0,0],[0,3,1],[0,6,0],[0,8,-2],[0,7,-4.5]];
    for(let j=1;j<points.length;j++){beam(points[j-1],points[j],.35,steel,tail);mesh(sphere,black,...points[j],.52,.52,.52,tail);}
    const sting=mesh(new THREE.ConeGeometry(.38,2.2,8),steel,0,6.2,-4.6,1,1,1,tail);sting.rotation.x=Math.PI;
    for(const leg of legs)batchActor(leg.limb);batchActor(tail);batchActor(root);
    const spine=mazePlan.routes.find(r=>r.sector===sector.number&&r.kind==='patrol-spine'),nestIndex=spine.points.findIndex(p=>p[0]===site.x&&p[1]===site.z),path=spine.points.slice(0,nestIndex+1).reverse();
    creatures.push({root,legs,tail,x:root.position.x,z:root.position.z,phase:range(0,6.28),travel:side<0?0:35,path,sector:sector.number,c:collider()});
  }

  // Local precipitation keeps the GPU budget independent of the full maze area.
  const rainPositions=new Float32Array(11000*6);
  for(let i=0;i<11000;i++){const n=i*6,x=range(-85,85),y=range(0,95),z=range(-85,85);rainPositions.set([x,y,z,x-1.2,y+2.8,z+.35],n);}
  const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
  const rainMat=new THREE.LineBasicMaterial({color:'#b7d6df',transparent:true,opacity:.3,depthWrite:false});
  const rain=new THREE.LineSegments(rainGeo,rainMat);rain.frustumCulled=false;scene.add(rain);
  const cloudCanvas=document.createElement('canvas');cloudCanvas.width=cloudCanvas.height=128;const ctx=cloudCanvas.getContext('2d'),g=ctx.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'#ffffffbb');g.addColorStop(.5,'#ffffff77');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const cloudMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cloudCanvas),transparent:true,opacity:.08,depthWrite:false,side:THREE.DoubleSide,color:'#c0c9ce',fog:false});
  const clouds=[];for(let i=0;i<64;i++){const m=mesh(new THREE.PlaneGeometry(1,1),cloudMat,((i%8)-3.5)*330+range(-60,60),range(190,250),(Math.floor(i/8)-3.5)*330+range(-60,60),range(620,900),range(560,790));m.rotation.x=-Math.PI/2;m.castShadow=false;clouds.push(m);}
  const lightning=new THREE.Group();scene.add(lightning);const boltMat=new THREE.LineBasicMaterial({color:'#e9f3ff',transparent:true,opacity:0});
  for(let b=0;b<3;b++){const points=[];for(let j=0;j<14;j++)points.push(new THREE.Vector3(range(-10,10)+b*4,220-j*14,range(-9,9)));lightning.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),boltMat));}
  const lightningLight=new THREE.DirectionalLight('#c4deff',0);lightningLight.position.set(0,300,0);scene.add(lightningLight);
  const hazeUniform={value:0},heatUniform={value:0};
  // A subtle refractive heat ripple is drawn only in the sky and distance.
  sky.material.onBeforeCompile=shader=>{shader.uniforms.heatAmount=heatUniform;shader.uniforms.hazeTime=hazeUniform;shader.fragmentShader='uniform float heatAmount; uniform float hazeTime;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('vec3 direction = normalize( vWorldPosition - cameraPosition );','vec3 direction = normalize( vWorldPosition - cameraPosition );\ndirection.y += sin(direction.x*140.0+hazeTime*2.0)*.0018*heatAmount;');};

  function obstructed(c,player,padding=2){return player.x+padding>c.minX&&player.x-padding<c.maxX&&player.z+padding>c.minZ&&player.z-padding<c.maxZ;}
  function notify(){window.dispatchEvent(new Event('glade:maze-change'));}
  function shiftMaze(){reconfigurations++;for(let i=0;i<shutters.length;i++)shutters[i].target=(i+reconfigurations)%3===0?0:1;}
  function setWeather(value){if(!CLIMATES[value])return;weather=value;atmosphere.select(value);const select=document.getElementById('weather');if(select)select.value=value;}
  let isNight=false;
  function update(time,dt,mode,player,paused){
    const activeDt=paused?0:dt;weatherElapsed+=activeDt;lastTime=weatherElapsed;if(dayCycle&&!paused)clock+=activeDt;
    if(autoWeather&&weatherElapsed>nextWeather&&atmosphere.phase==='stable'){const choices=Object.keys(CLIMATES).filter(key=>key!==weather);setWeather(choices[Math.floor(random()*choices.length)]);nextWeather=weatherElapsed+range(160,260);}
    const c=atmosphere.update(activeDt),inRoom=mode==='control';
    const cycle=dailyCycle(clock);activeSection=cycle.section;
    if(cycle.phase>=215&&shiftedDay!==cycle.dayIndex){shiftMaze();shiftedDay=cycle.dayIndex;}
    const openness=gateOpenness(clock,gateMode);
    for(const gate of entrances){
      const proposed=THREE.MathUtils.damp(gate.openness,openness,.5,activeDt);let blocked=false;
      const moving=Math.abs(proposed-gate.openness)>.0004;gate.dust.material.opacity=THREE.MathUtils.damp(gate.dust.material.opacity,moving?.5:0,2,dt);gate.dust.position.y=Math.sin(clock)*.25;
      if(moving&&weatherElapsed>nextShadowUpdate){renderer.shadowMap.needsUpdate=true;nextShadowUpdate=weatherElapsed+.4;}
      for(const leaf of gate.leaves){const local=leaf.sign*(3+proposed*6),x=gate.root.position.x+Math.cos(gate.angle)*local,z=gate.root.position.z+Math.sin(gate.angle)*local;bound(leaf.c,x,z,gate.side%2?15:6,gate.side%2?6:15,0,100);if(proposed<gate.openness&&obstructed(leaf.c,player))blocked=true;}
      if(!blocked)gate.openness=proposed;
      for(const leaf of gate.leaves){leaf.mesh.position.x=leaf.sign*(3+gate.openness*6);bound(leaf.c,gate.root.position.x+Math.cos(gate.angle)*leaf.mesh.position.x,gate.root.position.z+Math.sin(gate.angle)*leaf.mesh.position.x,gate.side%2?15:6,gate.side%2?6:15,0,100);}
      const closed=gate.openness<.14;
      if(closed!==gate.closed){gate.closed=closed;const M=WORLD.mid,MIN=WORLD.clearMin,MAX=WORLD.clearMax;const [col,row,d]=[[M,MIN,0],[MAX,M,1],[M,MAX,2],[MIN,M,3]][gate.side];setMazeEdge(cells,WORLD.size,col,row,d,closed);notify();}
    }
    // A new module cannot open until the previous module has fully closed.
    const previousStillOpen=sectionDoors.some(g=>g.sector.number!==activeSection&&g.openness>.02);
    for(const door of sectionDoors){
      const selected=door.sector.number===activeSection,target=selected&&!previousStillOpen?gateOpenness(clock):0;
      const candidate=THREE.MathUtils.damp(door.openness,target,.65,activeDt);let blocked=false;
      for(const leaf of door.leaves){const local=leaf.sign*(2.2+candidate*5),x=door.g.x+(door.g.horizontal?local:0),z=door.g.z+(door.g.horizontal?0:-local);bound(leaf.c,x,z,door.g.horizontal?4.4:2.2,door.g.horizontal?2.2:4.4,0,34);if(candidate<door.openness&&obstructed(leaf.c,player))blocked=true;}
      if(!blocked)door.openness=candidate;
      for(const leaf of door.leaves){leaf.mesh.position.x=leaf.sign*(2.2+door.openness*5);bound(leaf.c,door.g.x+(door.g.horizontal?leaf.mesh.position.x:0),door.g.z+(door.g.horizontal?0:-leaf.mesh.position.x),door.g.horizontal?4.4:2.2,door.g.horizontal?2.2:4.4,0,34);}
      const closed=door.openness<.14;if(closed!==door.closed){door.closed=closed;setMazeEdge(cells,WORLD.size,door.g.col,door.g.row,door.g.direction,closed);notify();}
    }
    for(const shutter of shutters){
      const candidate=THREE.MathUtils.damp(shutter.open,shutter.target,.34,activeDt),xx=shutter.x+(shutter.d===2?candidate*10:0),zz=shutter.z+(shutter.d===1?candidate*10:0);
      bound(shutter.c,xx,zz,shutter.d===1?1.5:10,shutter.d===1?10:1.5);
      if(!(candidate<shutter.open&&obstructed(shutter.c,player,3)))shutter.open=candidate;
      shutter.mesh.position.set(shutter.x+(shutter.d===2?shutter.open*10:0),21,shutter.z+(shutter.d===1?shutter.open*10:0));
      bound(shutter.c,shutter.mesh.position.x,shutter.mesh.position.z,shutter.d===1?1.5:10,shutter.d===1?10:1.5);
      const closed=shutter.open<.8;if(closed!==shutter.closed){shutter.closed=closed;setMazeEdge(cells,WORLD.size,shutter.col,shutter.row,shutter.d,closed);notify();}
    }
    sectionSeven.update(clock,dt,player,paused);
    for(const creature of creatures){
      const active=creature.sector===activeSection&&gateOpenness(clock)>.8,t=(active?clock*.55:0)+creature.phase;
      if(active)creature.travel+=activeDt*2.8;else creature.travel=THREE.MathUtils.damp(creature.travel,0,.7,activeDt);
      const at=samplePatrolPath(creature.path,creature.travel);creature.root.position.set(at.x,Math.sin(t*2)*.12,at.z);creature.root.rotation.y=at.yaw;
      for(const leg of creature.legs){leg.limb.rotation.x=active?Math.sin(t*2+leg.phase)*.22:0;leg.limb.rotation.z=active?Math.cos(t*2+leg.phase)*.12:0;}creature.tail.rotation.x=Math.sin(t*.5)*.12;
      bound(creature.c,at.x,at.z,6,6,0,9);
    }
    const day=(clock%360)/360;isNight=day>.65&&day<.93;const night=dayCycle?(1-THREE.MathUtils.smoothstep(day,.57,.69))+THREE.MathUtils.smoothstep(day,.93,1):1;
    sun.intensity=THREE.MathUtils.damp(sun.intensity,inRoom?.2:c.sun*(.05+.95*night),2,dt);
    hemi.intensity=THREE.MathUtils.damp(hemi.intensity,inRoom?.2:1.5*(.2+.8*night),2,dt);roomFill.intensity=inRoom?1.1:0;
    renderer.toneMappingExposure=THREE.MathUtils.damp(renderer.toneMappingExposure,inRoom?1:c.exposure,2,dt);
    if(scene.fog){scene.fog.color.lerp(new THREE.Color(isNight?'#18232c':c.sky),dt);scene.fog.density=inRoom?0:scene.fog.density;}
    sky.visible=!inRoom;sky.material.uniforms.turbidity.value=c.turbidity;sky.material.uniforms.rayleigh.value=isNight?.01:c.rayleigh;
    const sunAngle=dayCycle?Math.max(-.3,Math.sin(day*Math.PI*2)):.8;sky.material.uniforms.sunPosition.value.set(-200,sunAngle*380,200);
    cloudMat.opacity=c.cloud;cloudMat.color.set(c.cloudColor);
    for(let i=0;i<clouds.length;i++){clouds[i].position.x+=dt*c.wind*1.5;if(clouds[i].position.x>1450)clouds[i].position.x=-1450;clouds[i].visible=!inRoom;}
    const rainCount=Math.round(c.rain);rain.visible=rainCount>0&&!inRoom;rainGeo.setDrawRange(0,rainCount*2);rain.position.set(camera.position.x,Math.max(0,camera.position.y-20),camera.position.z);
    if(rain.visible){for(let i=0;i<rainCount;i++){const n=i*6;rainPositions[n]-=dt*c.wind*3;rainPositions[n+1]-=dt*(18+30*c.storm);if(rainPositions[n+1]<-8){rainPositions[n+1]=95;rainPositions[n]=range(-85,85);}if(rainPositions[n]<-85)rainPositions[n]=85;rainPositions[n+3]=rainPositions[n]-c.wind*.4;rainPositions[n+4]=rainPositions[n+1]+(1.1+2.6*c.storm);rainPositions[n+5]=rainPositions[n+2]+.35;}rainGeo.attributes.position.needsUpdate=true;}
    if(c.storm>.25&&rainCount>3000&&c.cloud>.85&&!inRoom&&weatherElapsed>nextBolt){flash=1;nextBolt=weatherElapsed+range(9,22);const a=range(0,6.28);lightning.position.set(camera.position.x+Math.sin(a)*280,0,camera.position.z+Math.cos(a)*280);}
    flash=Math.max(0,flash-dt*2.2);boltMat.opacity=flash;lightningLight.intensity=!inRoom?flash*7:0;lightning.visible=flash>0&&!inRoom;
    const underwater=mode==='walk'&&camera.position.y<.08&&Math.hypot((player.x-POND.x)/POND.rx,(player.z-POND.z)/POND.rz)<1;
    document.body.classList.toggle('underwater',underwater);document.body.classList.toggle('extreme-heat',c.heat>.005&&!inRoom);document.body.style.setProperty('--heat-strength',c.heat.toFixed(3));
    if(underwater&&scene.fog){scene.fog.color.set('#24534c');scene.fog.density=.095;}
    hazeUniform.value=time;heatUniform.value=c.heat;
    if(inRoom&&time>feedTime){
      feedTime=time+.4;const pending=feeds.filter(f=>!f.initialized),updates=pending.length?pending:[feeds[feedIndex++%feeds.length]];for(const feed of updates){if(!feed)continue;feed.initialized=true;const savedSun=sun.intensity,savedHemi=hemi.intensity;sun.intensity=c.sun*(isNight?.1:1);hemi.intensity=isNight?.3:1.5;const target=renderer.getRenderTarget(),savedFog=scene.fog,savedSky=sky.visible,savedRain=rain.visible;const visibility=worldChunks.map(chunk=>chunk.mesh.visible);for(const chunk of worldChunks){const dx=chunk.x-feed.camera.position.x,dz=chunk.z-feed.camera.position.z;chunk.mesh.visible=dx*dx+dz*dz<600*600;}room.visible=false;rain.visible=false;sky.visible=true;scene.fog=new THREE.FogExp2(isNight?'#18232c':c.sky,c.fog);renderer.setRenderTarget(feed.target);renderer.clear();renderer.render(scene,feed.camera);renderer.setRenderTarget(target);scene.fog=savedFog;room.visible=true;worldChunks.forEach((chunk,i)=>chunk.mesh.visible=visibility[i]);sky.visible=savedSky;rain.visible=savedRain;sun.intensity=savedSun;hemi.intensity=savedHemi;}
    }
    const status=document.getElementById('pause-status');if(status&&!status.closest('[hidden]'))status.textContent=`Dia ${dailyCycle(clock).day} / Se??o ${activeSection} / ${isNight?'Noite':'Dia'} / ${reconfigurations} reconfigura??es`;

  }
  return {update,setWeather,shiftMaze,returnPosition,interact(player,mode){return mode==='walk'&&sectionSeven.interact(player);},submitExitCode:sectionSeven.submit,floorHeight:(x,z)=>sectionSeven.floorHeight(x,z)??bridgeFloorHeight(x,z),reachedExit:sectionSeven.reachedExit,advanceDay(){clock=(Math.floor(clock/360)+1)*360+15;},rememberPosition(p){returnPosition.copy(p);},setAutoWeather(v){autoWeather=v;nextWeather=lastTime+75;},setDayCycle(v){dayCycle=v;},setGateMode(v){gateMode=v;},setTime(v){clock=Math.floor(clock/360)*360+v*360;nextShift=clock+90;},fogDensity(mode){return mode==='control'?0:camera.position.y>220?.0002:atmosphere.state.fog;},collides(x,z,feetY,radius,height){return dynamicColliders.some(c=>intersectsPanel(c,x,z,feetY,radius,height));},get status(){return {day:dailyCycle(clock).day,activeSection,sectionDoors:sectionDoors.map(d=>({number:d.sector.number,openness:d.openness,closed:d.closed})),exit:sectionSeven.status,weather,weatherPhase:atmosphere.phase,weatherRemaining:Math.round(atmosphere.remaining),weatherState:atmosphere.state,gateMode,clock,night:isNight,entrances:entrances.map(g=>({openness:g.openness,closed:g.closed})),movingWalls:shutters.length,reconfigurations,cameras:feeds.length,grievers:creatures.length};}};
}
