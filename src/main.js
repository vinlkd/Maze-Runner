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

const $ = (id) => document.getElementById(id);
const canvas = $('world');
const mobile = matchMedia('(pointer: coarse)').matches;
let seed = 83731;
function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const range = (a, b) => a + random() * (b - a);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#a5b6ad');
scene.fog = new THREE.FogExp2('#b9c3b0', .0026);
const camera = new THREE.PerspectiveCamera(57, innerWidth / innerHeight, .15, 1800);
camera.position.set(29, 8, 42);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.6));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const orbit = new OrbitControls(camera, canvas);
orbit.target.set(-1, 20, -55);
orbit.enableDamping = true;
orbit.dampingFactor = .055;
orbit.minDistance = 6;
orbit.maxDistance = 450;
orbit.maxPolarAngle = Math.PI * .49;
orbit.update();

const sun = new THREE.DirectionalLight('#fff0cf', 3.8);
sun.position.set(-90, 140, 65);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 1, far: 420 });
sun.shadow.bias = -.00025;
sun.shadow.normalBias = .09;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight('#d9e4e8', '#4d5834', 2.0));
const sky = new Sky();
sky.scale.setScalar(1500);
sky.material.uniforms.turbidity.value = 5;
sky.material.uniforms.rayleigh.value = 1.6;
sky.material.uniforms.mieCoefficient.value = .003;
sky.material.uniforms.mieDirectionalG.value = .82;
sky.material.uniforms.sunPosition.value.copy(sun.position);
scene.add(sky);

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
const concreteMap = texture(1024, (ctx, s) => {
  ctx.fillStyle = '#899087'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 95000; i++) {
    const v = Math.floor(range(60, 165));
    ctx.fillStyle = `rgba(${v},${v + 4},${v - 3},${range(.03, .2)})`;
    ctx.fillRect(random() * s, random() * s, range(1, 5), range(1, 4));
  }
  for (let i = 0; i < 280; i++) {
    const x = random() * s, y = random() * s, r = range(12, 170);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(24,36,24,${range(.02, .16)})`); g.addColorStop(1, 'rgba(30,40,30,0)');
    ctx.fillStyle = g; ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  for (let y = 0; y < s; y += 128) {
    ctx.fillStyle = '#27302945'; ctx.fillRect(0,y,s,2);
    ctx.fillStyle = '#d4d7c328'; ctx.fillRect(0,y+3,s,2);
    for (let x = 0; x < s; x += 256) { const xx=x+(y%256?128:0); ctx.fillStyle='#26302544';ctx.fillRect(xx,y,2,128); }
  }
  for (let i=0;i<65;i++) {
    let x=random()*s,y=random()*s;ctx.beginPath();ctx.moveTo(x,y);
    for(let j=0;j<8;j++){x+=range(-12,12);y+=range(4,20);ctx.lineTo(x,y);}
    ctx.strokeStyle='#28332c35';ctx.lineWidth=range(.5,1.5);ctx.stroke();
  }
}, 2);
concreteMap.repeat.set(2, 5);
const concrete = new THREE.MeshStandardMaterial({ map: concreteMap, bumpMap: concreteMap, bumpScale: .19, roughness: .96, color: '#b0b3a4' });
const darkConcrete = new THREE.MeshStandardMaterial({ map: concreteMap, bumpMap: concreteMap, bumpScale:.15, color:'#737c6d', roughness:1 });
const groundMap = texture(1024, (ctx,s) => {
  ctx.fillStyle='#51563a';ctx.fillRect(0,0,s,s);
  for(let i=0;i<85000;i++){const x=random()*s,y=random()*s;ctx.strokeStyle=['#6d7046','#313e2a','#8c8250','#555f38'][i%4];ctx.globalAlpha=range(.15,.6);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+range(-4,4),y+range(1,8));ctx.stroke();}ctx.globalAlpha=1;
}, 120);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),new THREE.MeshStandardMaterial({map:groundMap,bumpMap:groundMap,bumpScale:.16,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

// One connected, seeded maze; its central seven-by-seven cells form the Glade.
const N=23,CELL=16, HALF=N*CELL/2, MID=11, CLEAR_MIN=8,CLEAR_MAX=14;
const cells=Array.from({length:N*N},()=>({walls:[true,true,true,true],visited:false}));
const index=(x,z)=>z*N+x;
const directions=[[0,-1],[1,0],[0,1],[-1,0]];
function openWall(x,z,d){cells[index(x,z)].walls[d]=false;const [dx,dz]=directions[d];if(x+dx>=0&&x+dx<N&&z+dz>=0&&z+dz<N)cells[index(x+dx,z+dz)].walls[(d+2)%4]=false;}
function closeWall(x,z,d){cells[index(x,z)].walls[d]=true;const [dx,dz]=directions[d];if(x+dx>=0&&x+dx<N&&z+dz>=0&&z+dz<N)cells[index(x+dx,z+dz)].walls[(d+2)%4]=true;}
const stack=[[MID,MID]];cells[index(MID,MID)].visited=true;
while(stack.length){const [x,z]=stack.at(-1);const options=directions.map(([dx,dz],d)=>({x:x+dx,z:z+dz,d})).filter(p=>p.x>=0&&p.x<N&&p.z>=0&&p.z<N&&!cells[index(p.x,p.z)].visited);if(!options.length){stack.pop();continue;}const p=options[Math.floor(random()*options.length)];openWall(x,z,p.d);cells[index(p.x,p.z)].visited=true;stack.push([p.x,p.z]);}
for(let z=CLEAR_MIN;z<=CLEAR_MAX;z++)for(let x=CLEAR_MIN;x<=CLEAR_MAX;x++){if(x<CLEAR_MAX)openWall(x,z,1);if(z<CLEAR_MAX)openWall(x,z,2);if(z===CLEAR_MIN)closeWall(x,z,0);if(z===CLEAR_MAX)closeWall(x,z,2);if(x===CLEAR_MIN)closeWall(x,z,3);if(x===CLEAR_MAX)closeWall(x,z,1);}
openWall(MID,CLEAR_MIN,0);openWall(MID,CLEAR_MAX,2);openWall(CLEAR_MIN,MID,3);openWall(CLEAR_MAX,MID,1);
for(let z=0;z<CLEAR_MIN;z++)openWall(MID,z,0);
// Closing the Glade perimeter can split DFS branches. Reconnect those branches
// outside the perimeter so every passage can be reached through the four gates.
function reachableCells(){const seen=new Set([index(MID,MID)]),queue=[[MID,MID]];for(let i=0;i<queue.length;i++){const [x,z]=queue[i];directions.forEach(([dx,dz],d)=>{const nx=x+dx,nz=z+dz;if(nx<0||nx>=N||nz<0||nz>=N||cells[index(x,z)].walls[d]||seen.has(index(nx,nz)))return;seen.add(index(nx,nz));queue.push([nx,nz]);});}return seen;}
const inGlade=(x,z)=>x>=CLEAR_MIN&&x<=CLEAR_MAX&&z>=CLEAR_MIN&&z<=CLEAR_MAX;
for(let attempt=0;attempt<N*N;attempt++){const seen=reachableCells();if(seen.size===N*N)break;let joined=false;for(let z=0;z<N&&!joined;z++)for(let x=0;x<N&&!joined;x++){if(!seen.has(index(x,z)))continue;for(let d=0;d<4;d++){const [dx,dz]=directions[d],nx=x+dx,nz=z+dz;if(nx<0||nx>=N||nz<0||nz>=N||seen.has(index(nx,nz))||inGlade(x,z)!==inGlade(nx,nz))continue;openWall(x,z,d);joined=true;break;}}if(!joined)break;}
const colliders=[],wallData=[],trimData=[],pillarData=[],ivyData=[];
function addCollider(x,z,w,d){colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});}
function wall(x,z,horizontal){
 const h=48+range(-1,2);const w=horizontal?CELL+2.2:2.2,d=horizontal?2.2:CELL+2.2;
 wallData.push({x,y:h/2,z,sx:w,sy:h,sz:d});addCollider(x,z,w,d);
 for(const y of [1.5,15,30,46])trimData.push({x,y,z,sx:w+.22,sy:y===1.5?2.8:.3,sz:d+.22});
 pillarData.push({x:x+(horizontal?8:0),y:25,z:z+(horizontal?0:8),sx:3.1,sy:50,sz:3.1});
 if(Math.abs(x)<=65&&Math.abs(z)<=65){
   for(let k=0;k<3;k++)ivyData.push({x:x+(horizontal?range(-7,7):(x>0?-1.2:1.2)),y:range(13,39),z:z+(horizontal?(z>0?-1.2:1.2):range(-7,7)),angle:horizontal?(z>0?Math.PI:0):(x>0?-Math.PI/2:Math.PI/2),scale:range(9,18)});
 }
}
for(let z=0;z<N;z++)for(let x=0;x<N;x++){const cx=(x-MID)*CELL,cz=(z-MID)*CELL;const c=cells[index(x,z)];if(c.walls[0])wall(cx,cz-8,true);if(c.walls[3])wall(cx-8,cz,false);if(x===N-1&&c.walls[1])wall(cx+8,cz,false);if(z===N-1&&c.walls[2])wall(cx,cz+8,true);}
const dummy=new THREE.Object3D();
function instances(geo,mat,data,cast=true,receive=true){const mesh=new THREE.InstancedMesh(geo,mat,data.length);data.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.rx||0,p.ry||0,p.rz||0);dummy.scale.set(p.sx??1,p.sy??1,p.sz??1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(p.color)mesh.setColorAt(i,new THREE.Color(p.color));});mesh.castShadow=cast;mesh.receiveShadow=receive;scene.add(mesh);return mesh;}
const box=new THREE.BoxGeometry(1,1,1);
instances(box,concrete,wallData);
instances(box,darkConcrete,trimData);
instances(box,darkConcrete,pillarData);
function meshBox(x,y,z,w,h,d,mat=concrete){const m=new THREE.Mesh(box,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;scene.add(m);return m;}
// The four monumental entrances are open and traversable.
for(let side=0;side<4;side++){
 const a=side*Math.PI/2;const group=new THREE.Group();
 for(const x of [-8.5,8.5]){const m=new THREE.Mesh(box,darkConcrete);m.position.set(x,26,0);m.scale.set(3.8,52,5);m.castShadow=m.receiveShadow=true;group.add(m);}
 const lintel=new THREE.Mesh(box,darkConcrete);lintel.position.set(0,43,0);lintel.scale.set(19,12,5);lintel.castShadow=lintel.receiveShadow=true;group.add(lintel);
 // Recessed steel door rails and raised door slab.
 const steel=new THREE.MeshStandardMaterial({color:'#323a32',roughness:.67,metalness:.55});
 for(const x of [-6.8,6.8]){const rail=new THREE.Mesh(box,steel);rail.position.set(x,19,0);rail.scale.set(.28,38,3.5);group.add(rail);}
 const door=new THREE.Mesh(box,concrete);door.position.set(0,39,0);door.scale.set(12.7,8,2.2);door.castShadow=true;group.add(door);
 group.position.set(Math.sin(a)*56,0,-Math.cos(a)*56);group.rotation.y=-a;scene.add(group);
 const sign=texture(256,(ctx,s)=>{ctx.fillStyle='#88907d';ctx.fillRect(0,0,s,s);ctx.fillStyle='#28372c';ctx.font='bold 145px sans-serif';ctx.textAlign='center';ctx.fillText(String(side+1).padStart(2,'0'),128,180);});
 const plate=new THREE.Mesh(new THREE.PlaneGeometry(6,6),new THREE.MeshStandardMaterial({map:sign,roughness:1}));plate.position.set(Math.sin(a)*53.3,35,-Math.cos(a)*53.3);plate.rotation.y=-a;scene.add(plate);
}

const ivyMap=texture(512,(ctx,s)=>{
 function leaf(x,y,angle,size){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(0,-size);ctx.bezierCurveTo(size,-size,size,size,0,size*.6);ctx.bezierCurveTo(-size,size,-size,-size,0,-size);ctx.fillStyle=['#3d5327','#526435','#647545','#344a2b','#74804a'][Math.floor(random()*5)];ctx.fill();ctx.strokeStyle='#8c98664d';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-size*.7);ctx.lineTo(0,size*.5);ctx.stroke();ctx.restore();}
 for(let i=0;i<32;i++){let x=range(30,s-30),y=range(-90,100);ctx.beginPath();ctx.moveTo(x,y);const length=range(100,500);for(let j=0;j<length;j+=9){x+=range(-8,8);y+=9;ctx.lineTo(x,y);leaf(x+range(-12,12),y,range(-2,2),range(5,12));}ctx.strokeStyle='#4b5031';ctx.lineWidth=1.5;ctx.stroke();}
});
const ivyMaterial=new THREE.MeshStandardMaterial({map:ivyMap,alphaTest:.5,side:THREE.DoubleSide,roughness:.95});
instances(new THREE.PlaneGeometry(1,1),ivyMaterial,ivyData.map(p=>({x:p.x,y:p.y,z:p.z,ry:p.angle,sx:p.scale,sy:p.scale*2,sz:1})),true);

// Winding dirt paths remain clear of vegetation, from each entrance to the camp.
const dirtMap=texture(512,(ctx,s)=>{ctx.fillStyle='#8b8264';ctx.fillRect(0,0,s,s);for(let i=0;i<42000;i++){ctx.fillStyle=i%2?'#403e2f38':'#c1b18c45';ctx.fillRect(random()*s,random()*s,range(1,4),range(1,3));}},8);
function pathWidth(x,z){return Math.min(Math.abs(x-Math.sin(z*.055)*3),Math.abs(z-Math.sin(x*.05)*3));}
function createPath(vertical){const vertices=[],uv=[];for(let i=0;i<=112;i++){const p=-56+i;const sway=Math.sin(p*.055)*3;const width=2.4+Math.sin(p*.17)*.4;for(const side of [-1,1]){vertices.push(vertical?sway+side*width:p,.025,vertical?p:sway+side*width);uv.push(side===-1?0:1,i/14);}}const ids=[];for(let i=0;i<112;i++){const a=i*2;ids.push(a,a+2,a+1,a+1,a+2,a+3);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:dirtMap,roughness:1,side:THREE.DoubleSide}));m.receiveShadow=true;scene.add(m);}
createPath(true);createPath(false);

const windUniform={value:0};
const grassMaterial=new THREE.MeshStandardMaterial({color:'#d1dba4',roughness:1,side:THREE.DoubleSide});
grassMaterial.onBeforeCompile=(shader)=>{shader.uniforms.windTime=windUniform;shader.vertexShader='uniform float windTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 grassWorld = instanceMatrix * vec4(position, 1.0);\ntransformed.x += sin(windTime * 1.7 + grassWorld.x * .25 + grassWorld.z * .19) * pow(uv.y, 2.0) * .17;');};
const grassGeo=new THREE.BufferGeometry();
grassGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.045,0,0,.045,0,0,-.025,.45,0,.025,.45,0,.12,.95,0],3));
grassGeo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,.5,1,.5,.5,1],2));grassGeo.setIndex([0,1,2,1,3,2,2,3,4]);grassGeo.computeVertexNormals();
const grassData=[];
for(let i=0;i<74000;i++){const x=range(-55,55),z=range(-55,55);if(pathWidth(x,z)<2.4+random()*.9||(x+31)**2+(z+15)**2<65||(x-31)**2+(z-13)**2<90)continue;const h=range(.35,1.2);grassData.push({x,y:.01,z,ry:range(0,Math.PI*2),sx:range(.7,1.8),sy:h,sz:1,color:new THREE.Color().setHSL(range(.18,.25),range(.21,.43),range(.22,.41))});}
const grass=instances(grassGeo,grassMaterial,grassData,false,true);

const barkMap=texture(256,(ctx,s)=>{ctx.fillStyle='#514d3b';ctx.fillRect(0,0,s,s);for(let i=0;i<1500;i++){ctx.strokeStyle=i%2?'#302f2366':'#82775a55';ctx.lineWidth=range(.5,3);const x=random()*s,y=random()*s;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+8,y+16,x-8,y+25,x+range(-6,6),y+range(20,85));ctx.stroke();}},3);
const bark=new THREE.MeshStandardMaterial({map:barkMap,bumpMap:barkMap,bumpScale:.2,roughness:1});
const leafMap=texture(128,(ctx,s)=>{ctx.translate(64,64);for(let i=0;i<24;i++){ctx.save();ctx.rotate(random()*Math.PI*2);const y=range(0,40),r=range(7,17);ctx.beginPath();ctx.ellipse(range(-20,20),y,r,r*.45,range(-1,1),0,Math.PI*2);ctx.fillStyle=['#7b8b48','#9da565','#526e38','#63803d'][i%4];ctx.fill();ctx.restore();}});
const foliage=new THREE.MeshStandardMaterial({map:leafMap,alphaTest:.45,roughness:.9,side:THREE.DoubleSide,color:'#a7b475'});
const leaves=[],branches=[];
function branch(a,b,r1,r2){const vec=new THREE.Vector3().subVectors(b,a);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,vec.length(),8),bark);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vec.normalize());m.castShadow=m.receiveShadow=true;scene.add(m);}
function tree(x,z,h){
 const base=new THREE.Vector3(x,0,z);const top=new THREE.Vector3(x+range(-1,1),h*.72,z+range(-1,1));branch(base,top,h*.065,.25);addCollider(x,z,1.3,1.3);
 for(let j=0;j<7;j++){const angle=j*2.4;const end=new THREE.Vector3(x+Math.cos(angle)*h*.32,h*range(.68,1),z+Math.sin(angle)*h*.32);branch(new THREE.Vector3(x,h*.45,z),end,.24,.04);for(let k=0;k<43;k++){const r=range(0,h*.24),a=random()*Math.PI*2;const scale=range(1.4,3.3);leaves.push({x:end.x+Math.cos(a)*r,y:end.y+range(-h*.13,h*.12),z:end.z+Math.sin(a)*r,rx:range(-1.3,1.3),ry:random()*6.28,rz:range(-1,1),sx:scale,sy:scale,sz:1,color:new THREE.Color().setHSL(range(.19,.27),.27,range(.35,.65))});}}
}
for(const [x,z,h] of [[39,-25,17],[45,-36,14],[32,31,20],[45,38,16],[-42,-35,16],[-44,33,19],[-30,44,14],[43,2,13],[-47,-5,13]])tree(x,z,h);
instances(new THREE.PlaneGeometry(1,1),foliage,leaves,true,true);
const bushData=[];for(let i=0;i<650;i++){const side=i%4,along=range(-52,52),edge=range(48,54);const x=side<2?along:(side===2?-edge:edge),z=side<2?(side===0?-edge:edge):along;if(pathWidth(x,z)<4)continue;const scale=range(1.2,3);bushData.push({x,y:range(.5,1.5),z,ry:range(0,6.28),rx:range(-.7,.7),sx:scale,sy:scale,sz:1});}instances(new THREE.PlaneGeometry(1,1),foliage,bushData,true);
const rockMat=new THREE.MeshStandardMaterial({map:concreteMap,color:'#777d66',roughness:1});
const rocks=[];for(let i=0;i<330;i++){const x=range(-54,54),z=range(-54,54);if(pathWidth(x,z)<2.7)continue;const r=range(.12,.8);rocks.push({x,y:r*.2,z,sx:r*1.3,sy:r*.7,sz:r,ry:random()*6,rx:random(),color:new THREE.Color().setHSL(.15,.1,range(.3,.55))});}instances(new THREE.DodecahedronGeometry(1,0),rockMat,rocks,true);

// Timber shelters, corrugated roofs, supplies and a small campfire.
const timber=new THREE.MeshStandardMaterial({map:barkMap,color:'#8b7753',roughness:.95});
const roofMat=new THREE.MeshStandardMaterial({color:'#6a7162',roughness:.85,metalness:.25});
function hut(x,z,rotation){const g=new THREE.Group();function part(px,py,pz,w,h,d,mat){const m=new THREE.Mesh(box,mat);m.position.set(px,py,pz);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;g.add(m);return m;}for(const px of [-3.5,3.5])for(const pz of [-3,3])part(px,2.1,pz,.25,4.2,.25,timber);for(let i=0;i<22;i++){part(-3.45+i*.33,1.65,-3,.29,3.3,.14,timber);if(i<6||i>15)part(-3.45+i*.33,1.65,3,.29,3.3,.14,timber);}for(let i=0;i<19;i++){part(-3.5,1.65,-2.9+i*.32,.15,3.3,.28,timber);part(3.5,1.65,-2.9+i*.32,.15,3.3,.28,timber);}for(const sign of [-1,1]){const roof=part(sign*2,4.4,0,4.65,.15,7.5,roofMat);roof.rotation.z=sign*-.28;for(let j=0;j<32;j++){const strip=part(sign*2,4.5,-3.65+j*.235,4.65,.055,.065,roofMat);strip.rotation.z=sign*-.28;}}g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);addCollider(x,z,9,8);}
hut(-32,-16,.2);hut(-39,5,-.3);hut(-28,28,-.15);
for(let i=0;i<12;i++){const x=range(-40,-24),z=range(-8,-4);const m=meshBox(x,.5,z,1,1,1,timber);m.rotation.y=random();}
const firePos=new THREE.Vector3(-16,.3,11);
for(let i=0;i<13;i++){const a=i/13*Math.PI*2;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.42,1),rockMat);rock.position.set(firePos.x+Math.cos(a)*1.4,.25,firePos.z+Math.sin(a)*1.4);rock.scale.y=.65;rock.castShadow=true;scene.add(rock);}
for(let i=0;i<5;i++){const log=meshBox(firePos.x,.25,firePos.z,.25,.25,2.2,timber);log.rotation.y=i*1.1;}
const flameMaterial=new THREE.MeshBasicMaterial({color:'#f7b851',transparent:true,opacity:.75,depthWrite:false});
const flames=[];for(let i=0;i<6;i++){const f=new THREE.Mesh(new THREE.ConeGeometry(.2,1.1,6),flameMaterial);f.position.set(firePos.x+range(-.4,.4),.7,firePos.z+range(-.4,.4));scene.add(f);flames.push(f);}
const fireLight=new THREE.PointLight('#ffad52',13,14,2);fireLight.position.copy(firePos).y=1.4;scene.add(fireLight);

const waterGeo=new THREE.CircleGeometry(1,80);waterGeo.rotateX(-Math.PI/2);
const waterUniform={value:0};
const waterMat=new THREE.MeshPhysicalMaterial({color:'#648078',roughness:.16,metalness:.25,transparent:true,opacity:.87,clearcoat:1});
waterMat.onBeforeCompile=s=>{s.uniforms.waterTime=waterUniform;s.vertexShader='uniform float waterTime;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y += sin(position.x * 15.0 + waterTime) * .008 + cos(position.z * 22.0 + waterTime * .7) * .009;');};
const pond=new THREE.Mesh(waterGeo,waterMat);pond.position.set(31,.065,13);pond.scale.set(7,1,11);pond.receiveShadow=true;scene.add(pond);
const bank=new THREE.Mesh(new THREE.RingGeometry(1,1.15,80),new THREE.MeshStandardMaterial({map:dirtMap,color:'#73765b',side:THREE.DoubleSide,roughness:1}));bank.rotation.x=-Math.PI/2;bank.position.set(31,.045,13);bank.scale.set(7,11,1);scene.add(bank);
const reeds=[];for(let i=0;i<450;i++){const a=random()*6.28,r=range(1,1.18);reeds.push({x:31+Math.cos(a)*7*r,y:.02,z:13+Math.sin(a)*11*r,sx:2,sy:range(1.2,2.2),sz:1,ry:random()*6.28,color:'#75814c'});}instances(grassGeo,grassMaterial,reeds,false,true);

const moteGeo=new THREE.BufferGeometry(),motePositions=new Float32Array(550*3);for(let i=0;i<550;i++){motePositions[i*3]=range(-60,60);motePositions[i*3+1]=range(.5,32);motePositions[i*3+2]=range(-60,60);}moteGeo.setAttribute('position',new THREE.BufferAttribute(motePositions,3));
const moteMap=texture(32,(ctx,s)=>{const g=ctx.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fffde5');g.addColorStop(.2,'#fffde5aa');g.addColorStop(1,'#fffde500');ctx.fillStyle=g;ctx.fillRect(0,0,s,s);});
const motes=new THREE.Points(moteGeo,new THREE.PointsMaterial({color:'#f3edcd',size:.16,map:moteMap,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(motes);
const birds=[];const birdGeo=new THREE.BufferGeometry();birdGeo.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,0,.15,.2,0,0,-.3,0,0,-.3,0,.15,.2,1,0,0],3));birdGeo.computeVertexNormals();for(let i=0;i<12;i++){const b=new THREE.Mesh(birdGeo,new THREE.MeshBasicMaterial({color:'#263831',side:THREE.DoubleSide}));scene.add(b);birds.push(b);}

// Batch static architecture by material; static shadow maps are refreshed only on edits.
scene.updateMatrixWorld(true);
const batches=new Map();
scene.traverse(object=>{if(!object.isMesh||object.isInstancedMesh||object===sky||object===pond||flames.includes(object)||birds.includes(object)||Array.isArray(object.material))return;const key=object.material.uuid+object.castShadow+object.receiveShadow;let batch=batches.get(key);if(!batch){batch={material:object.material,cast:object.castShadow,receive:object.receiveShadow,objects:[]};batches.set(key,batch);}batch.objects.push(object);});
for(const batch of batches.values()){if(batch.objects.length<2)continue;const geometries=batch.objects.map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld));const merged=mergeGeometries(geometries);if(merged){const m=new THREE.Mesh(merged,batch.material);m.castShadow=batch.cast;m.receiveShadow=batch.receive;scene.add(m);batch.objects.forEach(o=>o.removeFromParent());}geometries.forEach(g=>g.dispose());}

const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.16,.6,1.1);composer.addPass(bloom);
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},time:{value:0}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform float time;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float v=1.-smoothstep(.25,.8,distance(vUv,vec2(.5)));c.rgb*=.84+.16*v;float grain=fract(sin(dot(vUv+time*.001,vec2(12.9898,78.233)))*43758.5453);c.rgb+=(grain-.5)*.012;gl_FragColor=c;}`});composer.addPass(grade);composer.addPass(new OutputPass());

