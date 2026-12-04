import * as THREE from 'three';
import { WORLD, settlement, sectors } from './locations.js';

export function buildArchitecture(scene, kit) {
  const { box, timber, bark, concrete, darkConcrete, roofMat, rockMat, foliage, texture, range, random, addCollider } = kit;
  const ramps=[], upperFloors=[], actions=new Map();
  const site=id=>settlement.find(s=>s.id===id);
  const steel=new THREE.MeshStandardMaterial({color:'#48534b',metalness:.7,roughness:.55});
  const rust=new THREE.MeshStandardMaterial({color:'#725443',metalness:.45,roughness:.9});
  const cloth=new THREE.MeshStandardMaterial({color:'#b9b490',roughness:1,side:THREE.DoubleSide});
  const whiteCloth=cloth.clone();whiteCloth.color.set('#c5c6ae');
  const darkSoil=new THREE.MeshStandardMaterial({color:'#453c2c',roughness:1});
  const cropMaterial=new THREE.MeshStandardMaterial({color:'#637e36',roughness:1});
  const water=new THREE.MeshPhysicalMaterial({color:'#476e66',metalness:.25,roughness:.18,clearcoat:1});
  const strawMap=texture(512,(ctx,s)=>{ctx.fillStyle='#8a7a50';ctx.fillRect(0,0,s,s);for(let i=0;i<13000;i++){ctx.strokeStyle=['#c4b07c88','#60563888','#92855599'][i%3];ctx.lineWidth=range(.5,2);const x=random()*s,y=random()*s;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+range(-7,7),y+range(12,60));ctx.stroke();}},3);
  const thatch=new THREE.MeshStandardMaterial({map:strawMap,bumpMap:strawMap,bumpScale:.2,roughness:1,side:THREE.DoubleSide});
  const amber=new THREE.MeshStandardMaterial({color:'#e0bc72',emissive:'#d8a452',emissiveIntensity:.7,roughness:.4});
  const constructionCounts={};
  function block(x,y,z,w,h,d,mat=timber,collide=false){const m=new THREE.Mesh(box,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;scene.add(m);if(collide)addCollider(x,z,w,d);return m;}
  function cylinder(x,y,z,r1,r2,h,mat=timber,sides=10){const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,h,sides),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m;}
  function beam(a,b,r=.13,mat=timber){const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),v=vb.clone().sub(va);const m=cylinder(0,0,0,r,r*.85,v.length(),mat,8);m.position.copy(va).add(vb).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;}
  function sign(text,x,y,z,w=5,rotation=0,bg='#4f5943'){
    const map=texture(512,(ctx,s)=>{ctx.fillStyle=bg;ctx.fillRect(0,0,s,s);ctx.strokeStyle='#bfc2a080';ctx.lineWidth=5;ctx.strokeRect(13,160,486,190);ctx.fillStyle='#e1e0c4';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`600 ${text.length>21?28:text.length>14?37:48}px sans-serif`;ctx.fillText(text,256,256,460);});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.38),new THREE.MeshStandardMaterial({map,roughness:1,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rotation;scene.add(m);return m;
  }
  function roof(x,z,w,d,eave,rise,mat=thatch){
    for(const side of [-1,1]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,eave+rise,-d/2,side*w/2,eave,-d/2,0,eave+rise,d/2,side*w/2,eave,d/2],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));g.setIndex(side===1?[0,2,1,1,2,3]:[0,1,2,1,3,2]);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.position.set(x,0,z);m.castShadow=m.receiveShadow=true;scene.add(m);}
    beam([x,eave+rise,z-d/2-.3],[x,eave+rise,z+d/2+.3],.22);
    for(const zz of [z-d/2+.6,z+d/2-.6])for(const side of [-1,1])beam([x,eave+rise-.2,zz],[x+side*w/2,eave-.2,zz],.16);
  }
  function shell(id,{w,d,h=4.8,open=false,mat=thatch,front=-1}={}){
    const s=site(id),x=s.x,z=s.z;w??=s.w;d??=s.d;constructionCounts[id]=1;
    for(let i=0;i<=Math.ceil(w/4);i++){const xx=x-w/2+i*w/Math.ceil(w/4);for(const zz of [z-d/2,z+d/2])cylinder(xx,h/2,zz,.19,.13,h,bark);}
    for(const xx of [x-w/2,x+w/2]){beam([xx,h-.1,z-d/2],[xx,h-.1,z+d/2],.2);beam([xx,.5,z-d/2],[xx,h-.4,z-d/2+4],.12);}
    if(!open){
      // The front door and side windows remain open; collisions follow the walls.
      for(let i=0;i<Math.ceil(w/.38);i++){const xx=x-w/2+.19+i*.38;block(xx,h*.47,z-d/2,.31,h*.94,.14);if(Math.abs(xx-x)>2)block(xx,h*.47,z+d/2,.31,h*.94,.14);}
      for(const xx of [x-w/2,x+w/2])for(let i=0;i<Math.ceil(d/.38);i++){const zz=z-d/2+.19+i*.38;const window=Math.abs(zz-z)<d*.28;block(xx,window?.65:h*.47,zz,.15,window?1.3:h*.94,.31);if(window)block(xx,h-.5,zz,.15,1,.31);}
      addCollider(x,z-d/2,w,.25);for(const xx of [x-w/2,x+w/2])addCollider(xx,z,.25,d);
      addCollider(x-w/4-1,z+d/2,w/2-2,.25);addCollider(x+w/4+1,z+d/2,w/2-2,.25);
    }
    roof(x,z,w+2,d+2,h,Math.min(4,w*.2),mat);
    sign(s.name,x,h*.82,z+d/2+.2,Math.min(8,w*.65));
    const lantern=cylinder(x+2.5,2.5,z+d/2+.6,.18,.18,.5,steel,8);block(lantern.position.x,2.5,lantern.position.z,.23,.32,.23,amber);
    return s;
  }
  function table(x,z,w=5,d=1.8,y=1.05){block(x,y,z,w,.16,d);for(const xx of [x-w*.39,x+w*.39])for(const zz of [z-d*.32,z+d*.32])block(xx,y*.5,zz,.15,y,.15);addCollider(x,z,w,d);}
  function bench(x,z,w=4.5){block(x,.6,z,w,.2,.58);for(const xx of [x-w*.38,x+w*.38])block(xx,.3,z,.15,.6,.5);}
  function crate(x,z,size=1.3,y=0){block(x,y+size/2,z,size,size,size,timber);for(const zz of [-1,1]){block(x,y+.15,z+zz*size*.505,size,.12,.05,darkConcrete);block(x,y+size-.15,z+zz*size*.505,size,.12,.05,darkConcrete);for(const xx of [-1,1])block(x+xx*size*.39,y+size/2,z+zz*size*.505,.12,size,.06);}}
  function barrel(x,z,y=0){const b=cylinder(x,y+.65,z,.48,.44,1.3,timber,12);for(const yy of [.2,1.05]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.485,.045,4,12),steel);ring.rotation.x=Math.PI/2;ring.position.set(x,y+yy,z);scene.add(ring);}return b;}
  function bed(x,z){block(x,.53,z,1.3,.14,2.7);block(x,.76,z,1.25,.3,2.6,whiteCloth);block(x,.95,z-.85,1,.15,.55,cloth);block(x,.96,z+.35,1.27,.08,1.55,cloth);for(const xx of [-.5,.5])for(const zz of [-1.1,1.1])block(x+xx,.25,z+zz,.13,.5,.13);addCollider(x,z,1.4,2.8);}
  function fence(x,z,w,d,h=1.6,mat=timber,gate=true){
    for(const side of [-1,1])for(let i=0;i<=Math.ceil(w/2.6);i++){const xx=x-w/2+i*w/Math.ceil(w/2.6);cylinder(xx,h/2,z+side*d/2,.12,.09,h,mat);}
    for(const side of [-1,1])for(let i=0;i<=Math.ceil(d/2.6);i++){const zz=z-d/2+i*d/Math.ceil(d/2.6);cylinder(x+side*w/2,h/2,zz,.12,.09,h,mat);}
    for(const y of [h*.4,h*.82]){beam([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],.08,mat);for(const side of [-1,1])beam([x+side*w/2,y,z-d/2],[x+side*w/2,y,z+d/2],.08,mat);if(gate){beam([x-w/2,y,z+d/2],[x-2,y,z+d/2],.08,mat);beam([x+2,y,z+d/2],[x+w/2,y,z+d/2],.08,mat);}else beam([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],.08,mat);}
    addCollider(x,z-d/2,w,.25);for(const side of [-1,1])addCollider(x+side*w/2,z,.25,d);if(gate){addCollider(x-w/4-1,z+d/2,w/2-2,.25);addCollider(x+w/4+1,z+d/2,w/2-2,.25);}else addCollider(x,z+d/2,w,.25);
  }

  // The Homestead: a large handmade hall with an accessible upper gallery.
  const home=shell('homestead',{h:9.8});
  block(home.x,5.6,home.z,home.w-.4,.32,home.d-.5);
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
    for(const xx of [-3,3]){bed(x+xx,z-1.5);bed(x+xx,z+2.5);}sign('Alojamento',x,3.8,z+d/2+.1,5);
    // Sagging cloth hammocks hanging between two posts.
    for(const side of [-1,1]){const hx=x+side*3;const shape=new THREE.PlaneGeometry(1.3,4,5,12);const p=shape.attributes.position;for(let i=0;i<p.count;i++){const yy=p.getY(i);p.setZ(i,-Math.cos(yy/4*Math.PI)*.6);}shape.computeVertexNormals();const hammock=new THREE.Mesh(shape,cloth);hammock.rotation.x=-Math.PI/2;hammock.position.set(hx,2.6,z);hammock.castShadow=true;scene.add(hammock);}
  }

  const medical=shell('medical',{h:4.8,mat:roofMat});
  for(const dx of [-6,-2,2,6])bed(medical.x+dx,medical.z-2);
  block(medical.x-6,1.6,medical.z-6,3,3.2,.8,whiteCloth,true);table(medical.x+4,medical.z+3,5,1.3);
  const medSign=sign('+',medical.x,4,medical.z+medical.d/2+.3,3,0,'#48604b');
  medSign.material.color.set('#d5ded0');

  const workshop=shell('workshop',{open:true,h:5.5,mat:roofMat});
  table(workshop.x-3,workshop.z-4,12,2.4);table(workshop.x+6,workshop.z+2,5,2);
  for(let i=0;i<9;i++){block(workshop.x-8+i*1.7,3,workshop.z-8,.08,1.3,.1,steel);const tool=block(workshop.x-8+i*1.7,3.6,workshop.z-8,.5,.16,.12,steel);tool.rotation.z=i%2*.5;}
  for(let i=0;i<8;i++)beam([workshop.x-9+i*.6,.5,workshop.z+5],[workshop.x-9+i*.6,.7,workshop.z-3],.23,bark);
  cylinder(workshop.x+6,1,workshop.z+2,1,.6,.8,steel,8);for(let i=0;i<6;i++)crate(workshop.x+7,workshop.z-6+i*1.1,.9);

  const storage=shell('storage',{h:5.7,mat:roofMat});
  for(let row=0;row<3;row++)for(let col=0;col<5;col++){const x=storage.x-8+col*3,z=storage.z-5+row*4;if(col<3){crate(x,z,1.6);if(row!==1)crate(x,z,1.3,1.6);}else barrel(x,z);}

  const garden=site('garden');constructionCounts.garden=1;
  fence(garden.x,garden.z,garden.w,garden.d,1.1);
  for(let row=0;row<6;row++){const z=garden.z-10+row*4;block(garden.x,.14,z,28,.28,2.4,darkSoil);for(const zz of [-1.3,1.3])block(garden.x,.22,z+zz,28,.22,.14,timber);for(let col=0;col<18;col++){const x=garden.x-13+col*1.5;const a=random()*6.28;for(let l=0;l<4;l++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.38,5,4),cropMaterial);leaf.position.set(x+Math.cos(a+l)*.22,.5+random()*.3,z+Math.sin(a+l)*.25);leaf.scale.set(1,.45,.7);leaf.castShadow=true;scene.add(leaf);}if(row<2){cylinder(x,1.3,z,.035,.025,2.6,timber,5);for(let j=0;j<3;j++)block(x+.2,j*.5+.5,z,.5,.08,.3,cropMaterial);}}}
  for(const x of [garden.x-14,garden.x+14])beam([x,.15,garden.z-12],[x,.15,garden.z+12],.075,steel);
  sign('Hortas',garden.x,2,garden.z+garden.d/2+.1,6);

  const pens=site('pens');constructionCounts.pens=1;fence(pens.x,pens.z,pens.w,pens.d,1.8);
  beam([pens.x,1,pens.z-pens.d/2],[pens.x,1,pens.z+pens.d/2],.1);roof(pens.x+9,pens.z-7,13,10,3.3,1.7);
  for(const xx of [pens.x+3,pens.x+15])cylinder(xx,1.65,pens.z-10,.14,.1,3.3,bark);
  block(pens.x-10,.5,pens.z-9,5,1,1.2,timber,true);block(pens.x-10,1.02,pens.z-9,4.6,.03,.9,water);
  const animalMat=new THREE.MeshStandardMaterial({color:'#aa9275',roughness:1});
  for(let i=0;i<7;i++){const x=pens.x+range(-12,11),z=pens.z+range(-8,9);const body=new THREE.Mesh(new THREE.SphereGeometry(.8,10,7),animalMat);body.position.set(x,.95,z);body.scale.set(.6,.7,1.1);body.castShadow=true;scene.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.4,8,6),animalMat);head.position.set(x,1.3,z-.9);head.castShadow=true;scene.add(head);for(const xx of [-.25,.25])for(const zz of [-.5,.5])cylinder(x+xx,.4,z+zz,.07,.055,.8,animalMat,5);for(const side of [-1,1]){const ear=block(x+side*.3,1.55,z-.9,.25,.12,.2,animalMat);ear.rotation.z=side*.4;}}

  const maps=shell('maproom',{h:4.5,mat:thatch});
  table(maps.x,maps.z,10,7,1.1);
  const miniatureMaterial=new THREE.MeshStandardMaterial({color:'#bea777',roughness:1});
  for(let z=0;z<25;z++)for(let x=0;x<25;x++){if(x>8&&x<16&&z>8&&z<16)continue;if(random()<.55)block(maps.x-4.6+x*.38,1.28,maps.z-3+z*.25,.035,.2,.24,miniatureMaterial);if(random()<.55)block(maps.x-4.6+x*.38,1.28,maps.z-3+z*.25,.37,.2,.035,miniatureMaterial);}
  block(maps.x,1.23,maps.z,2.6,.05,1.7,cropMaterial);
  for(let i=0;i<8;i++){block(maps.x-8+i*2.1,2,maps.z-7.4,1.4,2.2,.07,whiteCloth);for(let l=0;l<4;l++)block(maps.x-8+i*2.1,1.3+l*.4,maps.z-7.34,range(.5,1.2),.025,.01,timber);}
  actions.set('maproom',{prompt:'E · Examinar a maquete',inspect:[maps.x+6,1.8,maps.z+4.5],lookAt:[maps.x,1.3,maps.z],message:'A maquete reúne os oito setores. Abra “Locais e setores” para visitar cada região.'});

  const tower=site('tower');constructionCounts.tower=1;
  for(const xx of [-4,4])for(const zz of [-4,4]){cylinder(tower.x+xx,11,tower.z+zz,.35,.22,22,bark);addCollider(tower.x+xx,tower.z+zz,.7,.7);}
  for(const y of [4,10,16,21])for(const side of [-1,1]){beam([tower.x-4,y-3,tower.z+side*4],[tower.x+4,y+3,tower.z+side*4],.15);beam([tower.x+side*4,y-3,tower.z-4],[tower.x+side*4,y+3,tower.z+4],.15);}
  for(let i=0;i<26;i++)block(tower.x-4.7+i*.36,21.1,tower.z, .32,.25,10);
  for(const side of [-1,1]){beam([tower.x-5,22.5,tower.z+side*5],[tower.x+5,22.5,tower.z+side*5],.1);beam([tower.x+side*5,22.5,tower.z-5],[tower.x+side*5,22.5,tower.z+5],.1);}
  roof(tower.x,tower.z,12,12,25,2.5);
  for(const xx of [-.9,.9])beam([tower.x+xx,.1,tower.z+5],[tower.x+xx,21.1,tower.z+5],.1);
  for(let i=0;i<52;i++)beam([tower.x-.9,.4+i*.4,tower.z+5],[tower.x+.9,.4+i*.4,tower.z+5],.07);
  sign('Vigia',tower.x,4,tower.z+5.1,5);
  upperFloors.push({minX:tower.x-5,maxX:tower.x+5,minZ:tower.z-5,maxZ:tower.z+5,height:21.3});
  actions.set('tower',{prompt:'E · Subir na torre',destination:[tower.x,23.1,tower.z],return:[...tower.entry]});

  const slammer=site('slammer');constructionCounts.slammer=1;fence(slammer.x,slammer.z,slammer.w,slammer.d,2.7);
  for(const side of [-1,1])for(let i=0;i<18;i++){cylinder(slammer.x+side*4.5,1.4,slammer.z-4.5+i*.5,.09,.06,2.8,bark);if(Math.abs(-4.5+i*.5)>1.8)cylinder(slammer.x-4.5+i*.5,1.4,slammer.z+side*4.5,.09,.06,2.8,bark);}
  sign('O Xadrez',slammer.x,3.1,slammer.z+4.7,5);bench(slammer.x,slammer.z-3,5);

  const grove=site('grove');constructionCounts.grove=1;
  for(let i=0;i<11;i++){const x=grove.x-12+(i%4)*7,z=grove.z-8+Math.floor(i/4)*8;const stone=block(x,.65,z,.8,1.3,.35,rockMat);stone.rotation.z=range(-.12,.12);block(x,.04,z+1,.9,.08,1.8,darkSoil);}
  sign('Lembramos de vocês',grove.x,2.5,grove.z-13,9,Math.PI);
  for(const [x,z] of [[-23,20],[-16,27],[-10,14]]){const log=cylinder(x,.4,z,.4,.35,5,bark);log.rotation.z=Math.PI/2;addCollider(x,z,5,.8);}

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

  // Each outer district occupies its own cleared 48 m courtyard.
  for(const s of sectors){
    const x=s.x,z=s.z;constructionCounts[s.id]=1;
    const tinted=concrete.clone();tinted.color.lerp(new THREE.Color(s.color),.25);
    block(x,.05,z,45,.1,45,darkConcrete);
    // Raised thresholds stay at the sides; the central approach remains clear.
    for(const side of [-1,1]){block(x+side*18,9,z+21,3,18,3,tinted,true);}
    block(x,18,z+21,39,2,3,tinted);
    sign(`Setor ${String(s.number).padStart(2,'0')} · ${s.name}`,x,16,z+22.6,24);
    sign(String(s.number).padStart(2,'0'),x-18,10,z+22.7,6);
    if(s.number===1){
      for(const dz of [-12,9]){
        for(let i=0;i<4;i++){const xx=x-18+i*12;block(xx,12,z+dz,2.2,24,3,tinted,true);}
        for(const xx of [x-12,x,x+12]){const arch=new THREE.Mesh(new THREE.TorusGeometry(4.8,1.05,6,20,Math.PI),tinted);arch.position.set(xx,17,z+dz);arch.castShadow=arch.receiveShadow=true;scene.add(arch);}
        block(x,24,z+dz,43,3.2,4,tinted);
      }
      for(const dx of [-13,13]){block(x+dx,.45,z,3,.9,38,tinted);block(x+dx,.92,z,2.5,.04,37,water);addCollider(x+dx,z,3,38);}
    } else if(s.number===2){
      for(let i=0;i<16;i++){const a=i*2.4,r=range(8,20),xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;const h=range(3,15);const p=block(xx,h/2,zz,range(1.8,3.2),h,range(2,3.8),tinted,true);p.rotation.z=range(-.12,.12);block(xx,h+.3,zz,3.8,.6,3.8,tinted);}
      for(let i=0;i<24;i++){const xx=x+range(-20,20),zz=z+range(-20,20);if(Math.abs(xx-x)<4)continue;const m=new THREE.Mesh(new THREE.DodecahedronGeometry(range(.5,1.5),0),rockMat);m.position.set(xx,.5,zz);m.scale.y=.6;m.castShadow=true;scene.add(m);}
    } else if(s.number===3){
      for(let i=0;i<7;i++){const zz=z-17+i*5.2;for(const side of [-1,1]){const fin=block(x+side*14,12,zz,2,24,9,tinted);fin.rotation.y=side*.55;addCollider(x+side*14,zz,7,8);block(x+side*20,14,zz,2,28,3,steel);}block(x,27,zz,44,1.4,2.2,steel);}
      for(const side of [-1,1]){beam([x+side*7,.18,z-21],[x+side*7,.18,z+21],.18,steel);}
    } else if(s.number===4){
      for(const dx of [-14,14])for(const dz of [-12,12]){block(x+dx,4,z+dz,5,8,5,tinted,true);const leaves=new THREE.Mesh(new THREE.PlaneGeometry(14,12),foliage);leaves.position.set(x+dx,8,z+dz);leaves.rotation.y=random()*6;leaves.castShadow=true;scene.add(leaves);}
      for(let i=0;i<11;i++){const a=i*.8,r=range(10,20);const xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;cylinder(xx,5,zz,.55,.23,10,bark);for(let l=0;l<5;l++){const m=new THREE.Mesh(new THREE.PlaneGeometry(7,7),foliage);m.position.set(xx+range(-3,3),range(9,14),zz+range(-3,3));m.rotation.set(range(-1,1),random()*6,range(-1,1));m.castShadow=true;scene.add(m);}}
      block(x,.35,z,10,.7,10,tinted);block(x,.73,z,8,.04,8,water);addCollider(x,z,10,10);
    } else if(s.number===5){
      for(const dx of [-12,12]){const xx=x+dx;cylinder(xx,3,z,7,7,6,tinted,24);cylinder(xx,6.03,z,6.5,6.5,.06,water,24);addCollider(xx,z,14,14);for(const dz of [-16,16]){const pipe=cylinder(xx,2,z+dz,1,1,8,rust,12);pipe.rotation.x=Math.PI/2;}}
      for(const dx of [-3,3]){block(x+dx,.22,z,1,.44,40,steel);beam([x+dx,1.3,z-20],[x+dx,1.3,z+20],.07,steel);}for(let i=0;i<30;i++)block(x,.3,z-20+i*1.35,6,.2,.18,steel);
      for(const dz of [-17,17])block(x,17,z,40,1.4,2,tinted);
    } else if(s.number===6){
      for(const dx of [-15,15])for(const dz of [-15,-5,5,15]){block(x+dx,11,z+dz,3,22,3,tinted,true);block(x+dx,22.5,z+dz,5,1,5,tinted);}
      for(const dx of [-15,15])block(x+dx,24,z,4,2,37,tinted);
      for(const dz of [-15,15])block(x,24,z+dz,34,2,4,tinted);
      for(let i=0;i<4;i++){const p=block(x-13+i*8,1,z-10,3,2,8,tinted,true);p.rotation.y=.5;}
    } else if(s.number===7){
      // Sealed dark recess: no actual hole in the walkable ground.
      block(x,.12,z-6,27,.24,21,steel);const black=new THREE.MeshStandardMaterial({color:'#0b1315',roughness:1});block(x,.26,z-6,23,.03,17,black);
      for(let i=0;i<20;i++)block(x-11+i*1.16,.33,z-6,.14,.14,17,steel);
      for(const side of [-1,1]){block(x+side*14,10,z-17,4,20,6,tinted,true);block(x+side*14,1,z-6,1,2,22,steel,true);}
      block(x,19,z-17,32,4,6,tinted);block(x,9,z-17,24,16,.6,steel,true);
      for(let i=0;i<12;i++){const rail=block(x-11+i*2,9,z-16.6,.45,15,.4,rust);rail.rotation.z=i%2*.04;}
      sign('WCKD · Acesso restrito',x,14,z-16.2,18);
    } else if(s.number===8){
      for(const dx of [-14,14]){
        block(x+dx,9,z-10,9,18,7,steel,true);
        const gear=new THREE.Group();for(let t=0;t<16;t++){const a=t/16*Math.PI*2;const tooth=new THREE.Mesh(box,rust);tooth.position.set(Math.cos(a)*5.7,Math.sin(a)*5.7,0);tooth.rotation.z=a;tooth.scale.set(1.5,1.1,1);gear.add(tooth);}const ring=new THREE.Mesh(new THREE.TorusGeometry(4.7,.75,8,32),steel);gear.add(ring);const center=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,1,12),rust);center.rotation.x=Math.PI/2;gear.add(center);for(let a=0;a<Math.PI;a+=Math.PI/3){const spoke=new THREE.Mesh(box,steel);spoke.scale.set(9,.45,.65);spoke.rotation.z=a;gear.add(spoke);}gear.position.set(x+dx,12,z-5.7);scene.add(gear);
      }
      for(const dx of [-6,6]){cylinder(x+dx,1.5,z+7,1.2,1.2,3,steel,12);block(x+dx,2,z+7,1.8,1.2,.6,rust);}
      block(x,23,z-12,42,3,6,tinted);for(let i=0;i<6;i++)beam([x-20,5+i*2,z-14],[x+20,5+i*2,z-14],.13,rust);
    }
  }
  // Regional details extend out of the courtyards and into their approach corridors.
  const {size,mid,cell,clearingHalf}=WORLD;
  for(let row=1;row<size-1;row++)for(let col=1;col<size-1;col++){
    const x=(col-mid)*cell,z=(row-mid)*cell;
    if(Math.abs(x)<clearingHalf+8&&Math.abs(z)<clearingHalf+8)continue;
    if(sectors.some(s=>Math.abs(x-s.x)<30&&Math.abs(z-s.z)<30)||random()>.16)continue;
    const c=kit.cells[row*size+col],angle=(Math.atan2(x,-z)+Math.PI*2)%(Math.PI*2),s=sectors[Math.round(angle/(Math.PI/4))%8];
    // Props occupy the edge beside a wall, leaving the corridor center open.
    if(!c.walls[3]&&!c.walls[1])continue;
    const side=c.walls[3]?-1:1,xx=x+side*5.6;
    if(s.number===1||s.number===5){const p=cylinder(xx,1.2,z,.4,.4,12,s.number===1?concrete:rust,8);p.rotation.x=Math.PI/2;}
    else if(s.number===2||s.number===6){block(xx,range(1,3),z,1.6,range(2,7),2.4,concrete,true);}
    else if(s.number===3||s.number===8){block(xx,4,z,.6,8,2,steel);for(const yy of [2,4,6])block(xx-side*.6,yy,z,1.2,.2,2.5,rust);}
    else if(s.number===4){const leaves=new THREE.Mesh(new THREE.PlaneGeometry(8,17),foliage);leaves.position.set(xx,8,z);leaves.rotation.y=-Math.PI/2;leaves.castShadow=true;scene.add(leaves);}
    else{block(xx,2,z,.6,4,3,steel);block(xx-side*.4,2.8,z,1.2,.3,3,rust);}
    if((row+col)%4===0)sign(String(s.number).padStart(2,'0'),xx-side*.2,4,z+1.6,3.2,side===-1?Math.PI/2:-Math.PI/2);
  }
  // Periodic gate-like landmarks make approach corridors readable from the ground.
  for(const s of sectors){for(let n=0;n<3;n++){const dx=s.x===0?0:Math.sign(s.x)*n*16,dz=s.z===0?0:Math.sign(s.z)*n*16;const post=block(s.x-dx-6,1.7,s.z-dz+28,.3,3.4,.3,steel);if(n===0)sign(`Setor ${String(s.number).padStart(2,'0')}`,post.position.x+2.5,2.6,post.position.z,5);}}

  return {
    ramps,upperFloors,actions,constructionCounts,
    get liftHeight(){return lift.position.y;},
    get liftTarget(){return liftAction.target;},
    update(time,dt){lift.position.y=THREE.MathUtils.lerp(lift.position.y,liftAction.target,1-Math.exp(-dt*3));},
    interact(id){if(id==='box'){liftAction.target=liftAction.target>0?0:2.4;return liftAction.target>0?'A Caixa está subindo com os suprimentos.':'A Caixa está descendo.';}return actions.get(id)?.message;},
  };
}
