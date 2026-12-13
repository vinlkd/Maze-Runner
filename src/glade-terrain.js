import * as THREE from 'three';
import {WORLD, BUILDING_SCALE_XZ, settlement, distanceToTrail} from './locations.js';

export function terrainHeight(x, z) {
  if(Math.max(Math.abs(x),Math.abs(z)) >= WORLD.clearingHalf - 2)return 0;
  let clearance=Infinity;
  for(const site of settlement){
    const dx=Math.max(0,Math.abs(x-site.x)-site.w*BUILDING_SCALE_XZ/2-1),dz=Math.max(0,Math.abs(z-site.z)-site.d*BUILDING_SCALE_XZ/2-1);
    clearance=Math.min(clearance,Math.hypot(dx,dz));
  }
  const flat=Math.min(1,clearance/4,Math.max(0,distanceToTrail(x,z)-2)/3);
  if(flat===0)return 0;
  const amplitude=x<0?.12:.44;
  return amplitude*(Math.sin(x*.073)*Math.cos(z*.061)*.65+Math.sin(x*.029+z*.047)*.35)*flat;
}

export function createGladeTerrainGeometry(){
  const geo=new THREE.PlaneGeometry(WORLD.clearingHalf*2,WORLD.clearingHalf*2,145,145),positions=geo.attributes.position;
  for(let i=0;i<positions.count;i++)positions.setZ(i,terrainHeight(positions.getX(i),-positions.getY(i)));
  geo.computeVertexNormals();return geo;
}

export function generateGladeTrees(seed=19003){
  let state=seed>>>0;const random=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
  const forest=[],northwest=[],map=settlement.find(s=>s.id==='maproom'),half=WORLD.clearingHalf,scale=BUILDING_SCALE_XZ;
  for(let tries=0;forest.length<210&&tries<20000;tries++){
    const x=5+random()*(half-11),z=-half+6+random()*(half*2-12);
    if(Math.hypot(x-map.x,z-map.z)<13*scale)continue;
    if(settlement.some(s=>s.id!=='maproom'&&Math.abs(x-s.x)<s.w*scale/2+2*scale&&Math.abs(z-s.z)<s.d*scale/2+2*scale))continue;
    if(distanceToTrail(x,z)<2.4||forest.some(t=>Math.hypot(x-t.x,z-t.z)<4.3*scale))continue;
    forest.push({x,z,height:(15+random()*13)*scale,diameter:(.6+random()*.6)*scale});
  }
  for(let row=0;row<3;row++)for(let col=0;col<3;col++)northwest.push({x:-half*.85+(col-1)*4*scale+(random()-.5),z:-half*.85+(row-1)*4*scale+(random()-.5),height:(16+random()*9)*scale,diameter:(.6+random()*.6)*scale});
  return {forest,northwest};
}
