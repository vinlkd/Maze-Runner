import {EXIT,BRIDGES} from './locations.js';

export function bridgeFloorHeight(x,z){
  for(const b of BRIDGES){const across=b.axis==='z'?Math.abs(x-b.x):Math.abs(z-b.z),along=b.axis==='z'?Math.abs(z-b.z):Math.abs(x-b.x);if(across<15&&along<6)return across<=4.4?0:-80;}
  return null;
}

export function exitFloorHeight(x,z){
  const inAbyss=Math.hypot((x-EXIT.x)/EXIT.rx,(z-EXIT.z)/EXIT.rz)<1;
  if(!inAbyss)return null;
  const platform=Math.hypot(x-EXIT.x,z)<=EXIT.platformRadius;
  const bridge=x>=EXIT.x&&Math.abs(z)<=4.4;
  const tunnel=x<=EXIT.x&&x>=-794&&Math.abs(z)<=4.4;
  return platform||bridge||tunnel?0:-80;
}

export function bladeOpenness(clock,index){
  const t=((clock-index*1.3)%16+16)%16;
  if(t<7)return 1;
  if(t<9)return 1-(t-7)/2;
  if(t<12)return 0;
  return (t-12)/4;
}

export function validExitCode(code){return String(code)===EXIT.code;}
