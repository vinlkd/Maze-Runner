import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import './style.css';
import { WORLD, GLADE, PLAYER_HEIGHT, PLAYER_SCENE_HEIGHT, PLAYER_RADIUS, POND, settlement, sectors, locations, trails, distanceToTrail, onBuildingSite, regionAt, wallThicknessAt, EXIT, BRIDGES } from './locations.js';
import { buildArchitecture } from './architecture.js';
import { setupExploration } from './region-exploration.js';
import { generateMaze } from './maze-layout.js';
import { createPlayerMotion } from './player-motion.js';
import { createImmersion } from './immersion.js';
import { loadSurfaceMaterials } from './surface-materials.js';
import { createGrassGeometry } from './grass-geometry.js';
import {buildGladePerimeter} from './glade-perimeter.js';
import {createGladeTerrainGeometry,generateGladeTrees,terrainHeight} from './glade-terrain.js';
import { setupPauseMenu } from './pause-menu.js';

const $ = (id) => document.getElementById(id);
const canvas = $('world');
const mobile = matchMedia('(pointer: coarse)').matches;
const qualityProfiles={
 auto:{pixelRatio:1,maxPixels:1700000,shadowSize:2048,distance:1250,grass:.6,bloom:false},
 high:{pixelRatio:1.4,maxPixels:2600000,shadowSize:2048,distance:1900,grass:1,bloom:true},
 ultra:{pixelRatio:2,maxPixels:5200000,shadowSize:4096,distance:2800,grass:1,bloom:true},
 low:{pixelRatio:.8,maxPixels:800000,shadowSize:512,distance:800,grass:.35,bloom:false},
};
let currentQuality='auto',autoScale=1,averageFrameMs=16.7,qualityCooldown=3,visibilityCooldown=0,mapCooldown=0,headBob=0;
const renderStats={calls:0,triangles:0};
function renderPixelRatio(){const p=qualityProfiles[currentQuality];return Math.min(devicePixelRatio,p.pixelRatio,Math.sqrt(p.maxPixels/(innerWidth*innerHeight)))*(currentQuality==='auto'?autoScale:1);}
let seed = 83731;
function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const range = (a, b) => a + random() * (b - a);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#a5b6ad');
scene.fog = new THREE.FogExp2('#b9c3b0', .00065);
const camera = new THREE.PerspectiveCamera(57, innerWidth / innerHeight, .15, 5500);
camera.position.set(100, 52, 106);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(renderPixelRatio());
renderer.info.autoReset=false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const orbit = new OrbitControls(camera, canvas);
orbit.target.set(-18, 3, -18);
orbit.enableDamping = true;
orbit.dampingFactor = .055;
orbit.minDistance = 6;
orbit.maxDistance = 2600;
orbit.maxPolarAngle = Math.PI * .49;
orbit.update();

const sun = new THREE.DirectionalLight('#fff0cf', 3.8);
sun.position.set(-200, 310, 140);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -180, right: 180, top: 180, bottom: -180, near: 1, far: 2300 });
sun.shadow.bias = -.00025;
sun.shadow.normalBias = .035;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
const sunOffset=sun.position.clone(),shadowFocus=new THREE.Vector3();
function focusShadows(x,z,half=180){if(scene.fog)scene.fog.density=camera.position.y>220?.0002:.00065;shadowFocus.set(x,0,z);sun.target.position.copy(shadowFocus);sun.position.copy(sunOffset).add(shadowFocus);Object.assign(sun.shadow.camera,{left:-half,right:half,top:half,bottom:-half});sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;}
scene.add(new THREE.HemisphereLight('#d9e4e8', '#4d5834', 2.0));
const sky = new Sky();
sky.scale.setScalar(4800);
sky.material.uniforms.turbidity.value = 5;
sky.material.uniforms.rayleigh.value = 1.6;
sky.material.uniforms.mieCoefficient.value = .003;
sky.material.uniforms.mieDirectionalG.value = .82;
sky.material.uniforms.sunPosition.value.copy(sun.position);
scene.add(sky);
// Supply the PBR materials with sky reflections, including the shaded metalwork.
const environmentScene=new THREE.Scene();environmentScene.add(sky.clone());
const environmentGenerator=new THREE.PMREMGenerator(renderer);
scene.environment=environmentGenerator.fromScene(environmentScene,.04,.1,6000).texture;
scene.environmentIntensity=.18;
environmentGenerator.dispose();

