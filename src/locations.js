export const WORLD=Object.freeze({radius:805,size:161,cell:10,mid:80,clearMin:66,clearMax:94,clearingHalf:145,wallHeight:42,innerHalf:225,sectionBoundary:455});
export const PLAYER_HEIGHT=2,PLAYER_SCENE_SCALE=2,PLAYER_SCENE_HEIGHT=4,PLAYER_RADIUS=.7;
export const BUILDING_SCALE_XZ=1.08,BUILDING_SCALE_Y=2;
export const SECTION_SEQUENCE=Object.freeze([7,1,5,2,6,4,8,3]);
export const POND=Object.freeze({x:109,z:-2,rx:24,rz:34});
export const EXIT=Object.freeze({x:-730,z:0,rx:52,rz:45,platformRadius:25,portalX:-758,terminalX:-744,terminalZ:10,code:SECTION_SEQUENCE.join('')});
export const BRIDGES=Object.freeze([{x:0,z:-380,axis:'z'},{x:380,z:0,axis:'x'},{x:0,z:380,axis:'z'},{x:-380,z:0,axis:'x'}]);
const site=(id,name,x,z,w,d,entry,quadrant,kind=name)=>({id,name,x,z,w,d,entry,quadrant,kind,radius:Math.hypot(w,d)*.55});
export const settlement=[
 site('lake','Lago',109,-2,48,68,[109,38],'NE','Margens rasas e mergulho'),
 site('box','A Caixa',0,0,13,13,[0,12],null,'Elevador central'),
 site('homestead','Sede',-51,-54,32,24,[-51,-36],'NW','Conselho e alojamento principal'),
 site('kitchen','Cozinha',-23,-31,22,16,[-23,-19],'NW'),
 site('dining','Refeitório',-35,-10,27,16,[-35,3],'NW'),
 site('dorms','Alojamentos',-70,-18,35,36,[-49,-18],'NW'),
 site('medical','Enfermaria',-22,-69,19,15,[-22,-57],'NW'),
 site('workshop','Oficina',-52,-83,23,18,[-52,-70],'NW'),
 site('storage','Depósito',-20,-87,22,15,[-20,-75],'NW'),
 site('garden','Plantação',64,-76,80,62,[64,-39],'NE','Canteiros e irrigação'),
 site('pens','Currais',49,47,40,32,[49,68],'SE'),
 site('barn','Celeiro e matadouro',57,80,36,18,[57,65],'SE','Celeiro, bancadas e armazenamento'),
 site('maproom','Sala dos Mapas',-57,72,21,17,[-57,59],'SW','Maquete escondida no bosque'),
 site('tower','Observat\u00f3rio',18,-16,8,8,[18,-9],null,'Vigia pr\u00f3xima ao centro'),
 site('fire','Fogueira',17,22,12,12,[7,22],'SE'),
 site('grove','Bosque e cemitério',-60,38,40,30,[-36,38],'SW','Floresta densa e memorial'),
 site('slammer','O Xadrez',24,76,9,9,[24,67],'SE'),
];
// Spread the settlement into the larger square without shrinking the player.
for(const s of settlement){if(['homestead','kitchen','dining','dorms','medical','workshop','storage','pens','barn','maproom','grove','slammer'].includes(s.id)){s.x=Math.round(s.x*1.22);s.z=Math.round(s.z*1.22);s.entry=s.entry.map(v=>Math.round(v*1.22));}}
export function sectorNumberAt(x,z){return Math.round(((Math.atan2(x,-z)+Math.PI*2)%(Math.PI*2))/(Math.PI/4))%8+1;}
export function regionAt(x,z){if(Math.max(Math.abs(x),Math.abs(z))<WORLD.clearingHalf)return 'glade';const r=Math.hypot(x,z);return r<WORLD.innerHalf?'inner':r<WORLD.sectionBoundary?'middle':'outer';}
export function wallThicknessAt(x,z){return regionAt(x,z)==='inner'?4:regionAt(x,z)==='middle'?2:1.2;}
export function moduleAt(x,z){if(Math.hypot(x,z)>WORLD.radius-5)return -2;return regionAt(x,z)==='glade'?-1:regionAt(x,z)==='outer'?sectorNumberAt(x,z):0;}
const gateSpecs=[[0,-450,0],[320,-320,1],[450,0,1],[320,320,1],[0,450,2],[-320,320,3],[-450,0,3],[-320,-320,3]];
const palette=['#a3b0a0','#aaa99d','#a7a59d','#9fa997','#a1aaa7','#ada99e','#a5a5a2','#a2a6a1'];
export const sectors=gateSpecs.map(([gx,gz,direction],i)=>{
 const number=i+1,angle=i*Math.PI/4,sin=Math.sin(angle),cos=Math.cos(angle),normalizer=Math.max(Math.abs(sin),Math.abs(cos)),dx=sin,dz=-cos;
 const [ex,ez]=[[0,-1],[1,0],[0,1],[-1,0]][direction];
 const gate={number,x:gx+ex*5,z:gz+ez*5,inner:[gx,gz],outer:[gx+ex*10,gz+ez*10],direction,col:WORLD.mid+gx/10,row:WORLD.mid+gz/10,horizontal:direction%2===0};
 const labels=number===7?['Portão da Seção 7','Ninho dos Verdugos','Aproximação do abismo','Corredor de lâminas','Câmara suspensa','Portal industrial']:['Portão da seção','Câmara de origem','Galeria de patrulha','Blocos de contenção','Pátio zenital','Borda do Penhasco'];
 const depths=[510,570,630,680,730,760],lateral=number===7?[0,0,0,0,0,0]:[0,-20,20,-20,20,0];
 const sites=depths.map((depth,variant)=>{
  const x=Math.round((dx*depth+cos*lateral[variant])/10)*10,z=Math.round((dz*depth+sin*lateral[variant])/10)*10,w=variant===2?70:50,d=variant===1?70:50;
  return {id:`sector-${number}-zone-${variant+1}`,sectorNumber:number,variant,name:labels[variant],kind:`Seção ${number} · concreto e contenção`,x,z,w,d,entry:variant===0?gate.inner.slice():number===7&&variant===5?[-748,0]:[x,z+15],radius:Math.min(w,d)/2,color:palette[i]};
 });
 return {id:`sector-${number}`,number,name:number===7?'Saída e Ninho dos Verdugos':`Patrulha e contenção ${number}`,color:palette[i],sites,gate,nest:sites[1],x:sites[2].x,z:sites[2].z,entry:gate.inner.slice(),isSector:true,radius:0,bounds:{minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity},area:0};
});
for(let row=0;row<WORLD.size;row++)for(let col=0;col<WORLD.size;col++){
 const x=(col-WORLD.mid)*10,z=(row-WORLD.mid)*10;if(moduleAt(x,z)<=0)continue;
 const s=sectors[sectorNumberAt(x,z)-1],b=s.bounds;b.minX=Math.min(b.minX,x-5);b.maxX=Math.max(b.maxX,x+5);b.minZ=Math.min(b.minZ,z-5);b.maxZ=Math.max(b.maxZ,z+5);s.area+=100;
}
for(const s of sectors){s.w=s.bounds.maxX-s.bounds.minX;s.d=s.bounds.maxZ-s.bounds.minZ;s.kind='Módulo externo · abertura no ciclo diário';}
export const sectorSites=sectors.flatMap(s=>s.sites);
export const locations=[...settlement,...sectors,...sectorSites];
export const trails=[
 [[0,-145],[0,-16],[13,-12],[13,16],[0,28],[0,145]],
 [[-145,0],[-18,0],[-16,-13],[13,-13],[27,0],[145,0]],
 [[-63,-85],[-62,-44],[-28,-23],[-18,0],[-43,4],[-60,-22]],
 [[-27,-70],[-28,-23]],[[0,-16],[64,-39],[107,-45]],
 [[0,28],[29,82],[60,83],[70,79]],
 [[13,-12],[18,-9]],
];
export function distanceToTrail(x,z){let nearest=Infinity;for(const trail of trails)for(let i=1;i<trail.length;i++){const [ax,az]=trail[i-1],[bx,bz]=trail[i],dx=bx-ax,dz=bz-az;const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));nearest=Math.min(nearest,Math.hypot(x-ax-t*dx,z-az-t*dz));}return nearest;}
export function onBuildingSite(x,z){return settlement.some(s=>s.id!=='grove'&&s.id!=='lake'&&Math.abs(x-s.x)<s.w*BUILDING_SCALE_XZ/2+1.5&&Math.abs(z-s.z)<s.d*BUILDING_SCALE_XZ/2+1.5);}
