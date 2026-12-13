import * as THREE from 'three';
import {WORLD, BUILDING_SCALE_XZ, BUILDING_SCALE_Y, settlement, PLAYER_SCENE_HEIGHT} from './locations.js';
import {buildFarm} from './farm.js';
import {buildSectorArchitecture} from './sector-architecture.js';

export function buildArchitecture(scene,kit){
  const {box,timber,bark,rockMat,texture,random,range}=kit;
  const sx=BUILDING_SCALE_XZ,sy=BUILDING_SCALE_Y;
  const actions=new Map(),beds=[],ceilings=[],upperFloors=[],ramps=[],groups=new Map(),constructionCounts={};
  const materials={};
  const material=(name,color,roughness=.85,metalness=0)=>materials[name]??=(metalness?new THREE.MeshStandardMaterial({color,roughness,metalness}):timber.clone());
  for(const [name,color] of [['logs','#5c4028'],['pine','#a68059'],['prison','#422d1c'],['branches','#59422b']]){material(name,color).color.set(color);materials[name].roughness=.85;}
  const steel=new THREE.MeshStandardMaterial({color:'#8a9296',metalness:.8,roughness:.4});
  const iron=new THREE.MeshStandardMaterial({color:'#593325',metalness:.65,roughness:.85});
  const mud=new THREE.MeshStandardMaterial({color:'#967959',roughness:1});
  const stone=rockMat.clone();stone.color.set('#696969');
  const cloth=new THREE.MeshStandardMaterial({color:'#b2a081',roughness:1,side:THREE.DoubleSide});
  const rope=new THREE.MeshStandardMaterial({color:'#c2a878',roughness:1});
  const strawMap=texture(512,(ctx,n)=>{ctx.fillStyle='#75643a';ctx.fillRect(0,0,n,n);for(let i=0;i<18000;i++){ctx.strokeStyle=i%2?'#c8ae6860':'#332c1b50';ctx.beginPath();const x=random()*n,y=random()*n;ctx.moveTo(x,y);ctx.lineTo(x+range(-8,8),y+range(12,75));ctx.stroke();}},3);
  const thatch=new THREE.MeshStandardMaterial({map:strawMap,bumpMap:strawMap,bumpScale:.16,color:'#a38b54',roughness:1,side:THREE.DoubleSide});
  let root,site;
  function begin(id){site=settlement.find(s=>s.id===id);root=new THREE.Group();root.name=id;root.position.set(site.x,0,site.z);root.scale.set(sx,sy,sx);groups.set(id,root);scene.add(root);constructionCounts[id]=1;return site;}
  function collide(x,z,w,d,minY=0,maxY=Infinity){return kit.addCollider(site.x+x*sx,site.z+z*sx,w*sx,d*sx,minY*sy,maxY*sy);}
  function block(x,y,z,w,h,d,mat=timber,solid=false,angle=0){const mesh=new THREE.Mesh(box,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.y=angle;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);if(solid)collide(x,z,Math.abs(Math.cos(angle))*w+Math.abs(Math.sin(angle))*d,Math.abs(Math.sin(angle))*w+Math.abs(Math.cos(angle))*d,y-h/2,y+h/2);return mesh;}
  function cylinder(x,y,z,r,height,mat=bark,top=r){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(top,r,height,10),mat);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;}
  const beamGeometry=new THREE.CylinderGeometry(1,1,1,8);
  function beam(a,b,r=.1,mat=bark){const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),v=to.clone().sub(from),mesh=new THREE.Mesh(beamGeometry,mat);mesh.position.copy(from).add(to).multiplyScalar(.5);mesh.scale.set(r,v.length(),r);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;}
  function binding(x,y,z,r=.16){const mesh=new THREE.Mesh(new THREE.TorusGeometry(r,.028,4,10),rope);mesh.position.set(x,y,z);mesh.rotation.x=Math.PI/2;mesh.castShadow=true;root.add(mesh);}
  function roof(w,d,eave,rise){
    for(const sign of [-1,1]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,eave+rise,-d/2,sign*w/2,eave,-d/2,0,eave+rise,d/2,sign*w/2,eave,d/2],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));g.setIndex(sign===1?[0,2,1,1,2,3]:[0,1,2,1,3,2]);g.computeVertexNormals();const m=new THREE.Mesh(g,thatch);m.castShadow=m.receiveShadow=true;root.add(m);}
    ceilings.push({type:'gable',x:site.x,z:site.z,w,d,y:eave,rise});
    beam([0,eave+rise-.14,-d/2],[0,eave+rise-.14,d/2],.13,materials.logs);
  }
  function crate(x,z,y=0){block(x,y+.5,z,1,1,1,materials.pine,true);for(const side of [-1,1]){for(const yy of [.1,.9])block(x,y+yy,z+side*.51,1,.1,.03,materials.branches);block(x,y+.5,z+side*.52,1,.08,.03,materials.branches,false,Math.PI/4);}}
  function table(x,z,length=4){block(x,.8,z,length,.12,1,materials.pine,true);for(const xx of [-length*.4,length*.4])for(const zz of [-.35,.35])block(x+xx,.38,z+zz,.1,.76,.1,materials.logs);for(const side of [-1,1]){block(x,.44,z+side*.95,length,.12,.35,timber);for(const xx of [-length*.36,length*.36])block(x+xx,.2,z+side*.95,.1,.4,.25,materials.logs);}}
  function mattress(x,z){block(x,.18,z,.85,.18,2,cloth,true);block(x,.31,z-.7,.65,.12,.45,cloth);beds.push({x:site.x+x,z:site.z+z,groundY:0,radius:1.6});}
  function fence(x,z,w,d,height=1.4,gate=true){
    for(const side of [-1,1]){
      for(let i=0;i<=Math.ceil(w/2);i++)cylinder(x-w/2+i*w/Math.ceil(w/2),height/2,z+side*d/2,.07,height,materials.logs);
      for(let i=0;i<=Math.ceil(d/2);i++)cylinder(x+side*w/2,height/2,z-d/2+i*d/Math.ceil(d/2),.07,height,materials.logs);
      for(const yy of [.35,.75,1.15]){
        beam([x-w/2,yy,z-d/2],[x+w/2,yy,z-d/2],.045,materials.logs);
        beam([x+side*w/2,yy,z-d/2],[x+side*w/2,yy,z+d/2],.045,materials.logs);
        if(!gate)beam([x-w/2,yy,z+d/2],[x+w/2,yy,z+d/2],.045,materials.logs);
        else {beam([x-w/2,yy,z+d/2],[x-1,yy,z+d/2],.045,materials.logs);beam([x+1,yy,z+d/2],[x+w/2,yy,z+d/2],.045,materials.logs);}
      }
    }
    collide(x,z-d/2,w,.15,0,height);collide(x-w/2,z,.15,d,0,height);collide(x+w/2,z,.15,d,0,height);
    if(gate){collide(x-w/4-.5,z+d/2,w/2-1,.15,0,height);collide(x+w/4+.5,z+d/2,w/2-1,.15,0,height);}else collide(x,z+d/2,w,.15,0,height);
  }

  // 1. Flush 6 x 8 m elevator and horizontally sliding steel covers.
  begin('box');
  const lift=new THREE.Group();lift.position.y=-3;root.add(lift);
  const deck=new THREE.Mesh(box,steel);deck.position.y=-.1;deck.scale.set(6,.2,8);deck.castShadow=deck.receiveShadow=true;deck.userData.dynamic=true;lift.add(deck);
  const lids=[-1,1].map(sign=>{const mesh=block(sign*1.5,-.06,0,3,.12,8,steel);mesh.userData.dynamic=true;return {mesh,sign};});
  for(const side of [-1,1]){for(let i=0;i<=8;i++)cylinder(side*3,.5,-4+i,.025,1,steel);beam([side*3,1,-4],[side*3,1,4],.03,steel);collide(side*3,0,.08,8,0,1);}
  for(let i=0;i<=6;i++)cylinder(-3+i,.5,-4,.025,1,steel);beam([-3,1,-4],[3,1,-4],.03,steel);collide(0,-4,6,.08,0,1);
  for(const side of [-1,1]){beam([side*3.5,0,-4.5],[side*3.5,3.8,-4.5],.13,materials.logs);collide(side*3.5,-4.5,.3,.3,0,3.8);}
  beam([-3.5,3.8,-4.5],[3.5,3.8,-4.5],.16,materials.logs);
  const pulley=new THREE.Mesh(new THREE.TorusGeometry(.2,.055,6,14),iron);pulley.position.set(0,3.5,-4.5);root.add(pulley);beam([0,3.5,-4.5],[0,.2,-4.5],.035,rope);
  for(const [x,z,y] of [[4.5,-2,0],[5.5,-2,0],[4.5,-2,1],[5,0,0]])crate(x,z,y);
  let boxOpen=false,boxAmount=0;
  actions.set('box',{at:[0,4.7],range:3,prompt:'E · Acionar a Caixa'});

  // 2. Tapered 18 m watchtower, with its platform at exactly 14 m.
  const tower=begin('tower');
  for(const x of [-1,1])for(const z of [-1,1]){beam([x*3,0,z*3],[x,14,z],.18,materials.logs);collide(x*3,z*3,.4,.4,0,2);}
  for(let y=0;y<14;y+=2.5){const half=3-2*y/14,above=Math.min(y+2.5,14),top=3-2*above/14;
    for(const side of [-1,1]){beam([-half,y,side*half],[half,y,side*half],.08,materials.logs);beam([side*half,y,-half],[side*half,y,half],.08,materials.logs);beam([-half,y,side*half],[top,above,side*top],.065,materials.logs);beam([half,y,side*half],[-top,above,side*top],.065,materials.logs);binding(side*half,y,half);binding(side*half,y,-half);}
  }
  block(0,13.9,0,2,.2,2,materials.pine);
  for(const side of [-1,1]){for(const end of [-1,1])cylinder(side,14.55,end,.06,1.1,materials.logs);beam([-1,15.1,side],[1,15.1,side],.055,materials.logs);beam([side,15.1,-1],[side,15.1,1],.055,materials.logs);}
  for(const side of [-1,1])beam([side*.38,.1,2.3],[side*.38,14,0],.065,materials.logs);
  for(let i=0;i<55;i++){const t=i/54;beam([-.38,.2+t*13.8,2.3*(1-t)],[.38,.2+t*13.8,2.3*(1-t)],.035,materials.pine);}
  for(const side of [-1,1])for(const end of [-1,1])beam([side,14,end],[side,16.1,end],.07,materials.logs);
  roof(3.2,3.2,16.1,1.9);
  upperFloors.push({minX:tower.x-1,maxX:tower.x+1,minZ:tower.z-1,maxZ:tower.z+1,height:14});
  actions.set('tower',{at:[tower.x,tower.z+4.7],range:6,prompt:'E · Subir ao mirante',destination:[tower.x,14+PLAYER_SCENE_HEIGHT,tower.z],return:tower.entry.slice()});

  // 3. Twelve 2.5 x 18 x .3 m raised beds, with .8 m walking aisles.
  const garden=begin('garden');
  const farm=buildFarm(root,{...kit,soil:kit.surfaces.soil,timber,box,texture,range,random}, {...garden,x:0,z:0});
  for(const x of [-17,17]){const bucket=cylinder(x,.25,14,.22,.5,steel,.28);bucket.userData.bucket=true;const handle=new THREE.Mesh(new THREE.TorusGeometry(.26,.018,4,12,Math.PI),steel);handle.position.set(x,.6,14);root.add(handle);}

  // 4. The Amansador: solid log walls, a sloped weighted roof and barred entry.
  const prison=begin('slammer');
  for(const side of [-1,1])for(let i=0;i<=44;i++){const z=-4+i*8/44,height=2+(z+4)/8*.5;cylinder(side*1.9,height/2,z,.105,height,materials.prison);}
  for(let i=0;i<=22;i++){const x=-2+i*4/22;cylinder(x,1,-4,.105,2,materials.prison);if(Math.abs(x)>.65)cylinder(x,1.25,4,.105,2.5,materials.prison);}
  collide(-1.9,0,.23,8,0,2.5);collide(1.9,0,.23,8,0,2.5);collide(0,-4,4,.25,0,2);collide(-1.35,4,1.3,.25,0,2.5);collide(1.35,4,1.3,.25,0,2.5);
  for(let i=0;i<23;i++){const x=-2.1+i*.19;beam([x,2,-4.2],[x,2.5,4.2],.1,materials.prison);}
  for(let i=0;i<18;i++){const z=range(-3.7,3.7),m=block(range(-1.8,1.8),2+(z+4)/8*.5+.13,z,range(.2,.5),.2,range(.2,.4),stone);m.rotation.y=random()*6.28;}
  const prisonDoor=new THREE.Group();prisonDoor.position.set(-.6,0,4.08);root.add(prisonDoor);
  for(let i=0;i<5;i++){const bar=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,2.25,8),i%2?iron:materials.prison);bar.position.set(.12+i*.24,1.13,0);bar.userData.dynamic=true;bar.castShadow=true;prisonDoor.add(bar);}
  const prisonCollider=collide(0,4,1.2,.18,0,2.3);let prisonOpen=false;
  for(let i=0;i<28;i++){const a=i/28*Math.PI*2,m=new THREE.Mesh(new THREE.DodecahedronGeometry(range(.1,.24),0),stone);m.position.set(Math.cos(a)*2.55,.08,Math.sin(a)*4.5);m.scale.y=.6;root.add(m);}
  actions.set('slammer',{at:[prison.x,prison.z+5],range:3,prompt:'E · Abrir ou fechar o Amansador'});
  ceilings.push({type:'slope',x:prison.x,z:prison.z,w:4,d:8,y:2,rise:.5});

  // 5. Organic 16 m diameter homestead with a northeast entrance.
  const home=begin('homestead'),entrance=Math.PI*.75;
  for(let i=0;i<56;i++){const a=i/56*Math.PI*2;if(Math.abs(Math.atan2(Math.sin(a-entrance),Math.cos(a-entrance)))<.19)continue;const x=Math.sin(a)*7.6,z=Math.cos(a)*7.6;block(x,1,z,.8,2,.23,i%3?materials.branches:mud,true,a);}
  const dome=new THREE.Mesh(new THREE.SphereGeometry(8,40,16,0,Math.PI*2,0,Math.PI/2),thatch);dome.position.y=2.2;dome.scale.y=3.8/8;dome.castShadow=dome.receiveShadow=true;root.add(dome);
  for(let rib=0;rib<18;rib++){const a=rib/18*Math.PI*2;for(let j=0;j<7;j++){const t=j/7,u=(j+1)/7,r=8*Math.cos(t*Math.PI/2),rr=8*Math.cos(u*Math.PI/2);beam([Math.sin(a)*r,2.1+3.8*Math.sin(t*Math.PI/2),Math.cos(a)*r],[Math.sin(a)*rr,2.1+3.8*Math.sin(u*Math.PI/2),Math.cos(a)*rr],.075,materials.branches);}}
  for(const [x,z] of [[-3,0],[0,3],[3,1],[-2,-3]])mattress(x,z);
  for(const side of [-1,1]){beam([side*4,1.1,-3],[side*4,1.1,1],.035,rope);const hammock=new THREE.Mesh(new THREE.PlaneGeometry(.9,2.8,3,10),cloth),p=hammock.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-Math.cos(p.getY(i)/2.8*Math.PI)*.35);hammock.geometry.computeVertexNormals();hammock.rotation.x=-Math.PI/2;hammock.position.set(side*4,1,-1);root.add(hammock);}
  ceilings.push({type:'dome',x:home.x,z:home.z,radius:8,y:2.2,rise:3.8});

  // 6. Open-sided 12 x 7 m kitchen, eight posts and a 4.5 m roof ridge.
  const kitchen=begin('kitchen');
  for(const x of [-6,-2,2,6])for(const z of [-3.5,3.5]){cylinder(x,1.5,z,.14,3,materials.logs);collide(x,z,.3,.3,0,3);binding(x,2.9,z);}
  roof(12,7,3,1.5);
  const soot=new THREE.MeshStandardMaterial({color:'#383838',roughness:1}),clay=new THREE.MeshStandardMaterial({color:'#8c6d4f',roughness:1});
  block(-3.6,.65,0,2.4,1.3,1.4,clay,true);block(-3.6,1.32,0,2.5,.1,1.5,soot);block(-3.6,.7,.73,1.1,.5,.04,iron);
  cylinder(-4.2,2.5,-.4,.15,3.7,iron);table(2,0,4.5);
  for(let i=0;i<4;i++){beam([-1+i*.8,2.8,-2.5],[-1+i*.8,2,-2.5],.012,iron);cylinder(-1+i*.8,1.9,-2.5,.18,.22,iron,.22);}
  table(-3,-7,4.5);table(3,-7,4.5);
  const smokePositions=new Float32Array(24*3),smokeGeo=new THREE.BufferGeometry();smokeGeo.setAttribute('position',new THREE.BufferAttribute(smokePositions,3));
  const smokeMap=texture(64,(ctx,n)=>{const g=ctx.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'#c9c7bb60');g.addColorStop(1,'#c9c7bb00');ctx.fillStyle=g;ctx.fillRect(0,0,n,n);});
  const smoke=new THREE.Points(smokeGeo,new THREE.PointsMaterial({map:smokeMap,size:1.2,transparent:true,opacity:.3,depthWrite:false}));root.add(smoke);

  // 7. Fourteen low oval graves under the eastern canopy.
  begin('grove');const graveSoil=kit.surfaces.soil.clone();graveSoil.color.set('#3b3123');
  for(let i=0;i<14;i++){const x=-5+(i%5)*2.45+range(-.18,.18),z=-3.7+Math.floor(i/5)*3+range(-.18,.18),m=new THREE.Mesh(new THREE.SphereGeometry(1,12,6),graveSoil);m.position.set(x,0,z);m.scale.set(.4,.2,.9);m.castShadow=m.receiveShadow=true;root.add(m);beam([x,0,z-.95],[x,.9,z-.95],.035,bark);beam([x-.22,.62,z-.95],[x+.22,.62,z-.95],.025,bark);binding(x,.62,z-.95,.045);if(i%3===0)block(x,.53,z-.99,.22,.13,.035,timber);}

  // 8. Circular log map hut, 18 m forest opening, solid west-facing door.
  const maps=begin('maproom');
  for(let segment=0;segment<40;segment++){const a=(segment+.5)/40*Math.PI*2;if(Math.abs(Math.atan2(Math.sin(a+Math.PI/2),Math.cos(a+Math.PI/2)))<.23)continue;
    const a0=segment/40*Math.PI*2,a1=(segment+1)/40*Math.PI*2;
    for(let course=0;course<10;course++)beam([Math.sin(a0)*4.85,.16+course*.3,Math.cos(a0)*4.85],[Math.sin(a1)*4.85,.16+course*.3,Math.cos(a1)*4.85],.165,materials.logs);
    const x=Math.sin(a)*4.85,z=Math.cos(a)*4.85,length=2*Math.PI*4.85/40+.1;collide(x,z,Math.abs(Math.cos(a))*length+Math.abs(Math.sin(a))*.3,Math.abs(Math.sin(a))*length+Math.abs(Math.cos(a))*.3,0,3.1);
  }
  const coneRoof=new THREE.Mesh(new THREE.ConeGeometry(5.35,1.9,40),thatch);coneRoof.position.y=4.05;coneRoof.castShadow=coneRoof.receiveShadow=true;root.add(coneRoof);
  ceilings.push({type:'cone',x:maps.x,z:maps.z,radius:5.35,y:3.1,rise:1.9});
  const mapDoor=new THREE.Group();mapDoor.position.set(-4.88,0,1);root.add(mapDoor);const doorPanel=new THREE.Mesh(box,materials.logs);doorPanel.position.set(0,1.2,-1);doorPanel.scale.set(.14,2.4,2);doorPanel.castShadow=true;doorPanel.userData.dynamic=true;mapDoor.add(doorPanel);
  const mapDoorCollider=collide(-4.88,0,.2,2,0,2.4);let mapDoorOpen=0;
  block(0,.89,0,4,.16,4,timber,true);for(const x of [-1.7,1.7])for(const z of [-1.7,1.7])block(x,.4,z,.12,.8,.12,materials.logs);
  const miniMaterial=new THREE.MeshStandardMaterial({color:'#9a8053',roughness:1}),records=kit.mazeWalls||[],mini=new THREE.InstancedMesh(box,miniMaterial,records.length),dummy=new THREE.Object3D(),scale=3.7/(805*2);
  records.forEach((p,i)=>{dummy.position.set(p.x*scale,.98+p.sy*scale/2,p.z*scale);dummy.rotation.set(0,p.ry||0,0);dummy.scale.set(p.sx*scale,p.sy*scale,p.sz*scale);dummy.updateMatrix();mini.setMatrixAt(i,dummy.matrix);});mini.castShadow=mini.receiveShadow=true;root.add(mini);
  block(0,.99,0,WORLD.clearingHalf*2*scale,.03,WORLD.clearingHalf*2*scale,new THREE.MeshStandardMaterial({color:'#5b7336',roughness:1}));
  for(let i=0;i<20;i++){const a=i/20*Math.PI*2;cylinder(Math.sin(a)*1.85,1.02,Math.cos(a)*1.85,.025,.04,stone);}
  actions.set('maproom',{at:[maps.x-7,maps.z],range:6,prompt:'E · Examinar a maquete',inspect:[maps.x-3,PLAYER_SCENE_HEIGHT,maps.z],lookAt:[maps.x,.98,maps.z],message:'Sequencia das secoes: 7 - 1 - 5 - 2 - 6 - 4 - 8 - 3.'});

  // 9. Three pens, an 8 x 5 m corner shed, troughs, pigs and chickens.
  const pens=begin('pens');fence(0,0,25,20);
  for(const x of [-25/6,25/6]){for(let z=-10;z<=10;z+=2)cylinder(x,.7,z,.07,1.4,materials.logs);for(const y of [.35,.75,1.15]){beam([x,y,-10],[x,y,3],.045,materials.logs);beam([x,y,5],[x,y,10],.045,materials.logs);}collide(x,-3.5,.16,13,0,1.4);collide(x,7.5,.16,5,0,1.4);}
  const wetSoil=kit.surfaces.soil.clone();wetSoil.color.set('#362718');wetSoil.roughness=.6;block(0,-.025,0,24.5,.05,19.5,wetSoil);
  const shed=new THREE.Group();shed.position.set(8.25,0,-7.5);root.add(shed);const savedRoot=root;root=shed;
  for(const x of [-4,4])for(const z of [-2.5,2.5])cylinder(x,1.4,z,.1,2.8,materials.logs);
  // The shed roof is local; its collision footprint is recorded separately.
  for(const side of [-1,1]){const m=block(side*2,3.05,0,4.4,.15,5.3,thatch);m.rotation.z=-side*.16;}
  root=savedRoot;
  for(const x of [-8,0,8]){block(x,.25,-1,2,.5,.65,timber,true);block(x,.48,-1,1.8,.025,.48,new THREE.MeshPhysicalMaterial({color:'#687766',roughness:.18,metalness:0,clearcoat:1}));}
  const pigMat=new THREE.MeshStandardMaterial({color:'#aa8b78',roughness:.9}),chickenMat=new THREE.MeshStandardMaterial({color:'#c0ac8a',roughness:1});
  function ellipsoid(x,y,z,sx,sy,sz,mat){const m=new THREE.Mesh(new THREE.SphereGeometry(1,10,7),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;root.add(m);return m;}
  for(const x of [-8,0,8]){ellipsoid(x,.55,4,.38,.36,.64,pigMat);ellipsoid(x,.62,3.4,.28,.27,.3,pigMat);cylinder(x,.56,3.1,.12,.12,pigMat);for(const side of [-1,1])for(const end of [-1,1])cylinder(x+side*.23,.2,4+end*.37,.065,.4,pigMat);}
  for(let i=0;i<7;i++){const x=range(-10,10),z=range(-7,7);ellipsoid(x,.33,z,.17,.23,.24,chickenMat);ellipsoid(x,.58,z-.18,.11,.13,.11,chickenMat);beam([x-.06,.04,z],[x-.06,.2,z],.015,materials.pine);beam([x+.06,.04,z],[x+.06,.2,z],.015,materials.pine);block(x,.57,z-.3,.06,.05,.1,materials.pine);}
  for(let i=0;i<80;i++)block(range(-11.8,11.8),.014,range(-9.5,9.5),range(.1,.3),.012,.015,thatch,false,random()*Math.PI*2);

  for(const c of ceilings){if(c.w)c.w*=sx;if(c.d)c.d*=sx;if(c.radius)c.radius*=sx;c.y*=sy;c.rise*=sy;}
  for(const f of upperFloors){f.minX=tower.x+(f.minX-tower.x)*sx;f.maxX=tower.x+(f.maxX-tower.x)*sx;f.minZ=tower.z+(f.minZ-tower.z)*sx;f.maxZ=tower.z+(f.maxZ-tower.z)*sx;f.height*=sy;}
  for(const b of beds){b.x=home.x+(b.x-home.x)*sx;b.z=home.z+(b.z-home.z)*sx;b.radius*=sx;}
  for(const [id,a] of actions){const s=settlement.find(s=>s.id===id);if(a.at)a.at=[s.x+(a.at[0]-s.x)*sx,s.z+(a.at[1]-s.z)*sx];if(a.range)a.range*=sx;
    for(const key of ['destination','inspect','lookAt'])if(a[key]){const p=a[key];p[0]=s.x+(p[0]-s.x)*sx;p[2]=s.z+(p[2]-s.z)*sx;p[1]=key==='lookAt'?p[1]*sy:(p[1]-PLAYER_SCENE_HEIGHT)*sy+PLAYER_SCENE_HEIGHT;}
  }
  farm.visualScale=sx;
  const sectorArchitecture=buildSectorArchitecture(scene,kit);for(const [id,action] of sectorArchitecture.actions)actions.set(id,action);Object.assign(constructionCounts,sectorArchitecture.counts);
  function ceilingHeight(x,z,feetY,height){let result=Infinity;for(const c of ceilings){const dx=x-c.x,dz=z-c.z;let y;
    if(c.type==='cone'||c.type==='dome'){const r=Math.hypot(dx,dz);if(r>c.radius)continue;y=c.y+c.rise*(c.type==='cone'?1-r/c.radius:Math.sqrt(1-r*r/(c.radius*c.radius)));}
    else {if(Math.abs(dx)>c.w/2||Math.abs(dz)>c.d/2)continue;y=c.type==='slope'?c.y+c.rise*(dz/c.d+.5):c.y+c.rise*(1-Math.abs(dx)/(c.w/2));}
    if(y>=feetY+height-.02)result=Math.min(result,y-.08);
  }return result;}
  return {ramps,upperFloors,ceilings,beds,actions,constructionCounts,sectorArchitecture,farm,groups,ceilingHeight,
    floorHeight(x,z){if(Math.abs(x)<3*sx&&Math.abs(z)<4*sx)return boxAmount>.95?lift.position.y*sy:0;return null;},
    get liftHeight(){return lift.position.y*sy;},get liftTarget(){return boxOpen?0:-3*sy;},
    update(time,dt){sectorArchitecture.update(time,dt);boxAmount=THREE.MathUtils.damp(boxAmount,boxOpen?1:0,2,dt);for(const lid of lids)lid.mesh.position.x=lid.sign*(1.5+boxAmount*3.2);lift.position.y=THREE.MathUtils.damp(lift.position.y,boxOpen?0:-3,1.2,dt);
      prisonDoor.rotation.y=THREE.MathUtils.damp(prisonDoor.rotation.y,prisonOpen?Math.PI*.55:0,4,dt);if(prisonCollider)prisonCollider.active=!prisonOpen;
      const camera=kit.camera?.position,near=camera&&camera.y<5*sy&&Math.hypot(camera.x-(maps.x-5*sx),camera.z-maps.z)<5*sx;
      mapDoorOpen=THREE.MathUtils.damp(mapDoorOpen,near?1:0,4,dt);mapDoor.rotation.y=mapDoorOpen*1.45;if(mapDoorCollider)mapDoorCollider.active=mapDoorOpen<.8;
      for(let i=0;i<24;i++){const age=(time*.22+i/24)%1;smokePositions[i*3]=-4.2+Math.sin(age*4+i)*age*.5;smokePositions[i*3+1]=4.35+age*3;smokePositions[i*3+2]=-.4+age*.8;}smokeGeo.attributes.position.needsUpdate=true;
    },
    interact(id){if(id==='box'){boxOpen=!boxOpen;return boxOpen?'A Caixa esta subindo.':'A Caixa esta descendo.';}if(id==='slammer'){prisonOpen=!prisonOpen;return prisonOpen?'Porta aberta.':'Porta fechada.';}return sectorArchitecture.interact(id)||actions.get(id)?.message;},
  };
}
