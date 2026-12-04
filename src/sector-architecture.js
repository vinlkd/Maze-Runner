import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WORLD, sectors, sectorSites, sectorNumberAt } from './locations.js';

// Region architecture is batched by geometry, material and 128 m spatial tile.
// Chambers, their connecting avenues and the surrounding maze share one world.
export function buildSectorArchitecture(scene,kit){
  const {box,concrete,darkConcrete,rockMat,foliage,ivyMaterial,texture,random,range,addCollider,cells,mazePlan,chunkRegistry,camera}=kit;
  const groups=new Map(),moving=[],actions=new Map(),counts={},markings=[],up=new THREE.Vector3(0,1,0);
  const cylinder=new THREE.CylinderGeometry(1,1,1,10),plane=new THREE.PlaneGeometry(1,1),archGeo=new THREE.TorusGeometry(1,.095,5,18,Math.PI),ringGeo=new THREE.TorusGeometry(1,.055,5,24);
  const steel=new THREE.MeshStandardMaterial({color:'#78837c',metalness:.48,roughness:.6}),rust=new THREE.MeshStandardMaterial({color:'#83674f',metalness:.25,roughness:.88});
  const water=new THREE.MeshPhysicalMaterial({color:'#547b75',roughness:.22,metalness:.15,clearcoat:.7});
  const recess=new THREE.MeshStandardMaterial({color:'#1a2727',roughness:1});
  const signal=new THREE.MeshStandardMaterial({color:'#c3caa8',emissive:'#6a876a',emissiveIntensity:.3});
  const stripeMap=texture(128,(ctx,s)=>{ctx.fillStyle='#b3a15f';ctx.fillRect(0,0,s,s);ctx.fillStyle='#323b34';for(let x=-s;x<s*2;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+20,0);ctx.lineTo(x+20+s,s);ctx.lineTo(x+s,s);ctx.fill();}},8);
  const stripes=new THREE.MeshStandardMaterial({map:stripeMap,roughness:.9});
  const mats=sectors.map(s=>{const m=concrete.clone();m.color.set('#c7cabb').lerp(new THREE.Color(s.color),.18);return m;});
  const tmp=new THREE.Object3D();let pieces=0;
  function emit(geo,mat,x,y,z,sx,sy,sz,ry=0,rz=0,quaternion=null){
    const tileX=Math.floor(x/128),tileZ=Math.floor(z/128),key=[geo.uuid,mat.uuid,tileX,tileZ].join(':');
    if(!groups.has(key))groups.set(key,{geo,mat,x:tileX*128+64,z:tileZ*128+64,data:[]});
    const record={x,y,z,sx,sy,sz,ry,rz,quaternion};groups.get(key).data.push(record);pieces++;return record;
  }
  function block(x,y,z,w,h,d,mat=concrete,solid=false,ry=0,rz=0){if(solid)addCollider(x,z,Math.abs(w*Math.cos(ry))+Math.abs(d*Math.sin(ry)),Math.abs(w*Math.sin(ry))+Math.abs(d*Math.cos(ry)),y-h/2,y+h/2);return emit(box,mat,x,y,z,w,h,d,ry,rz);}
  function pole(x,y,z,r,h,mat=steel,solid=false){if(solid)addCollider(x,z,r*2,r*2,y-h/2,y+h/2);return emit(cylinder,mat,x,y,z,r,h,r);}
  function beam(a,b,r=.3,mat=steel){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),v=bv.clone().sub(av),p=av.add(bv).multiplyScalar(.5);emit(cylinder,mat,p.x,p.y,p.z,r,v.length(),r,0,0,new THREE.Quaternion().setFromUnitVectors(up,v.normalize()));}
  function pipe(x,y,z,length=30,r=.65,axis='z'){const q=axis==='y'?null:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(axis==='z'?1:0,0,axis==='x'?1:0),Math.PI/2);emit(cylinder,rust,x,y,z,r,length,r,0,0,q);for(const offset of [-length*.35,length*.35]){const yy=y+(axis==='y'?offset:0),xx=x+(axis==='x'?offset:0),zz=z+(axis==='z'?offset:0);emit(ringGeo,steel,xx,yy,zz,r*1.25,r*1.25,r*1.25,axis==='x'?Math.PI/2:0,axis==='y'?Math.PI/2:0);}}
  function arch(x,z,span,y,mat=concrete,angle=0){const r=span/2;emit(archGeo,mat,x,y,z,r,r,span*.35,angle);for(const side of [-1,1])block(x+Math.cos(angle)*side*r,y/2,z-Math.sin(angle)*side*r,2.2,y,2.2,mat,true);}
  const numberMaterials=sectors.map(s=>{
    const map=texture(512,(ctx,size)=>{
      ctx.clearRect(0,0,size,size);ctx.fillStyle='#c8cbb8';ctx.font='900 450px Impact, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(s.number),size/2,size*.54);
      // Erase small flecks so only weathered paint remains over the concrete.
      let seed=s.number*9241;const noise=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
      ctx.globalCompositeOperation='destination-out';for(let i=0;i<1900;i++){ctx.globalAlpha=noise()*.55;ctx.fillRect(noise()*size,noise()*size,1+noise()*5,1+noise()*3);}ctx.globalAlpha=1;
    });
    return new THREE.MeshStandardMaterial({map,alphaTest:.22,roughness:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  });
  const markedWalls=new Set();
  function paintSectorNumber(site){
    const cx=WORLD.mid+Math.round(site.x/WORLD.cell),cz=WORLD.mid+Math.round(site.z/WORLD.cell),reach=Math.ceil(Math.max(site.w,site.d)/WORLD.cell/2)+4,candidates=[];
    const faces=[{dx:0,dz:-8,nx:0,nz:1,ry:0},{dx:8,dz:0,nx:-1,nz:0,ry:-Math.PI/2},{dx:0,dz:8,nx:0,nz:-1,ry:Math.PI},{dx:-8,dz:0,nx:1,nz:0,ry:Math.PI/2}];
    for(let row=Math.max(0,cz-reach);row<=Math.min(WORLD.size-1,cz+reach);row++)for(let col=Math.max(0,cx-reach);col<=Math.min(WORLD.size-1,cx+reach);col++){
      const c=cells[row*WORLD.size+col],wx=(col-WORLD.mid)*WORLD.cell,wz=(row-WORLD.mid)*WORLD.cell;
      faces.forEach((face,dir)=>{if(!c.walls[dir])return;const x=wx+face.dx,z=wz+face.dz,key=x+':'+z+':'+(dir%2);if(markedWalls.has(key)||sectorNumberAt(x,z)!==site.sectorNumber)return;
        if((site.x-x)*face.nx+(site.z-z)*face.nz<=0)return;
        const distance=Math.hypot(x-site.x,z-site.z),behind=z>site.z-20?70:0;
        candidates.push({x,z,face,col,row,dir,key,score:distance+behind});
      });
    }
    const wall=candidates.sort((a,b)=>a.score-b.score)[0];if(!wall)return;
    markedWalls.add(wall.key);const x=wall.x+wall.face.nx*1.14,z=wall.z+wall.face.nz*1.14;
    emit(plane,numberMaterials[site.sectorNumber-1],x,28,z,13.5,24,1,wall.face.ry);
    markings.push({number:site.sectorNumber,x,y:28,z,wallX:wall.x,wallZ:wall.z,row:wall.row,col:wall.col,direction:wall.dir});
  }
  function basin(x,z,w,d,mat=darkConcrete){block(x,.22,z,w,.44,d,mat);block(x,.47,z,w-1.6,.05,d-1.6,water);addCollider(x,z,w,d);for(const side of [-1,1]){block(x+side*w/2,.55,z,.65,1.1,d,concrete);block(x,.55,z+side*d/2,w,1.1,.65,concrete);}}
  function column(x,z,h=32,mat=concrete,r=1.5){pole(x,h/2,z,r,h,mat,true);block(x,1,z,r*3,2,r*3,mat);block(x,h,z,r*3,1.2,r*3,mat);}
  function lattice(x,y,z,w,h){block(x,y,z,w+.5,.4,.5,steel);for(let i=0;i<=w;i+=1.6)block(x-w/2+i,y-h/2,z,.09,h,.09,steel);for(const yy of [y-h,y-h*.5])block(x,yy,z,w,.1,.1,steel);}
  function broken(x,z,n,spread,mat){for(let i=0;i<n;i++){const xx=x+range(-spread,spread),zz=z+range(-spread,spread);if(Math.abs(xx-x)<9)continue;const size=range(1,4);block(xx,size*.45,zz,size*range(1,2.5),size,size*1.3,mat,true,range(-1,1),range(-.18,.18));}}
  function vine(x,z,y,h=20,angle=0){emit(plane,ivyMaterial||foliage,x,y,z,range(7,13),h,1,angle);}
  function turbine(x,y,z,r,sector,variant){
    emit(ringGeo,steel,x,y,z,r,r,r);
    const blades=[];for(let i=0;i<9;i++){const g=box.clone();const obj=new THREE.Object3D(),a=i/9*Math.PI*2;obj.position.set(Math.cos(a)*r*.48,Math.sin(a)*r*.48,0);obj.rotation.z=a+.55;obj.scale.set(r*.8,r*.17,.6);obj.updateMatrix();g.applyMatrix4(obj.matrix);blades.push(g);}
    const geo=mergeGeometries(blades);blades.forEach(g=>g.dispose());const fan=new THREE.Mesh(geo,steel);fan.position.set(x,y,z);fan.castShadow=true;fan.userData.dynamic=true;scene.add(fan);moving.push({mesh:fan,x,z,spin:(variant%2?-.3:.3),sector});pole(x,y,z,1,2,steel);
  }
  function gear(x,y,z,r,sector){
    const parts=[];for(let i=0;i<20;i++){const a=i/20*Math.PI*2,obj=new THREE.Object3D();obj.position.set(Math.cos(a)*r,Math.sin(a)*r,0);obj.rotation.z=a;obj.scale.set(r*.23,r*.14,.8);obj.updateMatrix();parts.push(box.clone().applyMatrix4(obj.matrix));}const ring=ringGeo.clone();ring.scale(r*.85,r*.85,r*.85);parts.push(ring);for(let i=0;i<3;i++){const g=box.clone();g.scale(r*1.6,.35,.5);g.rotateZ(i*Math.PI/3);parts.push(g);}const geo=mergeGeometries(parts);parts.forEach(g=>g.dispose());const mesh=new THREE.Mesh(geo,rust);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.userData.dynamic=true;scene.add(mesh);moving.push({mesh,x,z,spin:.1,sector});
  }
  function griever(x,z){
    // Mechanical creatures remain stationary environmental models.
    const shellGeo=new THREE.SphereGeometry(1,12,8);emit(shellGeo,steel,x,3.7,z,3.5,2.5,6);
    for(let i=0;i<7;i++)emit(ringGeo,rust,x,3.5,z-4.8+i*1.55,3.5,2.8,1);
    for(const side of [-1,1])for(let i=0;i<4;i++){const zz=z-4+i*2.7,footX=x+side*10,footZ=zz+side*2;beam([x+side*2.6,3.8,zz],[x+side*6,6.5,zz+1],.32,steel);beam([x+side*6,6.5,zz+1],[footX,.25,footZ],.24,rust);pole(footX,.35,footZ,.45,.7,steel);}
    for(const side of [-1,1])block(x+side*.9,4.1,z-6, .5,.45,.4,signal);addCollider(x,z,8,13);
  }
  // Build six full-scale environments per sector, each with a clear walking spine.
  for(const site of sectorSites){
    const s=sectors[site.sectorNumber-1],mat=mats[s.number-1],x=site.x,z=site.z,v=site.variant,w=site.w,d=site.d;
    const before=pieces;
    block(x,.04,z,w-2,.08,d-2,darkConcrete);
    for(const side of [-1,1]){block(x+side*(w/2-6),3,z+d/2-7,3,6,3,mat,true);block(x+side*(w/2-6),6.3,z+d/2-7,4,.7,4,mat);}
    paintSectorNumber(site);
    // Service drains, expansion joints and verge rails link architecture to scale.
    for(const side of [-1,1]){block(x+side*10,.09,z,.45,.18,d-6,steel);block(x+side*(w/2-3),.3,z,.55,.6,d-6,mat);}
    if(s.number===1){
      if(v===0||v===2){const rows=v===2?4:2;for(let j=0;j<rows;j++){const zz=z-d*.33+j*d*.66/(rows-1);for(let i=0;i<5;i++)arch(x-40+i*20,zz,17,22+(v===2?8:0),mat);block(x,34+(v===2?8:0),zz,100,3,7,mat);if(v===2){for(let i=0;i<5;i++)arch(x-40+i*20,zz,17,45,mat);block(x,55,zz,100,3,6,mat);}}}
      else if(v===1){for(const side of [-1,1])basin(x+side*24,z,15,d-12);for(let j=0;j<4;j++){const zz=z-d*.35+j*d*.23;block(x,.6,zz,w-12,.4,4,steel);for(const side of [-1,1])beam([x-w*.4,1.8,zz+side*2],[x+w*.4,1.8,zz+side*2],.08);}}
      else if(v===3){for(const side of [-1,1])for(const zz of [-25,25]){const xx=x+side*29;for(const dx of [-10,10])column(xx+dx,z+zz,19,mat,.9);block(xx,20,z+zz,23,3,23,mat);pole(xx,25,z+zz,10,7,mat,true);emit(cylinder,water,xx,28.6,z+zz,9,.06,9);pipe(xx+11,12,z+zz,25,.75,'y');}}
      else if(v===4){for(const side of [-1,1])for(let j=0;j<3;j++)basin(x+side*28,z-33+j*33,31,27);for(let j=0;j<8;j++)pipe(x-47+j*13,3,z-46,8,.5,'z');}
      else{for(const side of [-1,1]){block(x+side*30,17,z-15,23,34,25,mat,true);gear(x+side*30,17,z-.9,7,s.number);for(const dx of [-7,7])pipe(x+side*30+dx,8,z+12,40,.7,'z');}block(x,38,z-15,85,5,27,mat);}
    }else if(s.number===2){
      if(v===0){for(const side of [-1,1])for(let j=0;j<6;j++){const zz=z-25+j*10;column(x+side*33,zz,j%3===0?12:38,mat,2);if(j<4)block(x+side*33,39,zz+4,5,2,13,mat);}broken(x,z,45,36,mat);}
      else if(v===1){for(const zz of [-30,0,30])for(const side of [-1,1]){arch(x+side*23,z+zz,19,24,mat);const fallen=block(x+side*24,3,z+zz+6,3,6,15,mat,true,side*.55);vine(x+side*32,z+zz,9,18,side*Math.PI/2);}}
      else if(v===2){for(const side of [-1,1])for(const dz of [-32,26]){block(x+side*42,28,z+dz,12,56,14,mat,true,side*.06);block(x+side*42,8,z+dz,18,16,20,mat);for(let j=0;j<5;j++)block(x+side*42,8+j*9,z+dz+7.2,12,.35,.2,recess);}broken(x,z,65,48,rockMat);}
      else if(v===3){for(const side of [-1,1])for(const dz of [-30,25]){const xx=x+side*31;for(const edge of [-1,1])block(xx+edge*10,7,z+dz,2,14,22,mat,true);block(xx,14,z+dz,23,2,24,mat);block(xx,3,z+dz+6,15,6,9,rockMat,true,.17*side);}broken(x,z,40,45,mat);}
      else if(v===4){for(let ring=0;ring<5;ring++){const r=24+ring*5;for(let i=0;i<24;i++){const a=i/24*Math.PI*2;if(Math.abs(Math.cos(a))<.25)continue;block(x+Math.cos(a)*r,ring*.65,z+Math.sin(a)*r,6,.8,4,mat,false,-a);}}for(const side of [-1,1])column(x+side*36,z-38,34,mat,2);}
      else{for(const side of [-1,1]){column(x+side*28,z-10,54,mat,3);block(x+side*29,22,z+18,10,44,8,mat,true);vine(x+side*28,z-6,20,38);}block(x,56,z-10,65,3,8,mat);broken(x,z,42,42,mat);}
    }else if(s.number===3){
      if(v===0||v===5){for(let j=0;j<6;j++){const zz=z-d*.35+j*d*.14;for(const side of [-1,1])block(x+side*32,24,zz,7,48,7,mat,true);block(x,49,zz,72,3,7,steel);if(v===5)for(const side of [-1,1])block(x+side*23,19,zz,2.8,38,18,mat,true,side*.4);}}
      else if(v===1){for(let j=0;j<12;j++)for(const side of [-1,1]){const zz=z-47+j*8;block(x+side*25,20,zz,3,40,14,mat,true,side*.5);block(x+side*33,24,zz,3,48,4,steel);}}
      else if(v===2){for(const side of [-1,1]){block(x+side*37,15,z,8,30,80,mat,true);for(let j=0;j<8;j++){block(x+side*32,4,z-38+j*11,4,8,5,rust);beam([x+side*13,.2,z-47],[x+side*13,.2,z+47],.22);}}for(let j=0;j<8;j++)block(x,33,z-42+j*12,83,2.5,3,steel);}
      else if(v===3){for(let j=0;j<3;j++){const zz=z-32+j*32;for(const side of [-1,1]){block(x+side*29,25,zz,10,50,12,mat,true);block(x+side*20,15,zz,6,30,9,rust,true);}block(x,52,zz,70,4,14,mat);}}
      else{for(const side of [-1,1])for(let j=0;j<4;j++){const xx=x+side*29,zz=z-35+j*24;block(xx,5,zz,17,10,17,steel,true);gear(xx,6,zz+8.6,3.5,s.number);pipe(xx+side*10,12,zz,20,.5,'y');}for(const side of [-1,1])lattice(x+side*40,8,z+10,20,8);}
    }else if(s.number===4){
      for(const side of [-1,1])for(let j=0;j<4;j++){const xx=x+side*(v===2?44:32),zz=z-d*.32+j*d*.2,h=range(15,32);column(xx,zz,h,mat,1.5);vine(xx+side*1.6,zz,h*.6,h*1.3,side*Math.PI/2);if(j<3)block(xx,h,z-d*.22+j*d*.2,3,2,d*.22,mat);}
      if(v===0)for(const zz of [-25,25])for(const side of [-1,1])arch(x+side*24,z+zz,18,19,mat);
      if(v===1)for(const side of [-1,1])basin(x+side*24,z,22,34,mat);
      if(v===2){for(let j=0;j<6;j++){const zz=z-45+j*18;for(const side of [-1,1])beam([x,30,zz],[x+side*52,16,zz],.16,steel);}for(const side of [-1,1])lattice(x+side*50,18,z+42,20,16);}
      if(v===3||v===4)for(const side of [-1,1])for(let j=0;j<6;j++){const xx=x+side*range(18,42),zz=z+range(-38,38);pole(xx,9,zz,.9,18,kit.bark,true);for(let l=0;l<6;l++)emit(plane,foliage,xx+range(-5,5),range(16,25),zz+range(-5,5),9,9,1,random()*6,random());if(v===4)beam([xx,.5,zz],[xx+side*8,2,zz+8],.4,kit.bark);}
      if(v===5)for(const side of [-1,1]){block(x+side*29,22,z-8,18,44,20,mat,true);for(let j=0;j<6;j++)vine(x+side*29+j%2*6,z+2.2,8+j*7,20);block(x,46,z-8,78,3,23,mat);}
    }else if(s.number===5){
      if(v===0)for(const side of [-1,1])for(let j=0;j<6;j++){column(x+side*32,z-29+j*12,25,mat,1.1);pipe(x+side*29,24,z,68,1.4,'z');}
      else if(v===1){for(const side of [-1,1])for(const zz of [-28,28])basin(x+side*24,z+zz,25,45);}
      else if(v===2){for(const side of [-1,1])for(let j=0;j<4;j++){const xx=x+side*43,zz=z-39+j*26;pole(xx,12,zz,10,24,mat,true);emit(cylinder,water,xx,24.1,zz,9.2,.08,9.2);pipe(xx+side*11,12,zz,24,1,'y');}}
      else if(v===3){for(const side of [-1,1])for(let j=0;j<3;j++){const xx=x+side*31,zz=z-32+j*32;block(xx,6,zz,16,12,19,steel,true);turbine(xx,7,zz+10,5,s.number,j);pipe(xx+side*10,12,zz,24,1,'y');}for(let j=0;j<5;j++)pipe(x,24,z-40+j*20,84,.7,'x');}
      else if(v===4){for(const side of [-1,1])basin(x+side*30,z,36,94);for(let j=0;j<5;j++){const zz=z-40+j*20;block(x,.45,zz,90,.6,4.5,steel);for(const side of [-1,1])beam([x-45,1.8,zz+side*2.2],[x+45,1.8,zz+side*2.2],.1);}}
      else{for(const side of [-1,1]){block(x+side*30,16,z,22,32,45,mat,true);for(let j=0;j<4;j++){pipe(x+side*25,4+j*6,z,60,.6,'z');block(x+side*17,2+j*7,z+23,2,2,.5,steel);}}block(x,34,z-12,83,3,20,mat);}
    }else if(s.number===6){
      if(v===0){for(const side of [-1,1])for(let row=0;row<2;row++)for(let j=0;j<10;j++)column(x+side*(22+row*19),z-31+j*7,32,mat,1);}
      else if(v===1){for(const side of [-1,1])for(let j=0;j<6;j++){const zz=z-43+j*17;column(x+side*26,zz,j%3===0?17:43,mat,1.6);block(x+side*28,44,zz,6,2.5,18,mat);}broken(x,z,35,34,mat);}
      else if(v===2){for(const side of [-1,1])for(let j=0;j<6;j++){const xx=x+side*range(23,48),zz=z-43+j*17;block(xx,range(2,8),zz,range(7,16),range(4,20),range(8,17),mat,true);for(let k=0;k<4;k++)block(xx,4+k*3,zz+8,.12,.12,.1,recess);}broken(x,z,50,49,mat);}
      else if(v===3){for(const side of [-1,1])for(const dz of [-33,0,33]){column(x+side*33,z+dz,53,mat,2.5);for(const yy of [18,35,52])block(x+side*33,yy,z+dz,12,2,35,mat);}for(const yy of [18,35,52])block(x,yy,z-33,75,2,8,mat);}
      else if(v===4){for(const side of [-1,1]){block(x+side*30,10,z-12,26,20,36,mat,true,side*.12);column(x+side*40,z+28,44,mat,2.5);}broken(x,z,60,46,mat);}
      else{for(const side of [-1,1]){block(x+side*28,36,z-5,12,72,14,mat,true);block(x+side*28,4,z-5,24,8,28,mat);for(const zz of [-22,20])column(x+side*42,z+zz,28,mat,2);}block(x,74,z-5,70,3,14,mat);}
    }else if(s.number===7){
      if(v===0||v===4){for(const side of [-1,1]){block(x+side*30,23,z-15,16,46,22,mat,true);for(let j=0;j<5;j++)block(x+side*30,6+j*8,z-3.8,15,.7,.3,stripes);}block(x,48,z-15,80,4,24,mat);for(const side of [-1,1])lattice(x+side*28,15,z+24,27,15);}
      else if(v===1){for(const side of [-1,1])for(let j=0;j<4;j++){const xx=x+side*25,zz=z-38+j*25;lattice(xx,10,zz+8,20,10);block(xx,10,zz,21,.5,18,steel);for(const sx of [-1,1])lattice(xx+sx*10,10,zz,16,10);}}
      else if(v===2){for(const side of [-1,1]){block(x+side*37,.14,z,40,.28,94,recess);for(let j=0;j<52;j++)block(x+side*37,.32,z-46+j*1.8,39,.18,.12,steel);for(const dx of [-20,20])block(x+side*37+dx,.6,z,.6,1.2,94,stripes);}for(let j=0;j<5;j++)block(x,26,z-40+j*20,110,2,5,mat);}
      else if(v===3){for(const side of [-1,1]){griever(x+side*28,z-5);lattice(x+side*28,11,z-28,35,11);pipe(x+side*44,12,z,74,1,'z');}for(let j=0;j<5;j++)block(x,32,z-43+j*20,100,3,6,steel);}
      else{for(const side of [-1,1]){block(x+side*29,20,z-10,20,40,34,mat,true);for(let j=0;j<6;j++)block(x+side*29,7+j*5,z+7.2,16,2,.25,steel);}block(x,43,z-10,85,4,35,mat);}
    }else{
      if(v===0||v===1){const num=v===0?2:3;for(const side of [-1,1])for(let j=0;j<num;j++){const xx=x+side*(v===0?31:25),zz=z-30+j*(60/(num-1));block(xx,14,zz,19,28,15,mat,true);turbine(xx,16,zz+8.1,v===0?8:7,s.number,j);}for(let j=0;j<4;j++)pipe(x,36,z-31+j*20,w-12,1.2,'x');}
      else if(v===2){for(const side of [-1,1])for(let j=0;j<4;j++){const xx=x+side*43,zz=z-35+j*24;block(xx,17,zz,25,34,13,steel,true);gear(xx,17,zz+7.1,10-j*.7,s.number);pipe(xx+side*15,22,zz,44,.6,'y');}}
      else if(v===3){for(const side of [-1,1]){for(let j=0;j<7;j++)pipe(x+side*25,8+j*3,z,95,.65,'z');for(let j=0;j<6;j++)column(x+side*44,z-40+j*16,39,mat,1.3);}for(let j=0;j<6;j++)pipe(x,35,z-40+j*16,95,.7,'x');}
      else if(v===4){for(const side of [-1,1])for(let j=0;j<4;j++){const xx=x+side*29,zz=z-35+j*23;pole(xx,14,zz,6,28,steel,true);for(let l=0;l<10;l++)emit(ringGeo,rust,xx,3+l*2.5,zz,7,7,7,0,Math.PI/2);block(xx,29,zz,13,2,13,signal);}}
      else{for(const side of [-1,1]){block(x+side*28,24,z-9,18,48,33,mat,true);for(let j=0;j<6;j++)gear(x+side*28,8+j*6,z+8,2.3,s.number);lattice(x+side*28,18,z+22,24,18);}block(x,51,z-9,83,4,36,mat);}
    }
    // A discoverable control station at the end of every regional expedition.
    if(v===5){
      block(x+12,1.3,z+16,3,2.6,1.5,steel,true);block(x+12,2.2,z+16.8,2.5,1.1,.08,signal);
      const panel=new THREE.Mesh(box,steel);panel.position.set(x+21,14,z-20);panel.scale.set(12,14,1.5);panel.castShadow=true;panel.userData.dynamic=true;scene.add(panel);
      const control={prompt:'E · Acionar o mecanismo do setor',at:[x+10,z+19],target:14,mesh:panel,base:14};moving.push({mesh:panel,x:x+21,z:z-20,control,sector:s.number});
      actions.set(site.id,control);
    }
    counts[site.id]=pieces-before;
  }
  // Long avenues carry repeated infrastructure between destinations, not empty grass.
  for(const route of mazePlan.routes.filter(r=>r.sector)){
    const s=sectors[route.sector-1],mat=mats[s.number-1];
    for(let p=1;p<route.points.length;p++){
      const [ax,az]=route.points[p-1],[bx,bz]=route.points[p],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
      for(let k=28;k<length;k+=32){const t=k/length,x=ax+dx*t,z=az+dz*t;if(sectorSites.some(site=>Math.abs(site.x-x)<site.w/2+12&&Math.abs(site.z-z)<site.d/2+12))continue;
        const edge=route.width/2-5;
        for(const side of [-1,1]){
          const xx=x+nx*edge*side,zz=z+nz*edge*side;
          if(s.number===1||s.number===5){column(xx,zz,23,mat,1);beam([xx,21,zz],[xx+dx/length*25,21,zz+dz/length*25],.65,rust);}
          else if(s.number===2||s.number===6){column(xx,zz,14+(k%3)*6,mat,1.4);block(xx+nx*side*2,2,zz+nz*side*2,4,4,5,mat,true);}
          else if(s.number===3||s.number===8){block(xx,15,zz,2.5,30,4,steel,true);block(xx+nx*side*2,7,zz+nz*side*2,5,14,6,mat,true);}
          else if(s.number===4){column(xx,zz,18,mat,1.2);vine(xx,zz,13,26,Math.atan2(dx,dz));}
          else{block(xx,9,zz,3,18,3,steel,true);block(xx,3,zz,4,1,4,stripes);}
        }
        if(route.width>20&&k%64===28)beam([x+nx*edge,30,z+nz*edge],[x-nx*edge,30,z-nz*edge],.8,mat);
      }
    }
  }
  // Edge dressing covers the secondary labyrinth as well as the main itineraries.
  for(let row=1;row<WORLD.size-1;row++)for(let col=1;col<WORLD.size-1;col++){
    const x=(col-WORLD.mid)*WORLD.cell,z=(row-WORLD.mid)*WORLD.cell;
    if(Math.abs(x)<WORLD.clearingHalf+10&&Math.abs(z)<WORLD.clearingHalf+10)continue;
    if(random()>.23||sectorSites.some(site=>Math.abs(x-site.x)<site.w/2+8&&Math.abs(z-site.z)<site.d/2+8))continue;
    const c=cells[row*WORLD.size+col],side=c.walls[3]?-1:c.walls[1]?1:0;if(!side)continue;
    const n=sectorNumberAt(x,z),xx=x+side*5.8,mat=mats[n-1];
    if(n===1||n===5)pipe(xx,2,z,11,.48);
    else if(n===2||n===6)block(xx,2,z,2,4,3,mat,true,range(-.3,.3));
    else if(n===4)vine(xx,z,8,18,Math.PI/2);
    else{block(xx,4,z,.6,8,2,steel);for(const y of [2,4,6])block(xx-side*.5,y,z,1.2,.2,2.5,rust);}
  }
  for(const batch of groups.values()){
    const mesh=new THREE.InstancedMesh(batch.geo,batch.mat,batch.data.length);batch.data.forEach((p,i)=>{tmp.position.set(p.x,p.y,p.z);tmp.scale.set(p.sx,p.sy,p.sz);tmp.rotation.set(0,p.ry,p.rz);if(p.quaternion)tmp.quaternion.copy(p.quaternion);tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);});mesh.castShadow=!numberMaterials.includes(batch.mat);mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);chunkRegistry.push({mesh,x:batch.x,z:batch.z});
  }
  for(const item of moving)chunkRegistry.push({mesh:item.mesh,x:item.x,z:item.z});
  return {counts,actions,pieces,batches:groups.size,markings,
    update(time,dt){for(const item of moving){if(!item.mesh.visible)continue;if(item.spin)item.mesh.rotation.z=time*item.spin;if(item.control)item.mesh.position.y=THREE.MathUtils.lerp(item.mesh.position.y,item.control.target,1-Math.exp(-dt*2));}},
    interact(id){const c=actions.get(id);if(!c)return null;c.target=c.target>c.base?c.base:c.base+12;return c.target>c.base?'Mecanismo acionado. A comporta foi elevada.':'Mecanismo acionado. A comporta retornou.';},
  };
}