let mode='cinema',effects=true,elapsed=0,last=performance.now(),frame=0,won=false;
let yaw=0,pitch=0,locked=false,walkingTime=0;
const keys=new Set(),player=new THREE.Vector3(0,1.8,28),velocity=new THREE.Vector3();
const minimap=$('minimap'),mapCtx=minimap.getContext('2d');
function drawMap(){const ctx=mapCtx,s=460,pad=17,k=(s-pad*2)/(N*CELL);ctx.clearRect(0,0,s,s);ctx.fillStyle='#15241f';ctx.fillRect(0,0,s,s);ctx.strokeStyle='#8f9c75';ctx.lineWidth=1.6;ctx.beginPath();for(let z=0;z<N;z++)for(let x=0;x<N;x++){const c=cells[index(x,z)],xx=pad+x*CELL*k,zz=pad+z*CELL*k;const step=CELL*k;if(c.walls[0]){ctx.moveTo(xx,zz);ctx.lineTo(xx+step,zz);}if(c.walls[3]){ctx.moveTo(xx,zz);ctx.lineTo(xx,zz+step);}if(x===N-1&&c.walls[1]){ctx.moveTo(xx+step,zz);ctx.lineTo(xx+step,zz+step);}if(z===N-1&&c.walls[2]){ctx.moveTo(xx,zz+step);ctx.lineTo(xx+step,zz+step);}}ctx.stroke();const clear=pad+CLEAR_MIN*CELL*k;ctx.fillStyle='#74865c24';ctx.fillRect(clear,clear,7*CELL*k,7*CELL*k);ctx.fillStyle='#afbc94';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText('CLAREIRA',230,233);const pos=mode==='walk'?player:camera.position;const px=pad+(pos.x+HALF)*k,pz=pad+(pos.z+HALF)*k;const direction=new THREE.Vector3();camera.getWorldDirection(direction);const a=Math.atan2(direction.x,-direction.z);ctx.save();ctx.translate(px,pz);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(-7,7);ctx.lineTo(0,4);ctx.lineTo(7,7);ctx.closePath();ctx.fillStyle='#eff8c8';ctx.shadowColor='#d7e9a2';ctx.shadowBlur=12;ctx.fill();ctx.restore();ctx.fillStyle='#d4e6aa';ctx.fillRect(pad+(MID+.25)*CELL*k,pad-4,CELL*k*.5,5);$('coordinates').textContent=`${Math.round(pos.x).toString().padStart(3,'0')} / ${Math.round(pos.z).toString().padStart(3,'0')}`;}
let toastTimer;
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),4500);}
async function lockPointer(){if(mobile)return;try{await canvas.requestPointerLock();}catch{toast('Clique no cenário para capturar o mouse.');}}
function setView(next){if(document.pointerLockElement)document.exitPointerLock();mode=next;keys.clear();velocity.set(0,0,0);document.body.classList.toggle('walking',mode==='walk');document.body.classList.toggle('aerial',mode==='aerial');document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===mode));orbit.enabled=mode!=='walk';$('crosshair').hidden=mode!=='walk';$('mobile-controls').hidden=!(mobile&&mode==='walk');if(mode==='walk'){camera.position.copy(player);yaw=0;pitch=0;camera.rotation.set(0,0,0,'YXZ');$('control-hint').textContent='W A S D para mover · Shift para correr · Esc para liberar o mouse';lockPointer();toast(mobile?'Use o controle para caminhar e arraste à direita para olhar.':'Encontre o portão ao norte. Clique no cenário para olhar ao redor.');}else if(mode==='aerial'){camera.position.set(150,285,190);orbit.target.set(0,0,0);orbit.maxPolarAngle=Math.PI*.48;orbit.update();$('control-hint').textContent='Arraste para girar · Scroll para aproximar';}else{camera.position.set(29,8,42);orbit.target.set(-1,20,-55);orbit.update();$('control-hint').textContent='Arraste para olhar ao redor · Scroll para aproximar';}}
$('explore').addEventListener('click',()=>setView('walk'));
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
canvas.addEventListener('click',()=>{if(mode==='walk'&&!locked)lockPointer();});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;if(!locked){keys.clear();velocity.set(0,0,0);}});
document.addEventListener('mousemove',e=>{if(mode==='walk'&&locked){yaw-=e.movementX*.002;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-1.45,1.45);}});
window.addEventListener('blur',()=>keys.clear());
window.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||$('help').open)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(!e.repeat&&e.code==='KeyM')toggleMap();if(!e.repeat&&e.code==='KeyV')setView(['cinema','walk','aerial'][(['cinema','walk','aerial'].indexOf(mode)+1)%3]);});
window.addEventListener('keyup',e=>keys.delete(e.code));
function collides(x,z){const r=.55;return colliders.some(c=>x+r>c.minX&&x-r<c.maxX&&z+r>c.minZ&&z-r<c.maxZ)||(x-31)**2/49+(z-13)**2/121<1;}
let joyX=0,joyY=0,touchLook=null;
const joystick=$('joystick'),knob=$('joystick-knob');
joystick.addEventListener('pointerdown',e=>{joystick.setPointerCapture(e.pointerId);moveJoystick(e);});
function moveJoystick(e){const r=joystick.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;const len=Math.hypot(x,y);if(len>32){x*=32/len;y*=32/len;}joyX=x/32;joyY=y/32;knob.style.transform=`translate(${x}px,${y}px)`;}
joystick.addEventListener('pointermove',e=>{if(joystick.hasPointerCapture(e.pointerId))moveJoystick(e);});
function resetJoystick(){joyX=joyY=0;knob.style.transform='';}joystick.addEventListener('pointerup',resetJoystick);joystick.addEventListener('pointercancel',resetJoystick);
$('mobile-run').addEventListener('pointerdown',e=>{e.target.setPointerCapture(e.pointerId);keys.add('ShiftLeft');});for(const event of ['pointerup','pointercancel'])$('mobile-run').addEventListener(event,()=>keys.delete('ShiftLeft'));
canvas.addEventListener('pointerdown',e=>{if(mode==='walk'&&!locked){touchLook={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointermove',e=>{if(mode==='walk'&&!locked&&touchLook?.id===e.pointerId){yaw-=(e.clientX-touchLook.x)*.005;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-touchLook.y)*.005,-1.4,1.4);touchLook.x=e.clientX;touchLook.y=e.clientY;}});
for(const event of ['pointerup','pointercancel'])canvas.addEventListener(event,()=>touchLook=null);
function movePlayer(dt){if(!$('settings').hidden||$('help').open)return;const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joyY;const right=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joyX;const input=new THREE.Vector2(right,forward);if(input.length()>1)input.normalize();const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?11:5.5;const dx=(Math.cos(yaw)*input.x-Math.sin(yaw)*input.y)*speed*dt,dz=(-Math.sin(yaw)*input.x-Math.cos(yaw)*input.y)*speed*dt;const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.3));for(let i=0;i<steps;i++){if(!collides(player.x+dx/steps,player.z))player.x+=dx/steps;if(!collides(player.x,player.z+dz/steps))player.z+=dz/steps;}player.x=THREE.MathUtils.clamp(player.x,-HALF-12,HALF+12);player.z=THREE.MathUtils.clamp(player.z,-HALF-12,HALF+12);if(input.length()>.1)walkingTime+=dt*speed;camera.position.copy(player);camera.position.y+=Math.sin(walkingTime*1.6)*.045;camera.rotation.set(pitch,yaw,0,'YXZ');if(!won&&player.z<-HALF-2){won=true;toast('Você encontrou a saída. O labirinto ficou para trás!');$('zone-name').textContent='Além do labirinto';$('zone-description').textContent='Saída encontrada';}}

function toggleMap(){document.querySelector('.map-container').classList.toggle('expanded');$('map-expand').setAttribute('aria-label',document.querySelector('.map-container').classList.contains('expanded')?'Recolher mapa':'Expandir mapa');}
$('map-expand').addEventListener('click',toggleMap);
$('settings-toggle').addEventListener('click',()=>{$('settings').hidden=!$('settings').hidden;});$('settings-close').addEventListener('click',()=>$('settings').hidden=true);
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{toast('Tela cheia indisponível neste navegador.');}});
$('help-button').addEventListener('click',()=>{if(locked)document.exitPointerLock();keys.clear();$('help').showModal();});$('help-close').addEventListener('click',()=>$('help').close());
$('fog').addEventListener('change',e=>scene.fog=e.target.checked?new THREE.FogExp2('#b9c3b0',.0026):null);
$('shadows').addEventListener('change',e=>{renderer.shadowMap.enabled=e.target.checked;renderer.shadowMap.needsUpdate=true;scene.traverse(o=>{if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.needsUpdate=true);}});});
$('effects').addEventListener('change',e=>effects=e.target.checked);
function resize(){const w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h);}
window.addEventListener('resize',resize);
$('quality').addEventListener('change',e=>{const q=e.target.value;renderer.setPixelRatio(q==='ultra'?Math.min(devicePixelRatio,2):q==='low'?1:Math.min(devicePixelRatio,1.6));const size=q==='ultra'?4096:q==='low'?1024:2048;sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null;renderer.shadowMap.needsUpdate=true;grass.count=q==='low'?Math.floor(grassData.length*.45):grassData.length;bloom.enabled=q!=='low';resize();toast(`Qualidade ${q==='ultra'?'ultra':q==='low'?'desempenho':'alta'} aplicada.`);});
$('time').addEventListener('input',e=>{const v=Number(e.target.value)/100;const elevation=THREE.MathUtils.lerp(1.1,.12,v);sun.position.set(-95,Math.sin(elevation)*170,Math.cos(elevation)*120);sky.material.uniforms.sunPosition.value.copy(sun.position);sun.color.setHSL(.1-v*.035,.2+v*.35,.89);sun.intensity=3.8-v*.8;renderer.toneMappingExposure=1.1-v*.1;renderer.shadowMap.needsUpdate=true;$('time-label').textContent=v<.35?'Luz da manhã':v<.7?'Fim de tarde':'Pôr do sol';});

