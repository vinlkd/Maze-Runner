import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD, sectors, sectorSites, sectorNumberAt } from '../src/locations.js';
import { generateMaze } from '../src/maze-layout.js';

test('all eight regions cover the outer maze and contain six distinct destinations',()=>{
  assert.equal(sectors.length,8);assert.equal(sectorSites.length,48);
  assert.equal(sectors.reduce((sum,s)=>sum+s.area,0),(WORLD.size*WORLD.cell)**2-(WORLD.clearingHalf*2)**2);
  for(const s of sectors){assert.ok(s.area>200000);assert.ok(s.w>=560&&s.d>=560);assert.equal(s.sites.length,6);for(const site of s.sites){assert.equal(sectorNumberAt(site.x,site.z),s.number);assert.ok(site.w>=80&&site.d>=80);}}
});

test('expanded clearing matches its grid and keeps sector structures beyond the walls',()=>{
  assert.equal((WORLD.clearMax-WORLD.clearMin+1)*WORLD.cell,WORLD.clearingHalf*2);
  for(const site of sectorSites){
    assert.ok(Math.abs(site.x)-site.w/2>=WORLD.clearingHalf||Math.abs(site.z)-site.d/2>=WORLD.clearingHalf,site.id);
    assert.ok(Math.abs(site.x)+site.w/2<=WORLD.size*WORLD.cell/2,site.id);
    assert.ok(Math.abs(site.z)+site.d/2<=WORLD.size*WORLD.cell/2,site.id);
  }
});

for(const seed of [83731,17,99])test(`maze ${seed} preserves connectivity, reciprocal walls and exactly four Glade gates`,()=>{
  const maze=generateMaze(seed),{size:N,mid:M,clearMin:MIN,clearMax:MAX}=WORLD,cells=maze.cells;
  assert.equal(maze.reachable,N*N);
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){const c=cells[z*N+x];if(x<N-1)assert.equal(c.walls[1],cells[z*N+x+1].walls[3]);if(z<N-1)assert.equal(c.walls[2],cells[(z+1)*N+x].walls[0]);}
  let gates=0;for(let i=MIN;i<=MAX;i++){gates+=Number(!cells[MIN*N+i].walls[0])+Number(!cells[MAX*N+i].walls[2])+Number(!cells[i*N+MIN].walls[3])+Number(!cells[i*N+MAX].walls[1]);}assert.equal(gates,4);
  assert.equal(cells[M].walls[0],false);
  for(const site of sectorSites){const cx=M+site.x/WORLD.cell,cz=M+site.z/WORLD.cell,hx=(site.w/WORLD.cell-1)/2,hz=(site.d/WORLD.cell-1)/2;for(let z=cz-hz;z<=cz+hz;z++)for(let x=cx-hx;x<=cx+hx;x++){if(x<cx+hx)assert.equal(cells[z*N+x].walls[1],false);if(z<cz+hz)assert.equal(cells[z*N+x].walls[2],false);}}
  assert.equal(maze.routes.filter(r=>r.width===48).length,8);
  assert.equal(maze.routes.filter(r=>r.sector).length,24);
});
