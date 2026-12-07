import * as THREE from 'three';
import { WORLD, POND, sectors, sectorSites, PLAYER_SCENE_HEIGHT } from './locations.js';
import { gateOpenness, intersectsPanel, setMazeEdge } from './maze-dynamics.js';

import { CLIMATES, createWeatherTransition } from './weather-transition.js';

export function createImmersion({scene,renderer,camera,sun,sky,concrete,darkConcrete,box,cells,random,range,worldChunks}) {
  const dynamicColliders=[],entrances=[],shutters=[],feeds=[],creatures=[];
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
  function collider(){const c={minX:0,maxX:0,minZ:0,maxZ:0,minY:0,maxY:92,active:false};dynamicColliders.push(c);return c;}
  function bound(c,x,z,w,d,minY=0,maxY=92){Object.assign(c,{minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY,maxY,active:true});}
  const cylinder=new THREE.CylinderGeometry(1,1,1,10);
  function beam(a,b,r,mat,parent=scene){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),v=end.clone().sub(start),mid=start.clone().add(end).multiplyScalar(.5);const m=mesh(cylinder,mat,mid.x,mid.y,mid.z,r,v.length(),r,parent);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;}

  // Two full-height concrete leaves disappear sideways into the perimeter.
  for(let side=0;side<4;side++){
    const angle=side*Math.PI/2,root=new THREE.Group();root.position.set(Math.sin(angle)*WORLD.clearingHalf,0,-Math.cos(angle)*WORLD.clearingHalf);root.rotation.y=-angle;scene.add(root);
    for(const x of [-8.6,8.6]){block(darkConcrete,x,46,0,3.2,92,6,root);block(steel,x,38,-1.6,.22,76,.4,root);}
    block(concrete,0,84,0,20,16,6,root);
    const leaves=[-1,1].map(sign=>({sign,mesh:block(concrete,sign*10.8,38,0,6.7,76,3.8,root),c:collider()}));
    entrances.push({root,leaves,angle,openness:1,closed:false,side});
    block(steel,0,.06,0,16,.12,4,root);
  }

  // Sliding sector bulkheads are chosen only on existing passages, outside sites.
  for(let row=3;row<WORLD.size-3&&shutters.length<24;row+=4)for(let col=3;col<WORLD.size-3&&shutters.length<24;col+=7){
    const x=(col-WORLD.mid)*16,z=(row-WORLD.mid)*16;
    if(Math.max(Math.abs(x),Math.abs(z))<230||sectorSites.some(s=>Math.abs(s.x-x)<s.w/2+24&&Math.abs(s.z-z)<s.d/2+24)||random()>.25)continue;
    const d=!cells[row*WORLD.size+col].walls[1]?1:!cells[row*WORLD.size+col].walls[2]?2:-1;if(d<0)continue;
    const xx=x+(d===1?8:0),zz=z+(d===2?8:0),m=block(concrete,xx,-46,zz,d===1?2.5:16,92,d===1?16:2.5);
    shutters.push({mesh:m,c:collider(),x:xx,z:zz,col,row,d,open:1,target:1,closed:false});
  }

  // Tiny recessed lenses are mounted on actual walls, well above eye level.
  const lensGeo=new THREE.SphereGeometry(1,10,8);
  for(const sector of sectors){
    const site=sector.sites[2],candidates=[];
    for(let row=1;row<WORLD.size-1;row++)for(let col=1;col<WORLD.size-1;col++){
      const x=(col-WORLD.mid)*16,z=(row-WORLD.mid)*16;
      if(Math.hypot(x-site.x,z-site.z)>115)continue;
      if(cells[row*WORLD.size+col].walls[0]&&site.z>z)candidates.push({x,z:z-6.65,d:Math.hypot(x-site.x,z-8-site.z)});
    }
    const mount=candidates.sort((a,b)=>a.d-b.d)[0];if(!mount)continue;
    block(black,mount.x,70,mount.z,.72,.46,.42);
    mesh(lensGeo,glass,mount.x,69.97,mount.z+.24,.105,.105,.07);
    for(let j=0;j<3;j++)block(darkConcrete,mount.x,70.15+j*.13,mount.z+.25,.95,.065,.55);
    const view=new THREE.PerspectiveCamera(63,16/9,.2,480);view.position.set(mount.x,69.9,mount.z+.4);view.lookAt(site.x,5,site.z);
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

  // Organic bodies, articulated spider limbs, pistons, mandibles and a stinger.
  const sphere=new THREE.SphereGeometry(1,18,12);
  for(const site of [sectors[6].sites[1],sectors[6].sites[3],sectors[6].sites[4]])for(const side of [-1,1]){
    const root=new THREE.Group();root.position.set(site.x+side*25,0,site.z);scene.add(root);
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
    creatures.push({root,legs,tail,x:root.position.x,z:root.position.z,phase:range(0,6.28),c:collider()});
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
    if(clock>nextShift){shiftMaze();nextShift=clock+90;}
    const openness=gateOpenness(clock,gateMode);
    for(const gate of entrances){
      const proposed=THREE.MathUtils.damp(gate.openness,openness,.5,dt);
      let blocked=false;
      for(const leaf of gate.leaves){const local=leaf.sign*(3.35+proposed*7.5),x=gate.root.position.x+Math.cos(gate.angle)*local,z=gate.root.position.z+Math.sin(gate.angle)*local;bound(leaf.c,x,z,gate.side%2?3.8:6.7,gate.side%2?6.7:3.8);if(proposed<gate.openness&&obstructed(leaf.c,player))blocked=true;}
      if(!blocked)gate.openness=proposed;
      for(const leaf of gate.leaves){leaf.mesh.position.x=leaf.sign*(3.35+gate.openness*7.5);const x=gate.root.position.x+Math.cos(gate.angle)*leaf.mesh.position.x,z=gate.root.position.z+Math.sin(gate.angle)*leaf.mesh.position.x;bound(leaf.c,x,z,gate.side%2?3.8:6.7,gate.side%2?6.7:3.8);}
      const closed=gate.openness<.14;
      if(closed!==gate.closed){gate.closed=closed;const M=WORLD.mid,MIN=WORLD.clearMin,MAX=WORLD.clearMax;const [col,row,d]=[[M,MIN,0],[MAX,M,1],[M,MAX,2],[MIN,M,3]][gate.side];setMazeEdge(cells,WORLD.size,col,row,d,closed);notify();}
    }
    for(const shutter of shutters){
      bound(shutter.c,shutter.x,shutter.z,shutter.d===1?2.5:16,shutter.d===1?16:2.5,0,Math.max(0,(1-shutter.open)*92));
      if(!(shutter.target<shutter.open&&obstructed(shutter.c,player,3)))shutter.open=THREE.MathUtils.damp(shutter.open,shutter.target,.34,activeDt);
      shutter.mesh.position.y=46-shutter.open*92;shutter.c.maxY=Math.max(0,(1-shutter.open)*92);shutter.c.active=shutter.c.maxY>.1;
      const closed=shutter.c.maxY>1;if(closed!==shutter.closed){shutter.closed=closed;setMazeEdge(cells,WORLD.size,shutter.col,shutter.row,shutter.d,closed);notify();}
    }
    for(const creature of creatures){const t=clock*.55+creature.phase;creature.root.position.z=creature.z+Math.sin(t*.28)*13;creature.root.position.y=Math.sin(t*2)*.16;creature.root.rotation.y=Math.cos(t*.28)>0?0:Math.PI;for(const leg of creature.legs){leg.limb.rotation.x=Math.sin(t*2+leg.phase)*.22;leg.limb.rotation.z=Math.cos(t*2+leg.phase)*.12;}creature.tail.rotation.x=Math.sin(t*.5)*.12;bound(creature.c,creature.root.position.x,creature.root.position.z,6,12,0,9);}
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
      feedTime=time+.12;const pending=feeds.filter(f=>!f.initialized),updates=pending.length?pending:[feeds[feedIndex++%feeds.length]];for(const feed of updates){if(!feed)continue;feed.initialized=true;const savedSun=sun.intensity,savedHemi=hemi.intensity;sun.intensity=c.sun*(isNight?.1:1);hemi.intensity=isNight?.3:1.5;const target=renderer.getRenderTarget(),savedFog=scene.fog,savedSky=sky.visible,savedRain=rain.visible;const visibility=worldChunks.map(chunk=>chunk.mesh.visible);for(const chunk of worldChunks)chunk.mesh.visible=true;room.visible=false;rain.visible=false;sky.visible=true;scene.fog=new THREE.FogExp2(isNight?'#18232c':c.sky,c.fog);renderer.setRenderTarget(feed.target);renderer.clear();renderer.render(scene,feed.camera);renderer.setRenderTarget(target);scene.fog=savedFog;room.visible=true;worldChunks.forEach((chunk,i)=>chunk.mesh.visible=visibility[i]);sky.visible=savedSky;rain.visible=savedRain;sun.intensity=savedSun;hemi.intensity=savedHemi;}
    }
    const status=document.getElementById('pause-status');if(status&&!status.closest('[hidden]'))status.textContent=`${isNight?'Noite':'Dia'} · ${reconfigurations} reconfigurações · ${feeds.length} câmeras nos setores`;
  }
  return {update,setWeather,shiftMaze,returnPosition,rememberPosition(p){returnPosition.copy(p);},setAutoWeather(v){autoWeather=v;nextWeather=lastTime+75;},setDayCycle(v){dayCycle=v;},setGateMode(v){gateMode=v;},setTime(v){clock=v*360;nextShift=clock+90;},fogDensity(mode){return mode==='control'?0:camera.position.y>220?.0002:atmosphere.state.fog;},collides(x,z,feetY,radius,height){return dynamicColliders.some(c=>intersectsPanel(c,x,z,feetY,radius,height));},get status(){return {weather,weatherPhase:atmosphere.phase,weatherRemaining:Math.round(atmosphere.remaining),weatherState:atmosphere.state,gateMode,clock,night:isNight,entrances:entrances.map(g=>({openness:g.openness,closed:g.closed})),movingWalls:shutters.length,reconfigurations,cameras:feeds.length,grievers:creatures.length};}};
}
