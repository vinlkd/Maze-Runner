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
