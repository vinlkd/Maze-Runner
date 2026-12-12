import * as THREE from 'three';
import { WORLD, PLAYER_SCENE_HEIGHT, BUILDING_SCALE_XZ, BUILDING_SCALE_Y, settlement } from './locations.js';
import { buildFarm } from './farm.js';
import { buildSectorArchitecture } from './sector-architecture.js';

export function buildArchitecture(worldScene, kit) {
  const { box, timber, bark, concrete, darkConcrete, roofMat, rockMat, foliage, texture, range, random } = kit;
  const ramps=[], upperFloors=[], ceilings=[],beds=[],actions=new Map();
  let activeSite=null;
  const buildingGroups=new Map(),sx=BUILDING_SCALE_XZ,sy=BUILDING_SCALE_Y;
  const site=id=>{activeSite=settlement.find(s=>s.id===id);return activeSite;};
  const scene={add(object){
    if(!buildingGroups.has(activeSite.id)){
      const group=new THREE.Group();
      // Transform around each building center, preserving the settlement layout.
      group.matrix.makeTranslation(activeSite.x,0,activeSite.z);
      group.matrix.multiply(new THREE.Matrix4().makeScale(sx,sy,sx));
      group.matrix.multiply(new THREE.Matrix4().makeTranslation(-activeSite.x,0,-activeSite.z));
      group.matrixAutoUpdate=false;worldScene.add(group);buildingGroups.set(activeSite.id,group);
    }
    buildingGroups.get(activeSite.id).add(object);
  }};
  const scaledX=(x,site)=>site.x+(x-site.x)*sx,scaledZ=(z,site)=>site.z+(z-site.z)*sx;
  function addCollider(x,z,w,d,minY=0,maxY=Infinity){kit.addCollider(scaledX(x,activeSite),scaledZ(z,activeSite),w*sx,d*sx,minY*sy,maxY*sy);}

  const steel=new THREE.MeshStandardMaterial({color:'#48534b',metalness:.7,roughness:.55});
  const rust=new THREE.MeshStandardMaterial({color:'#725443',metalness:.45,roughness:.9});
  const fabricMap=texture(256,(ctx,n)=>{ctx.fillStyle='#b0a98b';ctx.fillRect(0,0,n,n);for(let i=0;i<n;i+=3){ctx.strokeStyle=i%2?'#ded5b744':'#6b685544';ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,n);ctx.moveTo(0,i);ctx.lineTo(n,i);ctx.stroke();}},4);
  const cloth=new THREE.MeshStandardMaterial({map:fabricMap,bumpMap:fabricMap,bumpScale:.018,color:'#c3bc9d',roughness:.95,side:THREE.DoubleSide});
  const whiteCloth=cloth.clone();whiteCloth.color.set('#c5c6ae');
  const darkSoil=new THREE.MeshStandardMaterial({color:'#453c2c',roughness:1});
  const cropMaterial=new THREE.MeshStandardMaterial({color:'#637e36',roughness:1});
  const water=new THREE.MeshPhysicalMaterial({color:'#476e66',metalness:.25,roughness:.18,clearcoat:1});
  const strawMap=texture(512,(ctx,s)=>{ctx.fillStyle='#8a7a50';ctx.fillRect(0,0,s,s);for(let i=0;i<13000;i++){ctx.strokeStyle=['#c4b07c88','#60563888','#92855599'][i%3];ctx.lineWidth=range(.5,2);const x=random()*s,y=random()*s;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+range(-7,7),y+range(12,60));ctx.stroke();}},3);
  const thatch=new THREE.MeshStandardMaterial({map:strawMap,bumpMap:strawMap,bumpScale:.2,roughness:1,side:THREE.DoubleSide});
  const amber=new THREE.MeshStandardMaterial({color:'#e0bc72',emissive:'#d8a452',emissiveIntensity:.7,roughness:.4});
  const constructionCounts={};
  function block(x,y,z,w,h,d,mat=timber,collide=false){const m=new THREE.Mesh(box,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;scene.add(m);if(collide)addCollider(x,z,w,d,y-h/2,y+h/2);return m;}
  function cylinder(x,y,z,r1,r2,h,mat=timber,sides=10){const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,h,sides),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m;}
  function beam(a,b,r=.13,mat=timber){const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),v=vb.clone().sub(va);const m=cylinder(0,0,0,r,r*.85,v.length(),mat,8);m.position.copy(va).add(vb).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;}
  function sign(){ /* Locations are named only in the pause menu. */ }
  function roof(x,z,w,d,eave,rise,mat=thatch){
    ceilings.push({x,z,w,d,y:eave,rise,site:activeSite});
    for(const side of [-1,1]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,eave+rise,-d/2,side*w/2,eave,-d/2,0,eave+rise,d/2,side*w/2,eave,d/2],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));g.setIndex(side===1?[0,2,1,1,2,3]:[0,1,2,1,3,2]);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.position.set(x,0,z);m.castShadow=m.receiveShadow=true;scene.add(m);}
    beam([x,eave+rise,z-d/2-.3],[x,eave+rise,z+d/2+.3],.22);
    for(const zz of [z-d/2+.6,z+d/2-.6])for(const side of [-1,1])beam([x,eave+rise-.2,zz],[x+side*w/2,eave-.2,zz],.16);
  }
  function shell(id,{w,d,h=4.8,open=false,mat=thatch,front=1}={}){
    const s=site(id),x=s.x,z=s.z;w??=s.w;d??=s.d;constructionCounts[id]=1;
    for(let i=0;i<=Math.ceil(w/4);i++){const xx=x-w/2+i*w/Math.ceil(w/4);for(const zz of [z-d/2,z+d/2])cylinder(xx,h/2,zz,.19,.13,h,bark);}
    for(const xx of [x-w/2,x+w/2]){beam([xx,h-.1,z-d/2],[xx,h-.1,z+d/2],.2);beam([xx,.5,z-d/2],[xx,h-.4,z-d/2+4],.12);}
    if(!open){
      // The front door and side windows remain open; collisions follow the walls.
      for(let i=0;i<Math.ceil(w/.38);i++){const xx=x-w/2+.19+i*.38;if(front!==-1||Math.abs(xx-x)>2)block(xx,h*.47,z-d/2,.31,h*.94,.14);if(front!==1||Math.abs(xx-x)>2)block(xx,h*.47,z+d/2,.31,h*.94,.14);}
      for(const xx of [x-w/2,x+w/2])for(let i=0;i<Math.ceil(d/.38);i++){const zz=z-d/2+.19+i*.38;const window=Math.abs(zz-z)<d*.28;block(xx,window?.65:h*.47,zz,.15,window?1.3:h*.94,.31);if(window)block(xx,h-.5,zz,.15,1,.31);}
      addCollider(x,z-front*d/2,w,.25);for(const xx of [x-w/2,x+w/2])addCollider(xx,z,.25,d);
      addCollider(x-w/4-1,z+front*d/2,w/2-2,.25);addCollider(x+w/4+1,z+front*d/2,w/2-2,.25);
    }
    roof(x,z,w+2,d+2,h,Math.min(4,w*.2),mat);
    sign(s.name,x,h*.82,z+d/2+.2,Math.min(8,w*.65));
    const lantern=cylinder(x+2.5,2.5,z+front*(d/2+.6),.18,.18,.5,steel,8);block(lantern.position.x,2.5,lantern.position.z,.23,.32,.23,amber);
    return s;
  }
  function table(x,z,w=5,d=1.8,y=1.05){w*=1.4;d*=1.4;block(x,y,z,w,.16,d);for(const xx of [x-w*.39,x+w*.39])for(const zz of [z-d*.32,z+d*.32])block(xx,y*.5,zz,.15,y,.15);addCollider(x,z,w,d,0,y+.08);}
  function bench(x,z,w=4.5){w*=1.4;block(x,.6,z,w,.2,1.16);for(const xx of [x-w*.38,x+w*.38])block(xx,.3,z,.15,.6,.5);}
  function crate(x,z,size=1.3,y=0){block(x,y+size/2,z,size,size,size,timber);for(const zz of [-1,1]){block(x,y+.15,z+zz*size*.505,size,.12,.05,darkConcrete);block(x,y+size-.15,z+zz*size*.505,size,.12,.05,darkConcrete);for(const xx of [-1,1])block(x+xx*size*.39,y+size/2,z+zz*size*.505,.12,size,.06);}}
  function barrel(x,z,y=0){const b=cylinder(x,y+.65,z,.48,.44,1.3,timber,12);for(const yy of [.2,1.05]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.485,.045,4,12),steel);ring.rotation.x=Math.PI/2;ring.position.set(x,y+yy,z);scene.add(ring);}return b;}
  function bed(x,z){
    beds.push({x,z,site:activeSite});
    block(x,.53,z,2.6,.14,5.4);block(x,.76,z,2.5,.3,5.2,whiteCloth);
    block(x,.95,z-1.7,2,.15,1.1,cloth);block(x,.96,z+.7,2.54,.08,3.1,cloth);
    for(const xx of [-1,1])for(const zz of [-2.2,2.2])block(x+xx,.25,z+zz,.26,.5,.26);
    addCollider(x,z,2.8,5.6,0,1.1);
  }
  function fence(x,z,w,d,h=1.6,mat=timber,gate=true){
    for(const side of [-1,1])for(let i=0;i<=Math.ceil(w/2.6);i++){const xx=x-w/2+i*w/Math.ceil(w/2.6);cylinder(xx,h/2,z+side*d/2,.12,.09,h,mat);}
    for(const side of [-1,1])for(let i=0;i<=Math.ceil(d/2.6);i++){const zz=z-d/2+i*d/Math.ceil(d/2.6);cylinder(x+side*w/2,h/2,zz,.12,.09,h,mat);}
    for(const y of [h*.4,h*.82]){beam([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],.08,mat);for(const side of [-1,1])beam([x+side*w/2,y,z-d/2],[x+side*w/2,y,z+d/2],.08,mat);if(gate){beam([x-w/2,y,z+d/2],[x-2,y,z+d/2],.08,mat);beam([x+2,y,z+d/2],[x+w/2,y,z+d/2],.08,mat);}else beam([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],.08,mat);}
    addCollider(x,z-d/2,w,.25);for(const side of [-1,1])addCollider(x+side*w/2,z,.25,d);if(gate){addCollider(x-w/4-1,z+d/2,w/2-2,.25);addCollider(x+w/4+1,z+d/2,w/2-2,.25);}else addCollider(x,z+d/2,w,.25);
  }

  // The Homestead: a large handmade hall with an accessible upper gallery.
  const home=shell('homestead',{h:9.8});
  block(home.x,5.6,home.z,home.w-.4,.32,home.d-.5);
  ceilings.push({site:home,x:home.x,z:home.z,w:home.w-.4,d:home.d-.5,y:5.44,rise:0});
  block(home.x,5.6,home.z+home.d/2+2,home.w+1,.28,4);
  for(let x=home.x-home.w/2;x<=home.x+home.w/2;x+=2)block(x,6.35,home.z+home.d/2+4,.12,1.5,.12);
  beam([home.x-home.w/2,7.1,home.z+home.d/2+4],[home.x+home.w/2,7.1,home.z+home.d/2+4],.1);
  const stairX=home.x+home.w/2+2.8,stairStart=home.z-7,stairEnd=home.z+home.d/2+4;
  for(let i=0;i<25;i++){const t=i/24;block(stairX,t*5.76,stairStart+t*(stairEnd-stairStart),3.5,.22,(stairEnd-stairStart)/24+.1);}
  for(const side of [-1,1])beam([stairX+side*1.75,1.1,stairStart],[stairX+side*1.75,6.85,stairEnd],.1);
  block(home.x+home.w/2+1.2,5.6,stairEnd-1,5,.3,3);
  ramps.push({minX:stairX-2,maxX:stairX+2,minZ:stairStart-1,maxZ:stairEnd+1,fromZ:stairStart,toZ:stairEnd,height:5.76});
  upperFloors.push({minX:home.x-home.w/2,maxX:home.x+home.w/2,minZ:home.z-home.d/2,maxZ:stairEnd,height:5.76});
  upperFloors.push({minX:home.x+home.w/2,maxX:stairX+2,minZ:stairEnd-3,maxZ:stairEnd+1,height:5.76});
  for(const x of [home.x-9,home.x+9]){table(x,home.z,4,2);bench(x,home.z+2);bench(x,home.z-2);}
  for(const x of [home.x-9,home.x+9])for(const z of [home.z-6,home.z+3]){const b=block(x,6.35,z,2.4,.55,3,cloth);b.userData.upperFurniture=true;}

  const kitchen=shell('kitchen',{open:true,h:4.9});
  block(kitchen.x-7,1.1,kitchen.z-4,5,2.2,3.2,darkConcrete,true);
  block(kitchen.x-7,2.9,kitchen.z-5,1.5,5.8,1.5,concrete);
  const oven=cylinder(kitchen.x-7,2.25,kitchen.z-4,1.2,.7,.65,rockMat,12);
  block(kitchen.x-7,1.5,kitchen.z-2.36,2,.7,.08,steel);
  table(kitchen.x+2,kitchen.z-4,9,2.3);table(kitchen.x+6,kitchen.z+2,5,2);
  for(let i=0;i<6;i++){const pot=cylinder(kitchen.x-2+i*1.4,1.5,kitchen.z-4,.38,.47,.6,steel,12);pot.castShadow=true;}
  for(let i=0;i<5;i++){barrel(kitchen.x-8+i*1.2,kitchen.z+4);crate(kitchen.x+7,kitchen.z-5,1.2,i%2*1.2);}

  const dining=shell('dining',{open:true,h:5.8});
  for(const x of [-8,0,8]){table(dining.x+x,dining.z,6,2.1);bench(dining.x+x,dining.z-2,6);bench(dining.x+x,dining.z+2,6);}
  for(let i=0;i<12;i++){const x=dining.x-10+i*1.7;beam([x,5.4,dining.z-6],[x+.2,5.2,dining.z+6],.035,steel);}

  // Three visually different sleeping huts, with furnishings through open doors.
  const dorm=site('dorms');constructionCounts.dorms=3;
  for(const [dx,dz,w,d,mat] of [[-9,-5,12,13,thatch],[8,-5,13,13,roofMat],[-9,12,12,10,thatch]]){
    const x=dorm.x+dx,z=dorm.z+dz;
    for(const xx of [-w/2,w/2])for(const zz of [-d/2,d/2])cylinder(x+xx,2.3,z+zz,.16,.12,4.6,bark);
    roof(x,z,w+2,d+2,4.6,2.6,mat);for(const xx of [-w/2,w/2]){block(x+xx,1.3,z,.17,2.6,d);addCollider(x+xx,z,.2,d);}block(x,1.8,z-d/2,w,3.6,.16);addCollider(x,z-d/2,w,.2);
    for(const xx of [-3,3]){bed(x+xx,z-3);bed(x+xx,z+3);}sign('Alojamento',x,3.8,z+d/2+.1,5);
    // Sagging cloth hammocks hanging between two posts.
    for(const side of [-1,1]){const hx=x+side*3;const shape=new THREE.PlaneGeometry(1.3,4,5,12);const p=shape.attributes.position;for(let i=0;i<p.count;i++){const yy=p.getY(i);p.setZ(i,-Math.cos(yy/4*Math.PI)*.6);}shape.computeVertexNormals();const hammock=new THREE.Mesh(shape,cloth);hammock.rotation.x=-Math.PI/2;hammock.position.set(hx,2.6,z);hammock.castShadow=true;scene.add(hammock);}
  }

  const medical=shell('medical',{h:4.8,mat:roofMat});
  for(const dx of [-7,-2.4,2.4,7])bed(medical.x+dx,medical.z-2);
  block(medical.x-6,1.6,medical.z-6,3,3.2,.8,whiteCloth,true);table(medical.x+4,medical.z+3,5,1.3);
  const medSign=sign('+',medical.x,4,medical.z+medical.d/2+.3,3,0,'#48604b');


  const workshop=shell('workshop',{open:true,h:5.5,mat:roofMat});
  table(workshop.x-3,workshop.z-4,12,2.4);table(workshop.x+6,workshop.z+2,5,2);
  for(let i=0;i<9;i++){block(workshop.x-8+i*1.7,3,workshop.z-8,.08,1.3,.1,steel);const tool=block(workshop.x-8+i*1.7,3.6,workshop.z-8,.5,.16,.12,steel);tool.rotation.z=i%2*.5;}
  for(let i=0;i<8;i++)beam([workshop.x-9+i*.6,.5,workshop.z+5],[workshop.x-9+i*.6,.7,workshop.z-3],.23,bark);
  cylinder(workshop.x+6,1,workshop.z+2,1,.6,.8,steel,8);for(let i=0;i<6;i++)crate(workshop.x+7,workshop.z-6+i*1.1,.9);

  const storage=shell('storage',{h:5.7,mat:roofMat});
  for(let row=0;row<3;row++)for(let col=0;col<5;col++){const x=storage.x-8+col*3,z=storage.z-5+row*4;if(col<3){crate(x,z,1.6);if(row!==1)crate(x,z,1.3,1.6);}else barrel(x,z);}

  const garden=site('garden');constructionCounts.garden=1;
  fence(garden.x,garden.z,garden.w,garden.d,1.1);
  const farm=buildFarm(scene,{box,timber,soil:kit.surfaces.soil,texture,range,random,windUniform:kit.windUniform},garden);

  const pens=site('pens');constructionCounts.pens=1;fence(pens.x,pens.z,pens.w,pens.d,1.8);
  beam([pens.x,1,pens.z-pens.d/2],[pens.x,1,pens.z+pens.d/2],.1);roof(pens.x+9,pens.z-7,13,10,3.3,1.7);
  for(const xx of [pens.x+3,pens.x+15])cylinder(xx,1.65,pens.z-10,.14,.1,3.3,bark);
  block(pens.x-10,.5,pens.z-9,5,1,1.2,timber,true);block(pens.x-10,1.02,pens.z-9,4.6,.03,.9,water);
  const animalMat=new THREE.MeshStandardMaterial({color:'#aa9275',roughness:1});
  for(let i=0;i<7;i++){const x=pens.x+range(-12,11),z=pens.z+range(-8,9);const body=new THREE.Mesh(new THREE.SphereGeometry(.8,10,7),animalMat);body.position.set(x,.95,z);body.scale.set(.6,.7,1.1);body.castShadow=true;scene.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.4,8,6),animalMat);head.position.set(x,1.3,z-.9);head.castShadow=true;scene.add(head);for(const xx of [-.25,.25])for(const zz of [-.5,.5])cylinder(x+xx,.4,z+zz,.07,.055,.8,animalMat,5);for(const side of [-1,1]){const ear=block(x+side*.3,1.55,z-.9,.25,.12,.2,animalMat);ear.rotation.z=side*.4;}}

  const barn=shell('barn',{h:7.5,mat:thatch,front:-1});
  for(const dx of [-11,-5,5,11])crate(barn.x+dx,barn.z-4,2.2);
  table(barn.x,barn.z+2,11,3,1.3);for(const dx of [-12,12])barrel(barn.x+dx,barn.z+4);
  const maps=shell('maproom',{h:4.5,mat:thatch,front:-1});
  table(maps.x,maps.z,10,7,1.1);
  const miniatureMaterial=new THREE.MeshStandardMaterial({color:'#bea777',roughness:1});
  // The model uses the same wall records as the full-size maze, including its square Glade.
  const modelScale=6/WORLD.radius/2,modelWalls=kit.mazeWalls;
  const model=new THREE.InstancedMesh(box,miniatureMaterial,modelWalls.length),dummy=new THREE.Object3D();
  modelWalls.forEach((wall,i)=>{dummy.position.set(maps.x+wall.x*modelScale,1.18+wall.sy*modelScale/2,maps.z+wall.z*modelScale);dummy.rotation.set(0,wall.ry||0,0);dummy.scale.set(wall.sx*modelScale,wall.sy*modelScale,wall.sz*modelScale);dummy.updateMatrix();model.setMatrixAt(i,dummy.matrix);});
  model.castShadow=model.receiveShadow=true;scene.add(model);
  block(maps.x,1.19,maps.z,WORLD.clearingHalf*2*modelScale,.03,WORLD.clearingHalf*2*modelScale,cropMaterial);
  for(let i=0;i<8;i++){block(maps.x-8+i*2.1,2,maps.z-7.4,1.4,2.2,.07,whiteCloth);for(let l=0;l<4;l++)block(maps.x-8+i*2.1,1.3+l*.4,maps.z-7.34,range(.5,1.2),.025,.01,timber);}
  actions.set('maproom',{prompt:'E · Examinar a maquete',inspect:[maps.x+6,PLAYER_SCENE_HEIGHT,maps.z-4.5],lookAt:[maps.x,1.3,maps.z],message:'Aberturas registradas: 7 - 1 - 5 - 2 - 6 - 4 - 8 - 3. Use a ordem no painel da c?mara suspensa.'});

  const tower=site('tower');constructionCounts.tower=1;
  const towerDeck=8.4,towerHalf=3.1;
  for(const xx of [-towerHalf,towerHalf])for(const zz of [-towerHalf,towerHalf]){cylinder(tower.x+xx,towerDeck/2,tower.z+zz,.22,.16,towerDeck,bark);addCollider(tower.x+xx,tower.z+zz,.5,.5);}
  for(const y of [2.5,5.2,7.8])for(const side of [-1,1]){beam([tower.x-towerHalf,y-1.2,tower.z+side*towerHalf],[tower.x+towerHalf,y+1.2,tower.z+side*towerHalf],.1);beam([tower.x+side*towerHalf,y-1.2,tower.z-towerHalf],[tower.x+side*towerHalf,y+1.2,tower.z+towerHalf],.1);}
  for(let i=0;i<20;i++)block(tower.x-3.4+i*.36,towerDeck-.12,tower.z,.34,.24,7);
  for(const side of [-1,1]){beam([tower.x-3.5,towerDeck+1.2,tower.z+side*3.5],[tower.x+3.5,towerDeck+1.2,tower.z+side*3.5],.085);beam([tower.x+side*3.5,towerDeck+1.2,tower.z-3.5],[tower.x+side*3.5,towerDeck+1.2,tower.z+3.5],.085);}
  for(const xx of [-3.3,3.3])for(const zz of [-3.3,3.3])cylinder(tower.x+xx,towerDeck+1.4,tower.z+zz,.11,.09,2.8,bark);
  roof(tower.x,tower.z,8,8,towerDeck+2.8,1.4);
  for(const xx of [-.8,.8])beam([tower.x+xx,.1,tower.z+3.5],[tower.x+xx,towerDeck,tower.z+3.5],.09);
  for(let i=0;i<38;i++)beam([tower.x-.8,.2+i*.22,tower.z+3.5],[tower.x+.8,.2+i*.22,tower.z+3.5],.06);
  upperFloors.push({site:tower,minX:tower.x-3.5,maxX:tower.x+3.5,minZ:tower.z-3.5,maxZ:tower.z+3.5,height:towerDeck});
  actions.set('tower',{at:[tower.x,tower.z+3.8],prompt:'E \u00b7 Subir no observatorio',destination:[tower.x,towerDeck+PLAYER_SCENE_HEIGHT,tower.z],return:[...tower.entry]});

  const slammer=site('slammer');constructionCounts.slammer=1;fence(slammer.x,slammer.z,slammer.w,slammer.d,2.7);
  for(const side of [-1,1])for(let i=0;i<18;i++){cylinder(slammer.x+side*4.5,1.4,slammer.z-4.5+i*.5,.09,.06,2.8,bark);if(Math.abs(-4.5+i*.5)>1.8)cylinder(slammer.x-4.5+i*.5,1.4,slammer.z+side*4.5,.09,.06,2.8,bark);}
  sign('O Xadrez',slammer.x,3.1,slammer.z+4.7,5);bench(slammer.x,slammer.z-3,5);

  const grove=site('grove');constructionCounts.grove=1;
  for(let i=0;i<11;i++){const x=grove.x-12+(i%4)*7,z=grove.z-8+Math.floor(i/4)*8;const stone=block(x,.65,z,.8,1.3,.35,rockMat);stone.rotation.z=range(-.12,.12);block(x,.04,z+1,.9,.08,1.8,darkSoil);}
  sign('Lembramos de vocês',grove.x,2.5,grove.z-13,9,Math.PI);
  for(const [x,z] of [[10,22],[17,29],[23,16]]){const log=cylinder(x,.4,z,.4,.35,5,bark);log.rotation.z=Math.PI/2;addCollider(x,z,5,.8,0,.8);}

  // The Box has a real cage, visible cargo, and an animated lift platform.
  const boxSite=site('box');constructionCounts.box=1;
  block(0,.12,0,14,.24,14,darkConcrete);for(const side of [-1,1]){block(side*6.3,.35,0,.7,.7,13,steel);block(0,.35,side*6.3,13,.7,.7,steel);}
  const lift=new THREE.Group();scene.add(lift);
  function liftPart(x,y,z,w,h,d,mat){const m=new THREE.Mesh(box,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;m.userData.dynamic=true;lift.add(m);return m;}
  liftPart(0,.4,0,11,.35,11,steel);
  for(const side of [-1,1]){for(let i=0;i<12;i++)liftPart(-5.3+i*.96,1.3,side*5.3,.055,1.8,.055,steel);liftPart(0,2.2,side*5.3,11,.1,.1,steel);for(let i=0;i<12;i++)liftPart(side*5.3,1.3,-5.3+i*.96,.055,1.8,.055,steel);liftPart(side*5.3,2.2,0,.1,.1,11,steel);}
  for(const [x,z] of [[-3,-3],[-1,-3],[3,-2]])liftPart(x,1.25,z,1.6,1.6,1.6,timber);
  for(const side of [-1,1])block(side*5.5,.2,0,.5,.4,11,roofMat);
  sign('WCKD · Caixa de suprimentos',0,.8,6.7,10);
  const liftAction={prompt:'E · Acionar a Caixa',target:0};actions.set('box',liftAction);

  // Keep collision surfaces and interaction positions aligned with scaled geometry.
  for(const c of ceilings){const center=c.site;c.x=scaledX(c.x,center);c.z=scaledZ(c.z,center);c.w*=sx;c.d*=sx;c.y*=sy;c.rise*=sy;delete c.site;}
  for(const b of beds){b.x=scaledX(b.x,b.site);b.z=scaledZ(b.z,b.site);delete b.site;}
  for(const floor of [...ramps,...upperFloors]){
    const center=floor.site||home;delete floor.site;
    floor.minX=scaledX(floor.minX,center);floor.maxX=scaledX(floor.maxX,center);
    floor.minZ=scaledZ(floor.minZ,center);floor.maxZ=scaledZ(floor.maxZ,center);floor.height*=sy;
    if('fromZ' in floor){floor.fromZ=scaledZ(floor.fromZ,center);floor.toZ=scaledZ(floor.toZ,center);}
  }
  for(const [id,action] of actions){const center=settlement.find(s=>s.id===id);
    for(const key of ['inspect','destination','lookAt'])if(action[key]){const p=action[key];p[0]=scaledX(p[0],center);p[2]=scaledZ(p[2],center);p[1]=key==='lookAt'?p[1]*sy:(p[1]-PLAYER_SCENE_HEIGHT)*sy+PLAYER_SCENE_HEIGHT;}
  }
  const sectorArchitecture=buildSectorArchitecture(worldScene,kit);
  for(const [id,action]of sectorArchitecture.actions)actions.set(id,action);
  Object.assign(constructionCounts,sectorArchitecture.counts);

  return {
    ramps,upperFloors,ceilings,beds,actions,constructionCounts,sectorArchitecture,farm,
    get liftHeight(){return lift.position.y*sy;},
    get liftTarget(){return liftAction.target*sy;},
    update(time,dt){sectorArchitecture.update(time,dt);lift.position.y=THREE.MathUtils.lerp(lift.position.y,liftAction.target,1-Math.exp(-dt*3));},
    interact(id){if(id==='box'){liftAction.target=liftAction.target>0?0:2.4;return liftAction.target>0?'A Caixa está subindo com os suprimentos.':'A Caixa está descendo.';}return sectorArchitecture.interact(id)||actions.get(id)?.message;},
  };
}