let audioContext,ambientGain,soundOn=false;
async function toggleAudio(){try{if(!audioContext){audioContext=new AudioContext();ambientGain=audioContext.createGain();ambientGain.gain.value=0;ambientGain.connect(audioContext.destination);const buffer=audioContext.createBuffer(1,audioContext.sampleRate*4,audioContext.sampleRate);const data=buffer.getChannelData(0);let lastSample=0;for(let i=0;i<data.length;i++){lastSample=(lastSample+Math.random()*.04-.02)/1.02;data[i]=lastSample*3;}const source=audioContext.createBufferSource();source.buffer=buffer;source.loop=true;const filter=audioContext.createBiquadFilter();filter.type='lowpass';filter.frequency.value=700;source.connect(filter).connect(ambientGain);source.start();}await audioContext.resume();soundOn=!soundOn;ambientGain.gain.setTargetAtTime(soundOn?.24:0,audioContext.currentTime,.5);$('sound').classList.toggle('on',soundOn);$('sound').setAttribute('aria-label',soundOn?'Desativar som ambiente':'Ativar som ambiente');$('sound').innerHTML=soundOn?'<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Zm4 3c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/></svg>':'<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Zm5 4 5 6m0-6-5 6"/></svg>';}catch{toast('O áudio não está disponível neste navegador.');}}
$('sound').addEventListener('click',toggleAudio);

