import * as THREE from 'three';
import {GLADE} from './locations.js';

export function gladePerimeterParts(){
  const parts=[];
  for(let side=0;side<4;side++){
    const angle=side*Math.PI/2,c=Math.round(Math.cos(angle)),s=Math.round(Math.sin(angle));
    for(const direction of [-1,1]){
      const width=GLADE.outerHalf-GLADE.gateWidth/2,along=direction*(GLADE.outerHalf+GLADE.gateWidth/2)/2,out=GLADE.half+GLADE.wallThickness/2;
      parts.push({kind:'wall',side,x:s*out+c*along,z:-c*out+s*along,y:50,sx:side%2?15:width,sy:100,sz:side%2?width:15});
    }
    for(let along=-Math.floor((GLADE.half-1)/10)*10;along<=Math.floor((GLADE.half-1)/10)*10;along+=10){
      if(along===0)continue;const inward=GLADE.half-GLADE.pillarDepth/2;
      parts.push({kind:'pillar',side,x:s*inward+c*along,z:-c*inward+s*along,y:50,sx:side%2?1.5:2,sy:100,sz:side%2?2:1.5});
    }
  }
  return parts;
}

export function buildGladePerimeter(scene,{box,concrete,addCollider}){
  const parts=gladePerimeterParts(),dummy=new THREE.Object3D();
  const mesh=new THREE.InstancedMesh(box,concrete,parts.length);
  parts.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);addCollider(p.x,p.z,p.sx,p.sz,0,100);});
  mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
  return {parts,wallRecords:parts,dimensions:GLADE};
}