function texture(size, draw, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
const surfaces=await loadSurfaceMaterials(renderer);
const {concrete,darkConcrete}=surfaces,concreteMap=concrete.map;
const ground = new THREE.Mesh(createGladeTerrainGeometry(),surfaces.ground);
const bridgeCut=BRIDGES.map(b=>`(abs(groundXZ.x-(${b.x.toFixed(1)}))<${b.axis==='z'?'15.0':'6.0'} && abs(groundXZ.y-(${b.z.toFixed(1)}))<${b.axis==='z'?'6.0':'15.0'})`).join(' || ');
function groundShader(shader,outside=false){
 shader.vertexShader='varying vec2 groundXZ;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngroundXZ=vec2(position.x,-position.y);');
 shader.uniforms.forestColor={value:surfaces.forest.map};
 shader.fragmentShader='uniform sampler2D forestColor; varying vec2 groundXZ;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat groundPatch=sin(groundXZ.x*.067+sin(groundXZ.y*.08))*sin(groundXZ.y*.053);\ndiffuseColor.rgb*=mix(vec3(.86,.89,.74),vec3(1.06,1.03,.86),groundPatch*.5+.5);\nfloat forestFloor=smoothstep(-1.0,5.0,groundXZ.x+groundPatch*1.5);\ndiffuseColor.rgb=mix(diffuseColor.rgb,texture2D(forestColor,groundXZ/5.0).rgb*vec3(.34,.29,.2),forestFloor);');
 const cuts=outside?`(abs(groundXZ.x)<145.0&&abs(groundXZ.y)<145.0) || length((groundXZ-vec2(${EXIT.x.toFixed(1)},${EXIT.z.toFixed(1)}))/vec2(${EXIT.rx.toFixed(1)},${EXIT.rz.toFixed(1)}))<1.0 || ${bridgeCut}`:'(abs(groundXZ.x)<6.0&&abs(groundXZ.y)<8.0)';
 shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nif(${cuts}) discard;`);
}
ground.material.onBeforeCompile=shader=>groundShader(shader,false);ground.material.customProgramCacheKey=()=> 'glade-ground-200m';
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const outsideMaterial=surfaces.ground.clone();outsideMaterial.onBeforeCompile=shader=>groundShader(shader,true);outsideMaterial.customProgramCacheKey=()=> 'outside-glade-ground';
const outsideGround=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000),outsideMaterial);outsideGround.rotation.x=-Math.PI/2;outsideGround.receiveShadow=true;scene.add(outsideGround);

// A physical 290 m Glade connects to shared rings and eight sealed radial modules.
const {size:N,cell:CELL,mid:MID,clearMin:CLEAR_MIN,clearMax:CLEAR_MAX,clearingHalf:GLADE_HALF}=WORLD;
const HALF=N*CELL/2, GLADE_SCALE=GLADE_HALF/56;
const mazePlan=generateMaze();
const {cells}=mazePlan;
const index=(x,z)=>z*N+x;
const colliders=[],colliderGrid=new Map(),worldChunks=[],wallData=[],trimData=[],pillarData=[],ivyData=[],reliefData=[];
function addCollider(x,z,w,d,minY=0,maxY=Infinity){const c={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY,maxY};colliders.push(c);for(let gx=Math.floor((c.minX-.75)/32);gx<=Math.floor((c.maxX+.75)/32);gx++)for(let gz=Math.floor((c.minZ-.75)/32);gz<=Math.floor((c.maxZ+.75)/32);gz++){const key=gx+':'+gz;if(!colliderGrid.has(key))colliderGrid.set(key,[]);colliderGrid.get(key).push(c);}return c;}
function wall(x,z,horizontal){
 if(Math.max(Math.abs(x),Math.abs(z))<=GLADE.outerHalf+1)return;
 if(Math.hypot(x,z)>WORLD.radius)return;
 if(Math.hypot((x-EXIT.x)/EXIT.rx,(z-EXIT.z)/EXIT.rz)<1.03)return;
 const h=WORLD.wallHeight+range(-.4,.5),thickness=wallThicknessAt(x,z),w=horizontal?CELL+thickness:thickness,d=horizontal?thickness:CELL+thickness;
 wallData.push({x,y:h/2,z,sx:w,sy:h,sz:d,color:'#c6c8c1'});addCollider(x,z,w,d);
 // Inset joints and raised cast-concrete slabs have a physical silhouette and cast shadows.
 const clearingEdge=false;
 const raised=Math.hypot(x,z)<335&&(clearingEdge||random()<.16);
 if(raised){
  for(const face of [-1,1])for(let tier=0;tier<6;tier++)for(let col=0;col<2;col++){
   const along=(col-.5)*CELL/2,depth=range(.15,.38),offset=face*(thickness/2+depth/2);
   reliefData.push({x:x+(horizontal?along:offset),y:3.5+tier*6.8,z:z+(horizontal?offset:along),sx:horizontal?CELL/2-.13:depth,sy:6.58,sz:horizontal?depth:CELL/2-.13,color:new THREE.Color().setHSL(.13,.035,range(.65,.85))});
  }
 }
 trimData.push({x,y:.65,z,sx:w+.08,sy:1.3,sz:d+.08});
 if(random()<.035)pillarData.push({x,y:h/2,z,sx:thickness+.2,sy:h,sz:thickness+.2});
 const inner=regionAt(x,z)==='inner';
 if((inner&&random()<.7)||(!inner&&random()<.10))for(let k=0;k<(inner?2:1);k++){
  const offset=thickness/2+(raised?.42:.035),side=Math.abs(x)>Math.abs(z)?(x>0?-1:1):(z>0?-1:1);
  ivyData.push({x:x+(horizontal?range(-CELL*.35,CELL*.35):side*offset),y:range(7,29),z:z+(horizontal?side*offset:range(-CELL*.35,CELL*.35)),angle:horizontal?(side<0?Math.PI:0):(side<0?-Math.PI/2:Math.PI/2),scale:range(3,7)});
 }
}
for(let z=0;z<N;z++)for(let x=0;x<N;x++){const cx=(x-MID)*CELL,cz=(z-MID)*CELL;if(mazePlan.modules[index(x,z)]===-2)continue;const c=cells[index(x,z)];if(c.walls[0])wall(cx,cz-CELL/2,true);if(c.walls[3])wall(cx-CELL/2,cz,false);if(x===N-1&&c.walls[1])wall(cx+CELL/2,cz,false);if(z===N-1&&c.walls[2])wall(cx,cz+CELL/2,true);}
// Continuous circular outer enclosure; movement uses the matching radial boundary.
for(let i=0;i<512;i++){const angle=(i+.5)*Math.PI*2/512;wallData.push({x:Math.sin(angle)*WORLD.radius,y:WORLD.wallHeight/2,z:Math.cos(angle)*WORLD.radius,sx:WORLD.radius*Math.PI*2/512+.1,sy:WORLD.wallHeight,sz:2,ry:angle,color:'#c6c8c1'});}
const dummy=new THREE.Object3D();
function instances(geo,mat,data,cast=true,receive=true){const mesh=new THREE.InstancedMesh(geo,mat,data.length);data.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx||0,p.ry||0,p.rz||0);if(p.quaternion)dummy.quaternion.copy(p.quaternion);dummy.scale.set(p.sx??1,p.sy??1,p.sz??1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(p.color)mesh.setColorAt(i,new THREE.Color(p.color));});mesh.castShadow=cast;mesh.receiveShadow=receive;scene.add(mesh);return mesh;}
function spatialInstances(geo,mat,data,foliageLOD=false){const bins=new Map();for(const p of data){const x=Math.floor(p.x/128),z=Math.floor(p.z/128),key=x+':'+z;if(!bins.has(key))bins.set(key,{x:x*128+64,z:z*128+64,data:[]});bins.get(key).data.push(p);}for(const b of bins.values()){if(foliageLOD)for(let i=b.data.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[b.data[i],b.data[j]]=[b.data[j],b.data[i]];}const mesh=instances(geo,mat,b.data);mesh.computeBoundingSphere();worldChunks.push({mesh,x:b.x,z:b.z,foliageLOD,fullCount:b.data.length});}}
function updateWorldVisibility(){const aerial=camera.position.y>220,distance=qualityProfiles[currentQuality].distance,distanceSq=distance*distance;for(const c of worldChunks){const dx=camera.position.x-c.x,dz=camera.position.z-c.z;const d2=dx*dx+dz*dz;c.mesh.visible=aerial||d2<distanceSq;if(c.grassLOD){const density=aerial?.12:d2<1600?1:d2<6400?.62:d2<22500?.26:.08;c.mesh.count=Math.max(1,Math.floor(c.fullCount*grassFactor*density));c.mesh.visible=aerial||d2<120000;}if(c.foliageLOD){const full=currentQuality==='ultra'||currentQuality==='high';const density=aerial?.3:d2<10000?1:d2<90000?(full?.75:.5):(full?.4:.22);c.mesh.count=Math.max(1,Math.floor(c.fullCount*density));}}const far=aerial?5500:distance+150;if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();}}
const box=new THREE.BoxGeometry(1,1,1);
const perimeter=buildGladePerimeter(scene,{box,concrete,addCollider});
spatialInstances(box,concrete,wallData);
spatialInstances(box,darkConcrete,trimData);
spatialInstances(box,darkConcrete,pillarData);
spatialInstances(box,concrete,reliefData);
function meshBox(x,y,z,w,h,d,mat=concrete){const m=new THREE.Mesh(box,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;scene.add(m);return m;}
const ivyMap=texture(512,(ctx,s)=>{
 function leaf(x,y,angle,size){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(0,-size);ctx.bezierCurveTo(size,-size,size,size,0,size*.6);ctx.bezierCurveTo(-size,size,-size,-size,0,-size);ctx.fillStyle=['#3d5327','#526435','#647545','#344a2b','#74804a'][Math.floor(random()*5)];ctx.fill();ctx.strokeStyle='#8c98664d';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-size*.7);ctx.lineTo(0,size*.5);ctx.stroke();ctx.restore();}
 for(let i=0;i<32;i++){let x=range(30,s-30),y=range(-90,100);ctx.beginPath();ctx.moveTo(x,y);const length=range(100,500);for(let j=0;j<length;j+=9){x+=range(-8,8);y+=9;ctx.lineTo(x,y);leaf(x+range(-12,12),y,range(-2,2),range(5,12));}ctx.strokeStyle='#4b5031';ctx.lineWidth=1.5;ctx.stroke();}
});
const ivyMaterial=new THREE.MeshStandardMaterial({map:ivyMap,alphaTest:.5,side:THREE.DoubleSide,roughness:.95});
instances(new THREE.PlaneGeometry(1,1),ivyMaterial,ivyData.map(p=>({x:p.x,y:p.y,z:p.z,ry:p.angle,sx:p.scale,sy:p.scale*2,sz:1})),true);

// Winding dirt paths remain clear of vegetation, from each entrance to the camp.
const dirtMap=surfaces.dirt.map;
function pathWidth(x,z){return distanceToTrail(x,z);}
function createTrail(points,width=4.5){
 const vertices=[],uv=[],indices=[];
 for(let i=1;i<points.length;i++){const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),nx=-dz/len*width/2,nz=dx/len*width/2,base=vertices.length/3;vertices.push(ax+nx,.035,az+nz,ax-nx,.035,az-nz,bx+nx,.035,bz+nz,bx-nx,.035,bz-nz);uv.push(0,0,1,0,0,len/12,1,len/12);indices.push(base,base+2,base+1,base+1,base+2,base+3);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,surfaces.dirt);mesh.receiveShadow=true;scene.add(mesh);
}
trails.forEach(t=>createTrail(t));

const windUniform={value:0},windStrength={value:1};
const grassMaterial=new THREE.MeshStandardMaterial({color:'#9eac6c',roughness:1,side:THREE.DoubleSide});
grassMaterial.onBeforeCompile=(shader)=>{shader.uniforms.windTime=windUniform;shader.uniforms.windStrength=windStrength;shader.vertexShader='uniform float windTime; uniform float windStrength; varying float bladeHeight;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nbladeHeight=uv.y;');shader.fragmentShader='varying float bladeHeight;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(.22,.31,.12),vec3(.91,1.04,.63),pow(bladeHeight,.65));');shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 grassWorld = instanceMatrix * vec4(position, 1.0);\ntransformed.x += sin(windTime * 1.7 + grassWorld.x * .25 + grassWorld.z * .19) * pow(uv.y, 2.0) * .13 * windStrength;');};
const grassGeo=createGrassGeometry();
const grassData=[];
for(let i=0;i<300000;i++){const x=range(-GLADE_HALF+2,GLADE_HALF-2),z=range(-GLADE_HALF+2,GLADE_HALF-2);if(x>0&&random()>.08)continue;if(pathWidth(x,z)<2.4+random()*.9||onBuildingSite(x,z)||((x-POND.x)/POND.rx)**2+((z-POND.z)/POND.rz)**2<1.15)continue;const patch=.5+.5*Math.sin(x*.11+Math.sin(z*.08))*Math.cos(z*.13);if(random()>.56+patch*.43)continue;const h=range(.3,.82)*(1+patch*.4);grassData.push({x,y:terrainHeight(x,z)+.01,z,ry:range(0,Math.PI*2),sx:range(.7,1.8),sy:h,sz:1,color:new THREE.Color().setHSL(range(.18,.25),range(.23,.39),range(.24,.4))});}
// Local grass tiles keep distant blades inexpensive without thinning the foreground.
let grassFactor=qualityProfiles[currentQuality].grass;
const grassPatches=[],grassBins=new Map();
for(const blade of grassData){const tx=Math.floor(blade.x/32),tz=Math.floor(blade.z/32),key=tx+':'+tz;if(!grassBins.has(key))grassBins.set(key,{x:tx*32+16,z:tz*32+16,data:[]});grassBins.get(key).data.push(blade);}
for(const tile of grassBins.values()){const mesh=instances(grassGeo,grassMaterial,tile.data,false,true);mesh.computeBoundingSphere();grassPatches.push(mesh);worldChunks.push({mesh,x:tile.x,z:tile.z,grassLOD:true,fullCount:tile.data.length});}
const grass={get count(){return grassPatches.reduce((sum,m)=>sum+m.count,0);},set count(value){grassFactor=THREE.MathUtils.clamp(value/grassData.length,0,1);}};

const barkMap=texture(512,(ctx,s)=>{ctx.fillStyle='#514d3b';ctx.fillRect(0,0,s,s);for(let i=0;i<6500;i++){ctx.strokeStyle=i%2?'#302f2366':'#82775a55';ctx.lineWidth=range(.5,3);const x=random()*s,y=random()*s;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+8,y+16,x-8,y+25,x+range(-6,6),y+range(20,85));ctx.stroke();}},3);
const bark=new THREE.MeshStandardMaterial({map:barkMap,bumpMap:barkMap,bumpScale:.2,roughness:1});
const leafMap=texture(128,(ctx,s)=>{ctx.translate(64,64);for(let i=0;i<24;i++){ctx.save();ctx.rotate(random()*Math.PI*2);const y=range(0,40),r=range(7,17);ctx.beginPath();ctx.ellipse(range(-20,20),y,r,r*.45,range(-1,1),0,Math.PI*2);ctx.fillStyle=['#7b8b48','#9da565','#526e38','#63803d'][i%4];ctx.fill();ctx.restore();}});
const foliage=new THREE.MeshStandardMaterial({map:leafMap,alphaTest:.45,roughness:.95,side:THREE.DoubleSide,color:'#b8c4a6'});
const leaves=[],branches=[],forestStats={trees:0};
function branch(a,b,r1,r2){const vec=new THREE.Vector3().subVectors(b,a),mid=a.clone().add(b).multiplyScalar(.5);branches.push({x:mid.x,y:mid.y,z:mid.z,sx:r1,sy:vec.length(),sz:r1,quaternion:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),vec.normalize())});}
function tree(x,z,h,diameter=.9){
 const groundY=terrainHeight(x,z);forestStats.trees++;
 const base=new THREE.Vector3(x,groundY,z),top=new THREE.Vector3(x+range(-.35,.35),groundY+h*.7,z+range(-.35,.35));branch(base,top,diameter/2,.15);addCollider(x,z,diameter,diameter,groundY,groundY+h*.7);
 for(let j=0;j<7;j++){const angle=j*2.4,end=new THREE.Vector3(x+Math.cos(angle)*h*.19,groundY+h*range(.75,.91),z+Math.sin(angle)*h*.19);branch(new THREE.Vector3(x,groundY+h*.48,z),end,.12,.03);
  for(let k=0;k<24;k++){const r=range(0,h*.12),a=random()*Math.PI*2,scale=range(1.7,3.1);leaves.push({x:end.x+Math.cos(a)*r,y:Math.min(groundY+h-scale*.72,end.y+range(-h*.08,h*.08)),z:end.z+Math.sin(a)*r,rx:range(-1.3,1.3),ry:random()*6.28,rz:range(-1,1),sx:scale,sy:scale,sz:1,color:new THREE.Color().setHSL(range(.23,.3),range(.23,.4),range(.18,.31))});}
 }
}
const vegetation=generateGladeTrees();
for(const t of [...vegetation.forest,...vegetation.northwest])tree(t.x,t.z,t.height,t.diameter);
forestStats.eastern=vegetation.forest.length;forestStats.northwestern=vegetation.northwest.length;
const forestPositions=vegetation.forest.map(t=>[t.x,t.z]);
spatialInstances(new THREE.CylinderGeometry(.38,1,1,10),bark,branches);
spatialInstances(new THREE.PlaneGeometry(1,1),foliage,leaves,true);
const undergrowth=[];
for(const [x,z] of forestPositions){if(onBuildingSite(x,z)||pathWidth(x,z)<3)continue;for(let j=0;j<3;j++){const scale=range(.4,1.2);undergrowth.push({x:x+range(-1,1),y:terrainHeight(x,z)+scale*.35,z:z+range(-1,1),ry:range(0,6.28),rx:range(-.4,.4),sx:scale,sy:scale,sz:1});}}
spatialInstances(new THREE.PlaneGeometry(1,1),foliage,undergrowth,true);
const bushData=[];for(let i=0;i<650;i++){const side=i%4,along=range(-GLADE_HALF+3,GLADE_HALF-3),edge=range(GLADE_HALF-9,GLADE_HALF-2);const x=side<2?along:(side===2?-edge:edge),z=side<2?(side===0?-edge:edge):along;if(x<0||pathWidth(x,z)<4||onBuildingSite(x,z))continue;const scale=range(1.2,3);bushData.push({x,y:range(.5,1.5),z,ry:range(0,6.28),rx:range(-.7,.7),sx:scale,sy:scale,sz:1});}instances(new THREE.PlaneGeometry(1,1),foliage,bushData,true);
const rockMat=new THREE.MeshStandardMaterial({map:concreteMap,color:'#777d66',roughness:1});
const rocks=[];for(let i=0;i<330;i++){const x=range(-GLADE_HALF+2,GLADE_HALF-2),z=range(-GLADE_HALF+2,GLADE_HALF-2);if(pathWidth(x,z)<2.7||onBuildingSite(x,z)||Math.hypot((x-POND.x)/POND.rx,(z-POND.z)/POND.rz)<1.08)continue;const r=range(.12,.8);rocks.push({x,y:r*.2,z,sx:r*1.3,sy:r*.7,sz:r,ry:random()*6,rx:random(),color:new THREE.Color().setHSL(.15,.1,range(.3,.55))});}instances(new THREE.DodecahedronGeometry(1,0),rockMat,rocks,true);

// Timber shelters, corrugated roofs, supplies and a small campfire.
const timber=surfaces.timber;
const roofMap=texture(512,(ctx,n)=>{ctx.fillStyle='#6e7268';ctx.fillRect(0,0,n,n);for(let x=0;x<n;x++){const v=95+Math.sin(x*Math.PI/16)*22;ctx.fillStyle=`rgb(${v},${v+3},${v-3})`;ctx.fillRect(x,0,1,n);}for(let i=0;i<8000;i++){ctx.fillStyle=i%3?'#9d795429':'#29342935';ctx.fillRect(random()*n,random()*n,range(1,5),range(1,20));}},2);
const roofMat=new THREE.MeshStandardMaterial({map:roofMap,bumpMap:roofMap,bumpScale:.11,color:'#a6a99d',roughness:.78,metalness:.38});
const fireSite={x:-20,z:25},firePos=new THREE.Vector3(fireSite.x,.3,fireSite.z);
for(let i=0;i<13;i++){const a=i/13*Math.PI*2;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.42,1),rockMat);rock.position.set(firePos.x+Math.cos(a)*1.4,.25,firePos.z+Math.sin(a)*1.4);rock.scale.y=.65;rock.castShadow=true;scene.add(rock);}
for(let i=0;i<5;i++){const log=meshBox(firePos.x,.25,firePos.z,.25,.25,2.2,timber);log.rotation.y=i*1.1;}
const flameMaterial=new THREE.MeshBasicMaterial({color:'#f7b851',transparent:true,opacity:.75,depthWrite:false});
const flames=[];for(let i=0;i<6;i++){const f=new THREE.Mesh(new THREE.ConeGeometry(.2,1.1,6),flameMaterial);f.position.set(firePos.x+range(-.4,.4),.7,firePos.z+range(-.4,.4));scene.add(f);flames.push(f);}
const fireLight=new THREE.PointLight('#ffad52',13,14,2);fireLight.position.copy(firePos).y=1.4;scene.add(fireLight);

const waterGeo=new THREE.CircleGeometry(1,80);waterGeo.rotateX(-Math.PI/2);
const waterUniform={value:0};
const waterMat=new THREE.MeshPhysicalMaterial({color:'#648078',roughness:.11,metalness:.12,transparent:true,opacity:.68,clearcoat:1,side:THREE.DoubleSide,depthWrite:false});
waterMat.onBeforeCompile=s=>{s.uniforms.waterTime=waterUniform;s.vertexShader='uniform float waterTime;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y += sin(position.x * 15.0 + waterTime) * .008 + cos(position.z * 22.0 + waterTime * .7) * .009;');};
const pond=new THREE.Mesh(waterGeo,waterMat);pond.position.set(POND.x,.065,POND.z);pond.scale.set(POND.rx,1,POND.rz);pond.receiveShadow=true;if(POND.enabled)scene.add(pond);
const bedPositions=[],bedIndices=[];
for(let ring=0;ring<=24;ring++)for(let j=0;j<=96;j++){
 const r=ring/24,a=j/96*Math.PI*2;
 bedPositions.push(POND.x+Math.cos(a)*POND.rx*r,-6*Math.pow(1-r*r,.8)-.03,POND.z+Math.sin(a)*POND.rz*r);
 if(ring<24&&j<96){const i=ring*97+j;bedIndices.push(i,i+1,i+97,i+1,i+98,i+97);}
}
const bedGeo=new THREE.BufferGeometry();bedGeo.setAttribute('position',new THREE.Float32BufferAttribute(bedPositions,3));bedGeo.setIndex(bedIndices);bedGeo.computeVertexNormals();
const lakeBed=new THREE.Mesh(bedGeo,new THREE.MeshStandardMaterial({color:'#454a32',roughness:1,side:THREE.DoubleSide}));lakeBed.receiveShadow=true;if(POND.enabled)scene.add(lakeBed);
const bank=new THREE.Mesh(new THREE.RingGeometry(1,1.15,80),new THREE.MeshStandardMaterial({map:dirtMap,color:'#73765b',side:THREE.DoubleSide,roughness:1}));bank.rotation.x=-Math.PI/2;bank.position.set(POND.x,.045,POND.z);bank.scale.set(POND.rx,POND.rz,1);if(POND.enabled)scene.add(bank);
const reeds=[];for(let i=0;POND.enabled&&i<450;i++){const a=random()*6.28,r=range(1,1.18);reeds.push({x:POND.x+Math.cos(a)*POND.rx*r,y:.02,z:POND.z+Math.sin(a)*POND.rz*r,sx:2,sy:range(1.2,2.2),sz:1,ry:random()*6.28,color:'#75814c'});}instances(grassGeo,grassMaterial,reeds,false,true);

const moteGeo=new THREE.BufferGeometry(),motePositions=new Float32Array(550*3);for(let i=0;i<550;i++){motePositions[i*3]=range(-GLADE_HALF,GLADE_HALF);motePositions[i*3+1]=range(.5,32);motePositions[i*3+2]=range(-GLADE_HALF,GLADE_HALF);}moteGeo.setAttribute('position',new THREE.BufferAttribute(motePositions,3));
const moteMap=texture(32,(ctx,s)=>{const g=ctx.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fffde5');g.addColorStop(.2,'#fffde5aa');g.addColorStop(1,'#fffde500');ctx.fillStyle=g;ctx.fillRect(0,0,s,s);});
const motes=new THREE.Points(moteGeo,new THREE.PointsMaterial({color:'#f3edcd',size:.16,map:moteMap,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(motes);
const birds=[];const birdGeo=new THREE.BufferGeometry();birdGeo.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,0,.15,.2,0,0,-.3,0,0,-.3,0,.15,.2,1,0,0],3));birdGeo.computeVertexNormals();for(let i=0;i<12;i++){const b=new THREE.Mesh(birdGeo,new THREE.MeshBasicMaterial({color:'#263831',side:THREE.DoubleSide}));scene.add(b);birds.push(b);}

const architecture=buildArchitecture(scene,{box,timber,bark,concrete,darkConcrete,roofMat,rockMat,foliage,ivyMaterial,texture,range,random,addCollider,cells,surfaces,windUniform,mazeWalls:[...wallData,...perimeter.wallRecords],mazePlan,chunkRegistry:worldChunks,camera});

// Batch static architecture by material; static shadow maps are refreshed only on edits.
scene.updateMatrixWorld(true);
const batches=new Map();
scene.traverse(object=>{if(!object.isMesh||object.isInstancedMesh||object.userData.dynamic||object===sky||object===pond||flames.includes(object)||birds.includes(object)||Array.isArray(object.material))return;const key=object.material.uuid+object.castShadow+object.receiveShadow;let batch=batches.get(key);if(!batch){batch={material:object.material,cast:object.castShadow,receive:object.receiveShadow,objects:[]};batches.set(key,batch);}batch.objects.push(object);});
for(const batch of batches.values()){if(batch.objects.length<2)continue;const geometries=batch.objects.map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld));const merged=mergeGeometries(geometries);if(merged){const m=new THREE.Mesh(merged,batch.material);m.castShadow=batch.cast;m.receiveShadow=batch.receive;scene.add(m);batch.objects.forEach(o=>o.removeFromParent());}geometries.forEach(g=>g.dispose());}
// Static scenery needs no matrix recomputation on each animation frame.
scene.updateMatrixWorld(true);
scene.traverse(object=>{if(!object.isMesh||object.userData.dynamic||flames.includes(object)||birds.includes(object))return;object.updateMatrix();object.updateMatrixWorld(true);object.matrixAutoUpdate=false;object.matrixWorldAutoUpdate=false;});

const immersion=createImmersion({scene,renderer,camera,sun,sky,concrete,darkConcrete,box,cells,mazePlan,random,range,worldChunks});

const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.16,.6,1.1);bloom.enabled=qualityProfiles[currentQuality].bloom;composer.addPass(bloom);
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},time:{value:0}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform float time;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float v=1.-smoothstep(.25,.8,distance(vUv,vec2(.5)));c.rgb*=.84+.16*v;float grain=fract(sin(dot(vUv+time*.001,vec2(12.9898,78.233)))*43758.5453);c.rgb+=(grain-.5)*.012;gl_FragColor=c;}`});composer.addPass(grade);composer.addPass(new OutputPass());

