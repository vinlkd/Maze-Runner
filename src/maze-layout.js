import {WORLD,sectors,sectorSites,moduleAt,regionAt,BRIDGES} from './locations.js';
export function generateMaze(seed=83731){
 let state=seed>>>0;const random=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
 const {size:N,cell:CELL,mid:MID,clearMin:MIN,clearMax:MAX}=WORLD,dirs=[[0,-1],[1,0],[0,1],[-1,0]],index=(x,z)=>z*N+x;
 const cells=Array.from({length:N*N},()=>({walls:[true,true,true,true]})),modules=new Int8Array(N*N),routes=[];
 for(let z=0;z<N;z++)for(let x=0;x<N;x++)modules[index(x,z)]=moduleAt((x-MID)*CELL,(z-MID)*CELL);
 function edge(x,z,d,closed=false){const [dx,dz]=dirs[d],nx=x+dx,nz=z+dz;if(x<0||z<0||x>=N||z>=N)return;cells[index(x,z)].walls[d]=closed;if(nx>=0&&nx<N&&nz>=0&&nz<N)cells[index(nx,nz)].walls[(d+2)%4]=closed;}
 function join(x,z,d){const [dx,dz]=dirs[d],nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=N||nz>=N||(modules[index(x,z)]===-2||modules[index(x,z)]!==modules[index(nx,nz)]))return;edge(x,z,d);}
 // A spanning tree is generated independently inside each sealed module.
 const seen=new Uint8Array(N*N);
 for(let start=0;start<N*N;start++){
  if(seen[start]||modules[start]===-2)continue;const stack=[[start%N,Math.floor(start/N)]];seen[start]=1;
  while(stack.length){const [x,z]=stack.at(-1),options=[];dirs.forEach(([dx,dz],d)=>{const nx=x+dx,nz=z+dz;if(nx>=0&&nz>=0&&nx<N&&nz<N&&!seen[index(nx,nz)]&&modules[index(x,z)]===modules[index(nx,nz)])options.push([nx,nz,d]);});if(!options.length){stack.pop();continue;}const [nx,nz,d]=options[Math.floor(random()*options.length)];edge(x,z,d);seen[index(nx,nz)]=1;stack.push([nx,nz]);}
 }
 // Inner corridors stay dense; intermediate rings have more loops and junctions.
 const outerLoops=[.08,.13,.07,.16,.1,.06,.035,.12];
 for(let z=0;z<N-1;z++)for(let x=0;x<N-1;x++){
  const key=modules[index(x,z)],r=regionAt((x-MID)*CELL,(z-MID)*CELL),chance=key>0?outerLoops[key-1]:r==='middle'?.21:r==='inner'?.025:0;
  for(const d of [1,2])if(random()<chance)join(x,z,d);
 }
 const grid=v=>MID+Math.round(v/CELL);
 function clearCells(minX,minZ,maxX,maxZ){for(let z=Math.max(0,minZ);z<=Math.min(N-1,maxZ);z++)for(let x=Math.max(0,minX);x<=Math.min(N-1,maxX);x++){if(x<maxX)join(x,z,1);if(z<maxZ)join(x,z,2);}}
 function avenue(points,width=1,sector=0,kind='corridor'){
  const half=Math.floor(width/2),orthogonal=[points[0]];
  for(let p=1;p<points.length;p++){const [ax,az]=orthogonal.at(-1),[bx,bz]=points[p];if(ax!==bx&&az!==bz)orthogonal.push([bx,az]);orthogonal.push([bx,bz]);}
  for(let p=1;p<orthogonal.length;p++){
   let x=grid(orthogonal[p-1][0]),z=grid(orthogonal[p-1][1]);const tx=grid(orthogonal[p][0]),tz=grid(orthogonal[p][1]);
   clearCells(x-half,z-half,x+half,z+half);
   while(x!==tx||z!==tz){const d=x!==tx?(tx>x?1:3):(tz>z?2:0);join(x,z,d);x+=dirs[d][0];z+=dirs[d][1];clearCells(x-half,z-half,x+half,z+half);}
  }
  routes.push({points:orthogonal,width:width*CELL,sector,kind});
 }
 clearCells(MIN,MIN,MAX,MAX);
 for(const r of [215,330])avenue(Array.from({length:65},(_,i)=>[Math.round(Math.sin(i*Math.PI/32)*r/10)*10,Math.round(-Math.cos(i*Math.PI/32)*r/10)*10]),1,0,r===215?'inner-ring':'middle-ring');
 for(const [x,z] of [[0,-1],[1,0],[0,1],[-1,0]])avenue([[x*150,z*150],[x*215,z*215],[x*330,z*330]],1,0,'radial');
 for(const sector of sectors){
  for(const site of sector.sites){const hx=(site.w/CELL-1)/2,hz=(site.d/CELL-1)/2,cx=grid(site.x),cz=grid(site.z);clearCells(cx-hx,cz-hz,cx+hx,cz+hz);}
  const [gx,gz]=sector.gate.inner;avenue([[Math.sign(gx)*330,Math.sign(gz)*330],[gx,gz]],1,0,'gate-approach');
  avenue([sector.gate.outer,...sector.sites.map(s=>[s.x,s.z])],sector.number===7?3:1,sector.number,'patrol-spine');
  if(sector.number!==7){const [a,b,c,d]=sector.sites;avenue([[a.x,a.z],[a.x,b.z],[b.x,b.z],[c.x,c.z]],1,sector.number,'branch');avenue([[c.x,c.z],[d.x,c.z],[d.x,d.z]],1,sector.number,'branch');}
 }
 for(const b of BRIDGES)clearCells(grid(b.x-10),grid(b.z-10),grid(b.x+10),grid(b.z+10));
 // Clear the suspended chamber footprint; no maze walls may float over its void.
 clearCells(grid(-780),grid(-40),grid(-680),grid(40));
 avenue([[-730,0],[-790,0]],1,7,'exit-tunnel');
 // Only these four edges connect the Glade to the inner ring.
 edge(MID,MIN,0);edge(MAX,MID,1);edge(MID,MAX,2);edge(MIN,MID,3);
 // Extend each passage through the physical 15 m perimeter shell.
 edge(MID,MIN-1,0);edge(MAX+1,MID,1);edge(MID,MAX+1,2);edge(MIN-1,MID,3);
 // Only these eight edges connect the shared rings to the outer modules.
 for(const s of sectors)edge(s.gate.col,s.gate.row,s.gate.direction);
 const visited=new Uint8Array(N*N),queue=[index(MID,MID)];visited[queue[0]]=1;
 for(let p=0;p<queue.length;p++){const at=queue[p],x=at%N,z=Math.floor(at/N);dirs.forEach(([dx,dz],d)=>{const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=N||nz>=N)return;const next=index(nx,nz);if(!visited[next]&&!cells[at].walls[d]){visited[next]=1;queue.push(next);}});}
 const activeCount=Array.from(modules).filter(m=>m!==-2).length;
 if(queue.length!==activeCount)throw Error(`Disconnected maze: ${queue.length}/${N*N}`);
 return {cells,routes,activeCount,reachable:queue.length,sites:sectorSites,modules,sectionGates:sectors.map(s=>s.gate),rings:{inner:[WORLD.clearingHalf,225],middle:[225,455],outer:[455,N*CELL/2]}};
}
