import {SECTION_SEQUENCE} from './locations.js';

export const DAY_SECONDS=360;
export function sectionForDay(day){return SECTION_SEQUENCE[((Math.floor(day)%8)+8)%8];}
export function dailyCycle(time){const day=Math.floor(Math.max(0,time)/DAY_SECONDS);return {day:day+1,dayIndex:day,section:sectionForDay(day),phase:((time%DAY_SECONDS)+DAY_SECONDS)%DAY_SECONDS};}

export function samplePatrolPath(points,distance){
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1])),length=lengths.reduce((a,b)=>a+b,0);
  if(!length)return {x:points[0][0],z:points[0][1],yaw:0};
  let d=((distance%(length*2))+length*2)%(length*2),reverse=d>length;if(reverse)d=2*length-d;
  for(let i=0;i<lengths.length;i++){
    if(d>lengths[i]){d-=lengths[i];continue;}
    const [ax,az]=points[i],[bx,bz]=points[i+1],t=lengths[i]?d/lengths[i]:0,sign=reverse?-1:1;
    return {x:ax+(bx-ax)*t,z:az+(bz-az)*t,yaw:Math.atan2(-(bx-ax)*sign,-(bz-az)*sign)};
  }
  return {x:points.at(-1)[0],z:points.at(-1)[1],yaw:0};
}

export function gateOpenness(time,mode='auto') {
  if(mode==='open')return 1;
  if(mode==='closed')return 0;
  const phase=((time%360)+360)%360;
  if(phase<215)return 1;
  if(phase<235)return 1-(phase-215)/20;
  if(phase<335)return 0;
  return (phase-335)/25;
}

export function intersectsPanel(panel,x,z,feetY,radius,height) {
  return panel.active!==false&&x+radius>panel.minX&&x-radius<panel.maxX&&z+radius>panel.minZ&&z-radius<panel.maxZ&&feetY<panel.maxY&&feetY+height>panel.minY;
}

export function setMazeEdge(cells,size,col,row,direction,closed) {
  const [dx,dz]=[[0,-1],[1,0],[0,1],[-1,0]][direction];
  cells[row*size+col].walls[direction]=closed;
  const nx=col+dx,nz=row+dz;
  if(nx>=0&&nx<size&&nz>=0&&nz<size)cells[nz*size+nx].walls[(direction+2)%4]=closed;
}
