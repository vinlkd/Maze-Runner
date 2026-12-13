import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {WORLD,GLADE,PLAYER_SCENE_HEIGHT,settlement} from '../src/locations.js';
import {buildArchitecture} from '../src/architecture.js';
import {gladePerimeterParts} from '../src/glade-perimeter.js';
import {generateGladeTrees,terrainHeight} from '../src/glade-terrain.js';
import {generateMaze} from '../src/maze-layout.js';
import {createGrassGeometry} from '../src/grass-geometry.js';

function fixture(){
  const scene=new THREE.Scene(),m=new THREE.MeshStandardMaterial(),colliders=[];
  const kit={box:new THREE.BoxGeometry(1,1,1),timber:m,bark:m,rockMat:m,concrete:m,darkConcrete:m,roofMat:m,foliage:m,ivyMaterial:m,surfaces:{soil:m},texture:()=>new THREE.Texture(),range:(a,b)=>(a+b)/2,random:()=>.5,
    addCollider:(x,z,w,d,minY=0,maxY=Infinity)=>{const c={x,z,w,d,minY,maxY,active:true};colliders.push(c);return c;},mazeWalls:[],mazePlan:generateMaze(),chunkRegistry:[],windUniform:{value:0}};
  return {scene,colliders,architecture:buildArchitecture(scene,kit)};
}

test('the previous player scale and larger clearing preserve the new arrangement',()=>{
  assert.equal(WORLD.clearingHalf*2,290);assert.equal(PLAYER_SCENE_HEIGHT,4);assert.equal(settlement.length,9);
  const expected={box:[0,0,6,8],tower:[-25,-18,6,6],garden:[-65,-45,40,40],slammer:[-88,25,4,8],homestead:[-82,82,16,16],kitchen:[-35,88,12,7],grove:[45,75,15,12],maproom:[55,10,10,10],pens:[55,-65,25,20]};
  for(const s of settlement){const [x,z,w,d]=expected[s.id];assert.deepEqual([s.x,s.z,s.w,s.d],[x*1.45,z*1.45,w,d]);assert.ok(Math.abs(s.x)+s.w<145);assert.ok(Math.abs(s.z)+s.d<145);}
});

test('100 m perimeter encloses the 290 m interior with four 12 m openings and regular buttresses',()=>{
  const parts=gladePerimeterParts();assert.equal(GLADE.wallThickness,15);assert.equal(GLADE.sideLength,320);
  assert.equal(parts.filter(p=>p.kind==='wall').length,8);assert.equal(parts.filter(p=>p.kind==='pillar').length,112);
  const inside=(x,z)=>parts.some(p=>Math.abs(x-p.x)<p.sx/2&&Math.abs(z-p.z)<p.sz/2);
  for(const p of parts){assert.equal(p.y-p.sy/2,0);assert.equal(p.y+p.sy/2,100);}
  for(const [x,z] of [[0,-152.5],[152.5,0],[0,152.5],[-152.5,0]])assert.equal(inside(x,z),false);
  for(const [x,z] of [[7,-152.5],[152.5,7],[7,152.5],[-152.5,7]])assert.equal(inside(x,z),true);
  assert.equal(Math.max(...parts.map(p=>p.x+p.sx/2)),160);assert.equal(Math.min(...parts.map(p=>p.x-p.sx/2)),-160);
});

test('eastern forest has 210 mature trees, a clear map hut opening and nine northwest trees',()=>{
  const {forest,northwest}=generateGladeTrees();assert.equal(forest.length,210);assert.equal(northwest.length,9);
  for(const t of forest){assert.ok(t.x>0&&t.x<145);assert.ok(t.height>=30&&t.height<=56);assert.ok(t.diameter>=1.2&&t.diameter<=2.4);assert.ok(Math.hypot(t.x-55*1.45,t.z-10*1.45)>=26);}
  assert.ok(northwest.every(t=>t.x<-110&&t.z<-110));
  for(let x=-100;x<=100;x+=3)for(let z=-100;z<=100;z+=3)assert.ok(Math.abs(terrainHeight(x,z))<=.5);
  for(const s of settlement)assert.equal(terrainHeight(s.x,s.z),0);
});

test('enlarged landmarks align floors, bedding and functional door collisions',()=>{
  const {scene,colliders,architecture:a}=fixture();scene.updateMatrixWorld(true);
  const top=id=>new THREE.Box3().setFromObject(a.groups.get(id)).max.y;
  assert.ok(Math.abs(top('tower')-36)<.02);assert.ok(Math.abs(top('homestead')-12)<.02);assert.ok(Math.abs(top('maproom')-10)<.02);assert.ok(Math.abs(top('kitchen')-9)<.02);
  assert.equal(a.upperFloors[0].height,28);assert.equal(a.actions.get('tower').destination[1],28+PLAYER_SCENE_HEIGHT);
  assert.deepEqual([a.farm.rows,a.farm.bedWidth,a.farm.bedLength,a.farm.bedHeight,a.farm.aisle],[12,2.5,18,.3,.8]);
  assert.equal(a.beds.length,4);assert.ok(a.beds.every(b=>Math.hypot(b.x+82*1.45,b.z-82*1.45)<16));
  const door=colliders.find(c=>c.x===-88*1.45&&c.z===25*1.45+8&&c.w===2.4);assert.ok(door.active);a.interact('slammer');a.update(1,.1);assert.equal(door.active,false);
  a.interact('box');for(let i=0;i<180;i++)a.update(i/30,1/30);assert.ok(a.liftHeight>-.01);
  scene.updateMatrixWorld(true);scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
});

test('curved grass triangles have valid normals and no degenerate surfaces',()=>{
  const g=createGrassGeometry(),p=g.attributes.position,idx=g.index.array;
  assert.ok(g.attributes.normal.array.every(Number.isFinite));const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  for(let i=0;i<idx.length;i+=3){a.fromBufferAttribute(p,idx[i]);b.fromBufferAttribute(p,idx[i+1]);c.fromBufferAttribute(p,idx[i+2]);assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-12);}
});