let mode='walk',effects=true,elapsed=0,last=performance.now(),frame=0,won=false;
let yaw=0,pitch=0,locked=false,walkingTime=0;
const keys=new Set(),player=new THREE.Vector3(0,PLAYER_SCENE_HEIGHT,27),motion=createPlayerMotion();
const minimap=$('minimap'),mapCtx=minimap.getContext('2d');
const exploration=setupExploration({camera,player,orbit,architecture,cells,keys,renderer,getMode:()=>mode,isWon:()=>won,toast,toggleMap,focusShadows,mazePlan,setView,getNight:()=>immersion.status.night,sleep:()=>{immersion.advanceDay();toast("Voc\u00ea dormiu at\u00e9 o amanhecer.");},getActiveSection:()=>immersion.status.activeSection});
function drawMap(){exploration.drawMap();}
window.addEventListener('glade:heading',e=>{yaw=e.detail.yaw;pitch=e.detail.pitch;});

let toastTimer;
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),4500);}
async function lockPointer(){if(mobile)return;try{await canvas.requestPointerLock();}catch{toast('Clique no cenário para capturar o mouse.');}}
function setView(next,{capturePointer=true}={}){const previous=mode;pauseMenu?.close(false);if(next==='control'){if(previous!=='control')immersion.rememberPosition(player);player.set(0,PLAYER_SCENE_HEIGHT+5,1120);motion.reset(5);}else if(previous==='control'){player.copy(immersion.returnPosition);motion.reset(0);}exploration.resetTour();if(document.pointerLockElement)document.exitPointerLock();motion.reset(motion.state.groundY);player.y=motion.state.feetY+PLAYER_SCENE_HEIGHT;mode=next;focusShadows(mode==='walk'?player.x:0,mode==='walk'?player.z:0,mode==='aerial'?860:mode==='walk'?100:180);keys.clear();motion.state.velocityX=0;motion.state.velocityZ=0;document.body.classList.toggle('walking',mode==='walk');document.body.classList.toggle('aerial',mode==='aerial');document.body.classList.toggle('controlling',mode==='control');document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===mode));orbit.enabled=mode!=='walk'&&mode!=='control';$('crosshair').hidden=mode!=='walk';$('mobile-controls').hidden=!(mobile&&mode==='walk');if(mode==='walk'||mode==='control'){camera.position.copy(player);yaw=0;pitch=0;camera.rotation.set(0,0,0,'YXZ');$('control-hint').textContent='W A S D para mover · Shift para correr · Esc para liberar o mouse';if(capturePointer)lockPointer();toast(mobile?'Use o controle para caminhar e arraste à direita para olhar.':'Encontre o portão ao norte. Clique no cenário para olhar ao redor.');}else if(mode==='aerial'){camera.position.set(820,1360,980);orbit.target.set(0,0,0);orbit.maxPolarAngle=Math.PI*.48;orbit.update();$('control-hint').textContent='Arraste para girar · Scroll para aproximar';}else{camera.position.set(62,34,72);orbit.target.set(-18,3,-18);orbit.update();$('control-hint').textContent='Arraste para olhar ao redor · Scroll para aproximar';}}
$('explore').addEventListener('click',()=>setView('walk'));
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
canvas.addEventListener('click',()=>{if((mode==='walk'||mode==='control')&&!locked&&!pauseMenu.isOpen)lockPointer();});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;if(!locked){if(mode==='walk'||mode==='control')pauseMenu.open();keys.clear();motion.state.velocityX=0;motion.state.velocityZ=0;}});
document.addEventListener('mousemove',e=>{if((mode==='walk'||mode==='control')&&locked){yaw-=e.movementX*.002;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-1.45,1.45);}});
window.addEventListener('blur',()=>keys.clear());
window.addEventListener('glade:relocate',()=>{motion.reset(player.y-PLAYER_SCENE_HEIGHT);headBob=0;visibilityCooldown=0;qualityCooldown=2;});
document.addEventListener('visibilitychange',()=>{keys.clear();last=performance.now();});
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&!$('help').open){e.preventDefault();if(!e.repeat)pauseMenu.toggle();return;}
 if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||$('help').open)return;
 if(exploration.teleportActive&&['ArrowLeft','ArrowRight'].includes(e.code)){exploration.handleTeleportKey(e);return;}
 if(exploration.tourActive&&e.code.startsWith('Arrow')){exploration.handleTourKey(e);return;}
 if(pauseMenu.isOpen)return;
 if(e.code==='Space'&&(mode==='walk'||mode==='control')){e.preventDefault();if(!e.repeat&&$('settings').hidden&&$('atlas').hidden)motion.requestJump();return;}
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 keys.add(e.code);if(!e.repeat&&e.code==='KeyM')toggleMap();if(!e.repeat&&e.code==='KeyE'&&!immersion.interact(player,mode))exploration.interact();if(!e.repeat&&e.code==='KeyV')setView(['cinema','walk','aerial'][(['cinema','walk','aerial'].indexOf(mode)+1)%3]);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function collides(x,z,feetY=motion.state.feetY){const r=PLAYER_RADIUS;return (mode!=='control'&&Math.hypot(x,z)>WORLD.radius-PLAYER_RADIUS)|| (colliderGrid.get(Math.floor(x/32)+':'+Math.floor(z/32))||[]).some(c=>c.active!==false&&x+r>c.minX&&x-r<c.maxX&&z+r>c.minZ&&z-r<c.maxZ&&feetY<c.maxY-.02&&feetY+PLAYER_SCENE_HEIGHT>c.minY+.02)||immersion.collides(x,z,feetY,PLAYER_RADIUS,PLAYER_SCENE_HEIGHT);}
let joyX=0,joyY=0,touchLook=null;
const joystick=$('joystick'),knob=$('joystick-knob');
joystick.addEventListener('pointerdown',e=>{joystick.setPointerCapture(e.pointerId);moveJoystick(e);});
function moveJoystick(e){const r=joystick.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const len=Math.hypot(x,y);if(len>32){x*=32/len;y*=32/len;}joyX=x/32;joyY=y/32;knob.style.transform=`translate(${x}px,${y}px)`;}
joystick.addEventListener('pointermove',e=>{if(joystick.hasPointerCapture(e.pointerId))moveJoystick(e);});
function resetJoystick(){joyX=joyY=0;knob.style.transform='';}joystick.addEventListener('pointerup',resetJoystick);joystick.addEventListener('pointercancel',resetJoystick);
$('mobile-jump').addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='walk')motion.requestJump();});
$('mobile-run').addEventListener('pointerdown',e=>{e.target.setPointerCapture(e.pointerId);keys.add('ShiftLeft');});for(const event of ['pointerup','pointercancel'])$('mobile-run').addEventListener(event,()=>keys.delete('ShiftLeft'));
canvas.addEventListener('pointerdown',e=>{if((mode==='walk'||mode==='control')&&!locked&&!pauseMenu.isOpen){touchLook={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointermove',e=>{if((mode==='walk'||mode==='control')&&!locked&&!pauseMenu.isOpen&&touchLook?.id===e.pointerId){yaw-=(e.clientX-touchLook.x)*.005;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-touchLook.y)*.005,-1.4,1.4);touchLook.x=e.clientX;touchLook.y=e.clientY;}});
for(const event of ['pointerup','pointercancel'])canvas.addEventListener(event,()=>touchLook=null);
function ceilingHeight(x,z,feetY){return architecture.ceilingHeight(x,z,feetY,PLAYER_SCENE_HEIGHT);}
function standingSurface(x,z,floor){if(motion.state.verticalSpeed>0)return floor;const nearby=colliderGrid.get(Math.floor(x/32)+':'+Math.floor(z/32))||[];for(const c of nearby){if(!Number.isFinite(c.maxY)||c.maxY>motion.state.feetY+.04||c.maxY<=floor)continue;if(x>=c.minX&&x<=c.maxX&&z>=c.minZ&&z<=c.maxZ)floor=c.maxY;}return floor;}
function movePlayer(dt){
 if(pauseMenu.isOpen||!$('settings').hidden||!$('atlas').hidden||$('help').open)return;
 let forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joyY;
 let right=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joyX;
 const length=Math.hypot(forward,right);if(length>1){forward/=length;right/=length;}
 const lakeR=Math.hypot((player.x-POND.x)/POND.rx,(player.z-POND.z)/POND.rz),inWater=mode!=='control'&&lakeR<.97;
 const speed=inWater?3.4:keys.has('ShiftLeft')||keys.has('ShiftRight')?11:5.5;
 const targetX=(Math.cos(yaw)*right-Math.sin(yaw)*forward)*speed,targetZ=(-Math.sin(yaw)*right-Math.cos(yaw)*forward)*speed;
 const {dx,dz}=motion.horizontal(dt,targetX,targetZ),steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.3));
 for(let i=0;i<steps;i++){if(!collides(player.x+dx/steps,player.z))player.x+=dx/steps;else motion.state.velocityX=0;if(!collides(player.x,player.z+dz/steps))player.z+=dz/steps;else motion.state.velocityZ=0;}
 if(mode==='control'){player.x=THREE.MathUtils.clamp(player.x,-31,31);player.z=THREE.MathUtils.clamp(player.z,1077,1123);}else{player.x=THREE.MathUtils.clamp(player.x,-HALF-12,HALF+12);player.z=THREE.MathUtils.clamp(player.z,-HALF-12,HALF+12);}
 const floor=standingSurface(player.x,player.z,mode==='control'?5:immersion.floorHeight(player.x,player.z)??architecture.floorHeight(player.x,player.z)??(inWater?Math.max(-6*Math.pow(Math.max(0,1-lakeR*lakeR),.8),keys.has('KeyC')?-5.7:-3.3+Math.sin(elapsed*1.8)*.08):exploration.floorHeight(player.x,player.z,motion.state.groundY+PLAYER_SCENE_HEIGHT))),ceiling=ceilingHeight(player.x,player.z,motion.state.feetY);
 player.y=motion.vertical(dt,floor,ceiling-PLAYER_SCENE_HEIGHT)+PLAYER_SCENE_HEIGHT;
 if(player.y<-45){player.set(player.x<-600?-620:0,PLAYER_SCENE_HEIGHT,player.x<-600?0:27);motion.reset(0);}
 const moving=Math.hypot(motion.state.velocityX,motion.state.velocityZ)>.2;
 if(moving){walkingTime+=dt*Math.hypot(motion.state.velocityX,motion.state.velocityZ);exploration.stopInspect();}
 headBob=THREE.MathUtils.damp(headBob,moving&&motion.state.grounded?Math.sin(walkingTime*1.6)*.035:0,15,dt);
 camera.position.copy(player);camera.position.y+=headBob+exploration.eyeOffset;
 camera.rotation.set(THREE.MathUtils.damp(camera.rotation.x,pitch,30,dt),THREE.MathUtils.damp(camera.rotation.y,yaw,30,dt),0,'YXZ');
 if(immersion.reachedExit(player)&&!won){won=true;toast('Saida encontrada.');}
}

function toggleMap(){document.querySelector('.map-container').classList.toggle('expanded');$('map-expand').setAttribute('aria-label',document.querySelector('.map-container').classList.contains('expanded')?'Recolher mapa':'Expandir mapa');}
$('map-expand').addEventListener('click',toggleMap);
$('settings-toggle').addEventListener('click',()=>{$('settings').hidden=!$('settings').hidden;});$('settings-close').addEventListener('click',()=>$('settings').hidden=true);
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{toast('Tela cheia indisponível neste navegador.');}});
$('help-button').addEventListener('click',()=>{if(locked)document.exitPointerLock();keys.clear();$('help').showModal();});$('help-close').addEventListener('click',()=>$('help').close());
$('fog').addEventListener('change',e=>scene.fog=e.target.checked?new THREE.FogExp2('#b9c3b0',.00065):null);
$('shadows').addEventListener('change',e=>{renderer.shadowMap.enabled=e.target.checked;renderer.shadowMap.needsUpdate=true;scene.traverse(o=>{if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.needsUpdate=true);}});});
$('effects').addEventListener('change',e=>effects=e.target.checked);
function resize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(renderPixelRatio());camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h);}
window.addEventListener('resize',resize);
$('quality').addEventListener('change',e=>{
 currentQuality=e.target.value;autoScale=1;qualityCooldown=2;averageFrameMs=16.7;
 const p=qualityProfiles[currentQuality];
 if(sun.shadow.mapSize.x!==p.shadowSize){sun.shadow.mapSize.set(p.shadowSize,p.shadowSize);sun.shadow.map?.dispose();sun.shadow.map=null;}
 renderer.shadowMap.needsUpdate=true;grass.count=Math.floor(grassData.length*p.grass);bloom.enabled=p.bloom;visibilityCooldown=0;resize();
});
$('time').addEventListener('input',e=>{const v=Number(e.target.value)/100;immersion.setTime(v);const elevation=THREE.MathUtils.lerp(1.1,.12,v);sunOffset.set(-200,Math.sin(elevation)*380,Math.cos(elevation)*270);sun.position.copy(sunOffset).add(shadowFocus);sky.material.uniforms.sunPosition.value.copy(sunOffset);sun.color.setHSL(.1-v*.035,.2+v*.35,.89);sun.intensity=3.8-v*.8;renderer.toneMappingExposure=1.1-v*.1;renderer.shadowMap.needsUpdate=true;$('time-label').textContent=v<.35?'Luz da manhã':v<.7?'Fim de tarde':'Pôr do sol';});

