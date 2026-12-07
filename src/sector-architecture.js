import * as THREE from 'three';
import {WORLD,sectors,sectorSites,moduleAt} from './locations.js';

// One modular brutalist vocabulary; density, dampness and roof openings vary.
export function buildSectorArchitecture(scene,kit){
 const {box,concrete,darkConcrete,ivyMaterial,range,random,addCollider,chunkRegistry}=kit;
 const groups=new Map(),counts={},actions=new Map(),markings=[];
 const puddleGeo=new THREE.CircleGeometry(1,14);
 const cylinder=new THREE.CylinderGeometry(1,1,1,8),plane=new THREE.PlaneGeometry(1,1);
 const steel=new THREE.MeshStandardMaterial({color:'#444d4d',metalness:.65,roughness:.55});
 const recess=new THREE.MeshStandardMaterial({color:'#172025',roughness:.85});
 const puddle=new THREE.MeshPhysicalMaterial({color:'#526262',roughness:.12,metalness:.2,transparent:true,opacity:.68});
 const ivyLevels=[.6,.2,.35,.9,.75,.12,.2,.4];let pieces=0;
 function emit(geo,mat,x,y,z,sx,sy,sz,ry=0,rx=0){const gx=Math.floor(x/100),gz=Math.floor(z/100),key=geo.uuid+mat.uuid+gx+':'+gz;if(!groups.has(key))groups.set(key,{geo,mat,x:gx*100+50,z:gz*100+50,data:[]});groups.get(key).data.push({x,y,z,sx,sy,sz,ry,rx});pieces++;}
 function block(x,y,z,w,h,d,mat=concrete,solid=false){emit(box,mat,x,y,z,w,h,d);if(solid)addCollider(x,z,w,d,y-h/2,y+h/2);}
 function pole(x,y,z,r,h,mat=steel){emit(cylinder,mat,x,y,z,r,h,r);}
 for(const site of sectorSites){
  const {x,z,w,d,variant:v,sectorNumber:n}=site,before=pieces;
  if(n===7&&v>=3){counts[site.id]=0;continue;}
  block(x,.035,z,w-1,.07,d-1,darkConcrete);
  for(const side of [-1,1]){
   const xx=x+side*(w/2-5);
   block(xx,15,z,3,30,d-8,concrete,true);
   for(const zz of [-d/2+5,d/2-5]){block(xx,20,z+zz,4,40,4,concrete,true);block(xx,40.8,z+zz,6,1.6,6,darkConcrete);}
   if(v%2===0)block(xx-side*5,31,z,10,1.5,d-12,concrete);
   if(random()<ivyLevels[n-1])emit(plane,ivyMaterial,xx-side*1.56,19,z,10,28,1,side<0?Math.PI/2:-Math.PI/2);
   for(let j=0;j<4;j++){const zz=z-d*.3+j*d*.2;block(xx-side*2,1.1,zz,2,2.2,3,darkConcrete);}
  }
  if(v===1){
   // Every section has a recessed origin chamber, reachable by its patrol spine.
   const nestZ=z-d/2+4;
   block(x,7,nestZ,14,14,1,recess);block(x,14.5,nestZ,17,1.4,3,concrete);
   for(const side of [-1,1]){block(x+side*8,7,nestZ,2,14,3,concrete,true);pole(x+side*6.7,6,nestZ+1,.18,12);}
   for(let j=0;j<4;j++)block(x,2+j*2.5,nestZ+.6,13,.15,.25,steel);
  }
  if(v===2||v===4){for(const side of [-1,1])for(let j=0;j<3;j++)block(x+side*(w/2-12),9,z-d*.3+j*d*.3,5,18,3,concrete,true);}
  if(v===3){for(const zz of [-d*.32,d*.32])block(x,29,z+zz,w-6,2,4,concrete);}
  if(v===5&&n!==7){
   const toward=new THREE.Vector2(x,z).normalize();
   block(x+toward.x*18,25,z+toward.y*18,w-4,50,3,concrete,true);
   for(const side of [-1,1])block(x+side*12,2,z,5,4,5,darkConcrete,true);
  }
  for(let j=0;j<2+Math.floor(ivyLevels[n-1]*5);j++){
   const px=x+range(-w*.32,w*.32),pz=z+range(-d*.32,d*.32);
   emit(puddleGeo,puddle,px,.085,pz,range(1.4,4),range(1.2,3),1,0,-Math.PI/2);
  }
  counts[site.id]=pieces-before;
 }
 // Shared transitional galleries: overhead concrete links and recessed bridges.
 for(const route of kit.mazePlan.routes.filter(r=>r.kind==='gate-approach'))for(let p=1;p<route.points.length;p++){
  const [ax,az]=route.points[p-1],[bx,bz]=route.points[p],length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length;
  for(let j=25;j<length;j+=40){const x=ax+dx*j,z=az+dz*j;for(const side of [-1,1])block(x-dz*side*3.8,14,z+dx*side*3.8,.6,28,.6,concrete);if(Math.round(j)%80===25)block(x,28,z,dz?8:2,1.2,dx?8:2,concrete);block(x,.12,z,dx?10:7,.24,dz?10:7,steel);}
 }
 const dummy=new THREE.Object3D();
 for(const batch of groups.values()){
  const mesh=new THREE.InstancedMesh(batch.geo,batch.mat,batch.data.length);
  batch.data.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx,p.ry,0);dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=batch.mat!==puddle;mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);chunkRegistry.push({mesh,x:batch.x,z:batch.z});
 }
 return {counts,actions,pieces,batches:groups.size,markings,update(){},interact(){return null;}};
}