function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;elapsed+=dt;frame++;windUniform.value=elapsed;waterUniform.value=elapsed;grade.uniforms.time.value=elapsed;if(mode==='walk')movePlayer(dt);else orbit.update();motes.position.x=Math.sin(elapsed*.08)*2;motes.position.y=Math.sin(elapsed*.15)*.4;flames.forEach((f,i)=>{f.scale.set(.9+Math.sin(elapsed*5+i)*.2,.7+Math.sin(elapsed*8+i*1.9)*.35,1);f.rotation.y=elapsed*.4+i;});fireLight.intensity=12+Math.sin(elapsed*8)*2;birds.forEach((b,i)=>{const a=elapsed*.045+i*.53;b.position.set(Math.cos(a)*(60+i*3),65+Math.sin(a*3+i)*4,Math.sin(a)*60-30);b.rotation.set(Math.sin(elapsed*3+i)*.15,-a,Math.sin(elapsed*5+i)*.18);});if(frame%8===0){drawMap();const d=new THREE.Vector3();camera.getWorldDirection(d);const a=(THREE.MathUtils.radToDeg(Math.atan2(d.x,-d.z))+360)%360;$('heading').textContent=['N','NE','L','SE','S','SO','O','NO'][Math.round(a/45)%8];if(mode==='walk'&&!won){const safe=Math.abs(player.x)<56&&Math.abs(player.z)<56;$('zone-name').textContent=safe?'A clareira':'O labirinto';$('zone-description').textContent=safe?'Zona segura · Setor central':'Encontre a saída ao norte';}}if(effects)composer.render();else renderer.render(scene,camera);}
resize();drawMap();requestAnimationFrame(animate);
requestAnimationFrame(()=>{setTimeout(()=>{$('loading').style.opacity='0';setTimeout(()=>$('loading').remove(),750);},350);});
// Read-only diagnostics for checking rendering and maze connectivity.
window.__glade={get status(){return{mode,position:player.toArray(),walls:wallData.length,grass:grass.count,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,quality:$('quality').value};},maze:{cells,size:N,mid:MID,cellSize:CELL}};