let audioContext,ambientGain,soundOn=false;
async function toggleAudio(){try{if(!audioContext){audioContext=new AudioContext();ambientGain=audioContext.createGain();ambientGain.gain.value=0;ambientGain.connect(audioContext.destination);const buffer=audioContext.createBuffer(1,audioContext.sampleRate*4,audioContext.sampleRate);const data=buffer.getChannelData(0);let lastSample=0;for(let i=0;i<data.length;i++){lastSample=(lastSample+Math.random()*.04-.02)/1.02;data[i]=lastSample*3;}const source=audioContext.createBufferSource();source.buffer=buffer;source.loop=true;const filter=audioContext.createBiquadFilter();filter.type='lowpass';filter.frequency.value=700;source.connect(filter).connect(ambientGain);source.start();}await audioContext.resume();soundOn=!soundOn;ambientGain.gain.setTargetAtTime(soundOn?.24:0,audioContext.currentTime,.5);$('sound').classList.toggle('on',soundOn);$('sound').setAttribute('aria-label',soundOn?'Desativar som ambiente':'Ativar som ambiente');$('sound').innerHTML=soundOn?'<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Zm4 3c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/></svg>':'<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Zm5 4 5 6m0-6-5 6"/></svg>';}catch{toast('O áudio não está disponível neste navegador.');}}
$('sound').addEventListener('click',toggleAudio);

