import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD,sectors,sectorSites,settlement,sectorNumberAt,wallThicknessAt,regionAt} from '../src/locations.js';
import {generateMaze} from '../src/maze-layout.js';
import {setMazeEdge,sectionForDay} from '../src/maze-dynamics.js';

function reachable(cells,N,M){const seen=new Set([M*N+M]),q=[M*N+M],dirs=[[0,-1],[1,0],[0,1],[-1,0]];for(let i=0;i<q.length;i++){const at=q[i],x=at%N,z=Math.floor(at/N);dirs.forEach(([dx,dz],d)=>{const nx=x+dx,nz=z+dz,next=nz*N+nx;if(nx>=0&&nx<N&&nz>=0&&nz<N&&!cells[at].walls[d]&&!seen.has(next)){seen.add(next);q.push(next);}});}return seen;}

test('scale, quadrants and corridor clearances follow the new specification',()=>{
 assert.equal(WORLD.clearingHalf*2,290);assert.equal((WORLD.clearMax-WORLD.clearMin+1)*WORLD.cell,290);assert.ok(WORLD.wallHeight>=30&&WORLD.wallHeight<=45);
 assert.equal(WORLD.cell-wallThicknessAt(190,0),6);assert.equal(WORLD.cell-wallThicknessAt(300,0),8);assert.equal(WORLD.cell-wallThicknessAt(600,0),8.8);
 for(const s of settlement){assert.ok(Math.abs(s.x)+s.w/2<=WORLD.clearingHalf,s.id);assert.ok(Math.abs(s.z)+s.d/2<=WORLD.clearingHalf,s.id);if(s.quadrant==='NW')assert.ok(s.x<0&&s.z<0,s.id);if(s.quadrant==='NE')assert.ok(s.x>0&&s.z<0,s.id);if(s.quadrant==='SW')assert.ok(s.x<0&&s.z>0,s.id);if(s.quadrant==='SE')assert.ok(s.x>0&&s.z>0,s.id);}
 assert.deepEqual([settlement.find(s=>s.id==='box').x,settlement.find(s=>s.id==='box').z],[0,0]);
});

test('all eight radial modules have six destinations and a nest beyond their gate',()=>{
 assert.equal(sectors.length,8);assert.equal(sectorSites.length,48);
 for(const s of sectors){assert.ok(s.area>100000);assert.equal(s.sites.length,6);assert.equal(s.nest.variant,1);for(const site of s.sites){assert.equal(sectorNumberAt(site.x,site.z),s.number);assert.equal(regionAt(site.x,site.z),'outer');assert.ok(Math.abs(site.x)+site.w/2<WORLD.size*WORLD.cell/2);assert.ok(Math.abs(site.z)+site.d/2<WORLD.size*WORLD.cell/2);}}
});

for(const seed of [83731,17,99])test(`maze ${seed}: reciprocal walls, closed exterior, four central gates and eight module gates`,()=>{
 const maze=generateMaze(seed),{cells,modules}=maze,{size:N,mid:M,clearMin:MIN,clearMax:MAX}=WORLD;
 assert.equal(maze.reachable,maze.activeCount);assert.ok(maze.activeCount<N*N);let moduleEdges=0;
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const at=z*N+x,c=cells[at];if(x<N-1){assert.equal(c.walls[1],cells[at+1].walls[3]);if(!c.walls[1]&&modules[at]!==modules[at+1]&&modules[at]>=0&&modules[at+1]>=0)moduleEdges++;}if(z<N-1){assert.equal(c.walls[2],cells[at+N].walls[0]);if(!c.walls[2]&&modules[at]!==modules[at+N]&&modules[at]>=0&&modules[at+N]>=0)moduleEdges++;}
 }
 assert.equal(moduleEdges,8);
 let gates=0;for(let i=MIN;i<=MAX;i++)gates+=Number(!cells[MIN*N+i].walls[0])+Number(!cells[MAX*N+i].walls[2])+Number(!cells[i*N+MIN].walls[3])+Number(!cells[i*N+MAX].walls[1]);assert.equal(gates,4);
 for(let i=0;i<N;i++){assert.equal(cells[i].walls[0],true);assert.equal(cells[(N-1)*N+i].walls[2],true);assert.equal(cells[i*N].walls[3],true);assert.equal(cells[i*N+N-1].walls[1],true);}
 assert.equal(maze.sectionGates.length,8);assert.equal(maze.routes.filter(r=>r.kind==='patrol-spine').length,8);
});

test('the daily gate selection physically isolates every other outer module',()=>{
 const {size:N,mid:M}=WORLD,maze=generateMaze(),shared=Array.from(maze.modules).filter(v=>v===0||v===-1).length;
 for(let day=0;day<8;day++){
  const active=sectionForDay(day);for(const s of sectors)setMazeEdge(maze.cells,N,s.gate.col,s.gate.row,s.gate.direction,s.number!==active);
  const seen=reachable(maze.cells,N,M),expected=shared+Array.from(maze.modules).filter(v=>v===active).length;assert.equal(seen.size,expected);
  for(const at of seen)assert.ok(maze.modules[at]<=0||maze.modules[at]===active);
 }
});

test('intermediate galleries have more loops than the dense inner ring',()=>{
 const maze=generateMaze(),{size:N,mid:M,cell:C}=WORLD,total={inner:0,middle:0},closed={inner:0,middle:0};
 for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){const region=regionAt((x-M)*C,(z-M)*C);if(!Object.hasOwn(total,region))continue;total[region]+=4;closed[region]+=maze.cells[z*N+x].walls.filter(Boolean).length;}
 assert.ok(closed.inner/total.inner>closed.middle/total.middle);
});

 test('circular footprint keeps the square clearing and excludes the corners',()=>{const m=generateMaze();for(let z=0;z<WORLD.size;z++)for(let x=0;x<WORLD.size;x++){const wx=(x-WORLD.mid)*WORLD.cell,wz=(z-WORLD.mid)*WORLD.cell;assert.equal(m.modules[z*WORLD.size+x]!==-2,Math.hypot(wx,wz)<=WORLD.radius-5);if(Math.abs(wx)<WORLD.clearingHalf&&Math.abs(wz)<WORLD.clearingHalf)assert.equal(m.modules[z*WORLD.size+x],-1);}});
