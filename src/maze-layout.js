import { WORLD, sectors, sectorSites } from './locations.js';

export function generateMaze(seed=83731){
  let state=seed>>>0;const random=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
  const {size:N,cell:CELL,mid:MID,clearMin:MIN,clearMax:MAX}=WORLD;
  const cells=Array.from({length:N*N},()=>({walls:[true,true,true,true]})),index=(x,z)=>z*N+x,dirs=[[0,-1],[1,0],[0,1],[-1,0]],routes=[];
  function edge(x,z,d,closed=false){cells[index(x,z)].walls[d]=closed;const [dx,dz]=dirs[d],nx=x+dx,nz=z+dz;if(nx>=0&&nx<N&&nz>=0&&nz<N)cells[index(nx,nz)].walls[(d+2)%4]=closed;}
  const seen=new Uint8Array(N*N),stack=[[MID,MID]];seen[index(MID,MID)]=1;
  while(stack.length){const [x,z]=stack.at(-1),options=[];dirs.forEach(([dx,dz],d)=>{const nx=x+dx,nz=z+dz;if(nx>=0&&nx<N&&nz>=0&&nz<N&&!seen[index(nx,nz)])options.push([nx,nz,d]);});if(!options.length){stack.pop();continue;}const [nx,nz,d]=options[Math.floor(random()*options.length)];edge(x,z,d);seen[index(nx,nz)]=1;stack.push([nx,nz]);}
  function clearCells(minX,minZ,maxX,maxZ){minX=Math.max(0,minX);minZ=Math.max(0,minZ);maxX=Math.min(N-1,maxX);maxZ=Math.min(N-1,maxZ);for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++){if(x<maxX)edge(x,z,1);if(z<maxZ)edge(x,z,2);}}
  const grid=v=>MID+Math.round(v/CELL);
  function avenue(points,width=3,sector=0){const half=Math.floor(width/2);for(let p=1;p<points.length;p++){const [ax,az]=points[p-1],[bx,bz]=points[p],length=Math.hypot(bx-ax,bz-az),steps=Math.ceil(length/(CELL*.35));let previous=null;for(let i=0;i<=steps;i++){const t=i/steps,x=grid(ax+(bx-ax)*t),z=grid(az+(bz-az)*t);clearCells(x-half,z-half,x+half,z+half);if(previous&&width===1){let [px,pz]=previous;if(px!==x){edge(Math.min(px,x),pz,1);px=x;}if(pz!==z)edge(px,Math.min(pz,z),2);}previous=[x,z];}}routes.push({points,width:width*CELL,sector});}
  clearCells(MIN,MIN,MAX,MAX);
  // The inner service ring connects every district to the four Glade gates.
  const ringHalf=WORLD.clearingHalf+40,gateApproach=WORLD.clearingHalf+8;
  avenue([[-ringHalf,-ringHalf],[ringHalf,-ringHalf],[ringHalf,ringHalf],[-ringHalf,ringHalf],[-ringHalf,-ringHalf]],1);
  for(const [x,z]of [[0,-1],[1,0],[0,1],[-1,0]])avenue([[x*gateApproach,z*gateApproach],[x*ringHalf,z*ringHalf]],1);
  for(const s of sectors){
    for(const site of s.sites){const halfX=(site.w/CELL-1)/2,halfZ=(site.d/CELL-1)/2,cx=grid(site.x),cz=grid(site.z);clearCells(Math.ceil(cx-halfX),Math.ceil(cz-halfZ),Math.floor(cx+halfX),Math.floor(cz+halfZ));}
    const first=s.sites[0];const start=[Math.sign(first.x)*ringHalf,Math.sign(first.z)*ringHalf];
    avenue([start,...s.sites.map(p=>[p.x,p.z])],3,s.number);
    // Two alternate routes make expeditions branch instead of following one line.
    avenue([[s.sites[0].x,s.sites[0].z],[s.sites[2].x,s.sites[0].z],[s.sites[2].x,s.sites[2].z]],1,s.number);
    avenue([[s.sites[2].x,s.sites[2].z],[s.sites[4].x,s.sites[2].z],[s.sites[4].x,s.sites[4].z]],1,s.number);
  }
  // Cross-sector links form an outer circulation route, with narrow side galleries.
  const ring=sectors.map(s=>[s.sites[3].x,s.sites[3].z]);avenue([...ring,ring[0]],1);
  // Restore the Glade perimeter after carving routes, retaining just four gates.
  for(let i=MIN;i<=MAX;i++){edge(i,MIN,0,true);edge(i,MAX,2,true);edge(MIN,i,3,true);edge(MAX,i,1,true);}
  edge(MID,MIN,0);edge(MID,MAX,2);edge(MIN,MID,3);edge(MAX,MID,1);
  // A visible northern escape route reaches the external boundary.
  avenue([[0,-gateApproach],[0,-(N-1)*CELL/2]],1);edge(MID,0,0);
  // Reconnect isolated DFS branches created by closing the central perimeter.
  const central=(x,z)=>x>=MIN&&x<=MAX&&z>=MIN&&z<=MAX;
  function flood(){const visited=new Uint8Array(N*N),q=[[MID,MID]];visited[index(MID,MID)]=1;for(let i=0;i<q.length;i++){const [x,z]=q[i];dirs.forEach(([dx,dz],d)=>{const nx=x+dx,nz=z+dz;if(nx>=0&&nx<N&&nz>=0&&nz<N&&!visited[index(nx,nz)]&&!cells[index(x,z)].walls[d]){visited[index(nx,nz)]=1;q.push([nx,nz]);}});}return {visited,count:q.length};}
  let connected=flood();
  while(connected.count<N*N){let joined=false;for(let z=0;z<N&&!joined;z++)for(let x=0;x<N&&!joined;x++){if(!connected.visited[index(x,z)])continue;for(let d=0;d<4;d++){const [dx,dz]=dirs[d],nx=x+dx,nz=z+dz;if(nx<0||nx>=N||nz<0||nz>=N||connected.visited[index(nx,nz)]||central(x,z)!==central(nx,nz))continue;edge(x,z,d);joined=true;break;}}if(!joined)throw Error('Unreachable maze component');connected=flood();}
  return {cells,routes,reachable:connected.count,sites:sectorSites};
}