const pauseMenu=setupPauseMenu({setView,immersion,keys,canvas,getPlayer:()=>player,getMode:()=>mode,onResume:()=>{if(mode==='walk'||mode==='control')lockPointer();},onPause:()=>{motion.state.velocityX=motion.state.velocityZ=0;resetJoystick();touchLook=null;}});
setView('walk',{capturePointer:false});
function animate(now){
 requestAnimationFrame(animate);const rawDt=Math.max(.001,(now-last)/1000);last=now;if(document.hidden)return;
 const dt=Math.min(rawDt,.1);elapsed+=dt;frame++;qualityCooldown-=dt;visibilityCooldown-=dt;mapCooldown-=dt;
 averageFrameMs+=(Math.min(rawDt*1000,100)-averageFrameMs)*.05;
 if(currentQuality==='auto'&&qualityCooldown<=0){let scale=autoScale;if(averageFrameMs>22)scale=Math.max(.65,autoScale-.1);else if(averageFrameMs<17.5)scale=Math.min(1,autoScale+.05);if(scale!==autoScale){autoScale=scale;resize();}qualityCooldown=averageFrameMs>22?1.5:4;}
 if(mode==='walk'||mode==='control'){movePlayer(dt);if(Math.hypot(player.x-shadowFocus.x,player.z-shadowFocus.z)>48)focusShadows(player.x,player.z,100);}else orbit.update();
 if(visibilityCooldown<=0){updateWorldVisibility();visibilityCooldown=.15;}
 architecture.update(elapsed,dt);
 immersion.update(elapsed,dt,mode,player,pauseMenu.isOpen);
 if(scene.fog){const density=immersion.fogDensity(mode);scene.fog.density=THREE.MathUtils.lerp(scene.fog.density,density,.1);}
 surfaces.updateWetness(immersion.status.weatherState.rain);
 windUniform.value=elapsed;windStrength.value=immersion.status.weatherState.wind;waterUniform.value=elapsed;grade.uniforms.time.value=elapsed;
 motes.position.x=Math.sin(elapsed*.08)*2;motes.position.y=Math.sin(elapsed*.15)*.4;
 flames.forEach((f,i)=>{f.scale.set(.9+Math.sin(elapsed*5+i)*.2,.7+Math.sin(elapsed*8+i*1.9)*.35,1);f.rotation.y=elapsed*.4+i;});fireLight.intensity=12+Math.sin(elapsed*8)*2;
 birds.forEach((b,i)=>{const a=elapsed*.045+i*.53;b.position.set(Math.cos(a)*(60+i*3),65+Math.sin(a*3+i)*4,Math.sin(a)*60-30);b.rotation.set(Math.sin(elapsed*3+i)*.15,-a,Math.sin(elapsed*5+i)*.18);});
 if(mapCooldown<=0){drawMap();const d=new THREE.Vector3();camera.getWorldDirection(d);const a=(THREE.MathUtils.radToDeg(Math.atan2(d.x,-d.z))+360)%360;$('heading').textContent=['N','NE','L','SE','S','SO','O','NO'][Math.round(a/45)%8];exploration.updateLocation();mapCooldown=.16;}
 renderer.info.reset();if(effects&&qualityProfiles[currentQuality].bloom)composer.render();else renderer.render(scene,camera);renderStats.calls=renderer.info.render.calls;renderStats.triangles=renderer.info.render.triangles;
}
function startScene(){resize();updateWorldVisibility();drawMap();last=performance.now();requestAnimationFrame(animate);requestAnimationFrame(()=>{setTimeout(()=>{const loading=$('loading');if(!loading)return;loading.style.opacity='0';setTimeout(()=>loading.remove(),750);},250);});}
renderer.compileAsync(scene,camera).catch(()=>renderer.compile(scene,camera)).then(startScene);
// Read-only diagnostics for checking rendering and maze connectivity.
window.__glade={get status(){return{mode,escaped:won,position:player.toArray(),playerHeight:PLAYER_HEIGHT,playerSceneHeight:PLAYER_SCENE_HEIGHT,playerRadius:PLAYER_RADIUS,eyeHeight:camera.position.y-exploration.floorHeight(player.x,player.z,player.y),walls:wallData.length,wallRelief:reliefData.length,perimeter:{height:100,thickness:15,side:GLADE.sideLength,parts:perimeter.parts.length},forest:forestStats,farm:architecture.farm,grass:grass.count,trees:forestStats.trees,renderDistance:qualityProfiles[currentQuality].distance,drawCalls:renderStats.calls,triangles:renderStats.triangles,fps:Math.round(1000/averageFrameMs),pixelRatio:renderer.getPixelRatio(),visibleChunks:worldChunks.filter(c=>c.mesh.visible).length,grounded:motion.state.grounded,feetY:motion.state.feetY,verticalSpeed:motion.state.verticalSpeed,immersion:immersion.status,menuOpen:pauseMenu.isOpen,quality:$('quality').value,worldSide:N*CELL,clearingSide:GLADE_HALF*2,sectorTour:exploration.tourState,sectorTeleport:exploration.teleportState,sectorPieces:architecture.sectorArchitecture.pieces,sectorBatches:architecture.sectorArchitecture.batches,buildings:architecture.constructionCounts,liftHeight:architecture.liftHeight,liftTarget:architecture.liftTarget,discovered:[...exploration.discovered]};},sectorMarkings:architecture.sectorArchitecture.markings,locations,maze:{cells,size:N,mid:MID,cellSize:CELL,clearingHalf:GLADE_HALF,routes:mazePlan.routes},navigation:{collides,floorHeight:(x,z,y)=>immersion.floorHeight(x,z)??architecture.floorHeight(x,z)??exploration.floorHeight(x,z,y)}};
