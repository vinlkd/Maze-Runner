export const WORLD = Object.freeze({ size: 101, cell: 16, mid: 50, clearMin: 35, clearMax: 65, clearingHalf: 248 });
export const PLAYER_HEIGHT = 2;
// Calibrate the avatar against the oversized procedural scenery, not just its label.
export const PLAYER_SCENE_SCALE = 2;
export const PLAYER_SCENE_HEIGHT = PLAYER_HEIGHT * PLAYER_SCENE_SCALE;
export const PLAYER_RADIUS = .7;
export const POND = Object.freeze({ x: 111, z: -18, rx: 30, rz: 43 });

// Settlement references: the film's handmade huts, Box, and secluded Map Room.
// The eight themed outer districts are an original interpretation for exploration.
export const settlement = [
  { id: 'lake', name: 'Lago', kind: 'Margens rasas e mergulho', x: POND.x, z: POND.z, w: POND.rx*2, d: POND.rz*2, entry: [POND.x, POND.z+POND.rz+5], radius: POND.rz },
  { id: 'box', name: 'A Caixa', kind: 'Elevador de suprimentos', x: 0, z: 0, w: 13, d: 13, entry: [0, 12], radius: 16 },
  { id: 'homestead', name: 'Casa principal', kind: 'Conselho e alojamento de dois andares', x: -64, z: -57, w: 32, d: 24, entry: [-64, -39], radius: 24 },
  { id: 'kitchen', name: 'Cozinha do Frypan', kind: 'Fornos, bancadas e despensa', x: -35, z: -27, w: 22, d: 16, entry: [-35, -15], radius: 15 },
  { id: 'dining', name: 'Refeitório', kind: 'Mesas coletivas sob cobertura de palha', x: -49, z: 4, w: 27, d: 16, entry: [-49, 17], radius: 18 },
  { id: 'dorms', name: 'Alojamentos', kind: 'Cabanas, camas e redes', x: -78, z: 43, w: 35, d: 24, entry: [-58, 43], radius: 25 },
  { id: 'medical', name: 'Enfermaria', kind: 'Macas, armários e material de cuidado', x: -34, z: 48, w: 19, d: 15, entry: [-34, 60], radius: 15 },
  { id: 'workshop', name: 'Oficina dos construtores', kind: 'Ferramentas, serraria e bancada', x: 45, z: -57, w: 23, d: 18, entry: [45, -43], radius: 17 },
  { id: 'storage', name: 'Depósito', kind: 'Caixotes, tonéis e suprimentos', x: 78, z: -60, w: 22, d: 17, entry: [78, -47], radius: 16 },
  { id: 'garden', name: 'Hortas', kind: 'Canteiros, irrigação e estacas', x: 49, z: 36, w: 33, d: 28, entry: [49, 54], radius: 23 },
  { id: 'pens', name: 'Currais', kind: 'Cercados, animais e abrigo de madeira', x: 85, z: 76, w: 34, d: 27, entry: [85, 96], radius: 23 },
  { id: 'maproom', name: 'Sala dos Mapas', kind: 'Maquete do labirinto escondida no bosque', x: 49, z: 119, w: 21, d: 17, entry: [49, 132], radius: 16 },
  { id: 'tower', name: 'Torre de vigia', kind: 'Andaimes, escadas e plataforma elevada', x: -99, z: -98, w: 11, d: 11, entry: [-99, -87], radius: 15 },
  { id: 'fire', name: 'Fogueira de reunião', kind: 'Roda de bancos e espaço de convivência', x: -16, z: 20, w: 12, d: 12, entry: [-6, 20], radius: 12 },
  { id: 'grove', name: 'Bosque dos Clareanos', kind: 'Trilhas, árvores e memorial', x: -79, z: 91, w: 33, d: 26, entry: [-58, 90], radius: 24 },
  { id: 'slammer', name: 'O Xadrez', kind: 'Pequeno cercado de contenção', x: 24, z: 70, w: 9, d: 9, entry: [24, 61], radius: 10 },
];

const sectorDefinitions = [
  ['Aquedutos','#95c0bf',[[0,-224],[-96,-336],[80,-448],[-96,-576],[48,-704],[144,-624]],['Porta das águas','Canal de distribuição','Grande aqueduto','Reservatórios elevados','Bacias de decantação','Casa das comportas']],
  ['Ruínas','#c6ad82',[[176,-176],[288,-272],[400,-368],[512,-480],[640,-560],[688,-704]],['Nave desmoronada','Galeria dos arcos partidos','Obeliscos rachados','Salões soterrados','Anfiteatro abandonado','Pátio da última coluna']],
  ['Corredor de lâminas','#c39c84',[[224,0],[336,-96],[448,64],[576,-96],[704,48],[640,160]],['Porta industrial','Avenida das aletas','Galeria dos trilhos','Câmara das portas móveis','Oficina de manutenção','Passagem das grandes lâminas']],
  ['Jardim esquecido','#9fba7c',[[176,176],[272,320],[384,448],[528,512],[624,688],[736,640]],['Claustro verde','Poços cobertos','Estufa em ruínas','Praça das árvores','Galeria das raízes','Torre tomada por trepadeiras']],
  ['Cisternas','#88aeb5',[[0,224],[-96,336],[64,448],[-96,576],[48,704],[160,640]],['Entrada dos dutos','Galeria dos reservatórios','Fazenda de tanques','Estação de bombeamento','Pontes dos canais','Central hidráulica']],
  ['Pátio das colunas','#c6be9c',[[-176,176],[-288,272],[-400,368],[-512,480],[-640,560],[-688,704]],['Salão das quarenta colunas','Galeria quebrada','Pedreira abandonada','Estruturas sobrepostas','Praça dos blocos caídos','Agulha de concreto']],
  ['Abismo dos Verdugos','#a8a5bd',[[-224,0],[-336,96],[-448,-64],[-576,96],[-704,-48],[-640,-160]],['Posto de acesso','Baias de manutenção','Trincheira gradeada','Ninho mecânico','Câmara de contenção','Terminal WCKD']],
  ['Núcleo mecânico','#b5b4a0',[[-176,-176],[-272,-320],[-384,-448],[-528,-512],[-624,-688],[-736,-640]],['Galeria das turbinas','Banco de ventiladores','Casa das engrenagens','Espinha industrial','Câmara de energia','Observatório de controle']],
];

export function sectorNumberAt(x,z){return Math.round(((Math.atan2(x,-z)+Math.PI*2)%(Math.PI*2))/(Math.PI/4))%8+1;}
export const sectors=sectorDefinitions.map(([name,color,points,names],i)=>{
  const number=i+1;
  const sites=points.map(([x,z],variant)=>{
    const offset=[160,96,48,16,0,0][variant],scale=1+offset/Math.max(Math.abs(x),Math.abs(z));x=Math.round(x*scale/WORLD.cell)*WORLD.cell;z=Math.round(z*scale/WORLD.cell)*WORLD.cell;
    const w=[112,80,144,112,112,112][variant],d=[80,112,112,112,112,80][variant];
    return {id:`sector-${number}-zone-${variant+1}`,sectorNumber:number,variant,name:names[variant],kind:`Setor ${String(number).padStart(2,'0')} · ${name}`,x,z,w,d,entry:[x,z+16],radius:Math.min(w,d)*.5,color};
  });
  const anchor=sites[2];
  return {id:`sector-${number}`,number,name,color,sites,x:anchor.x,z:anchor.z,entry:sites[0].entry,w:0,d:0,radius:0,isSector:true,kind:'Região extensa · 6 zonas conectadas',bounds:{minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity},area:0};
});
// Regions cover the whole outer maze, rather than just their destination markers.
for(let row=0;row<WORLD.size;row++)for(let col=0;col<WORLD.size;col++){
  if(col>=WORLD.clearMin&&col<=WORLD.clearMax&&row>=WORLD.clearMin&&row<=WORLD.clearMax)continue;
  const x=(col-WORLD.mid)*WORLD.cell,z=(row-WORLD.mid)*WORLD.cell,s=sectors[sectorNumberAt(x,z)-1],b=s.bounds;
  b.minX=Math.min(b.minX,x-WORLD.cell/2);b.maxX=Math.max(b.maxX,x+WORLD.cell/2);b.minZ=Math.min(b.minZ,z-WORLD.cell/2);b.maxZ=Math.max(b.maxZ,z+WORLD.cell/2);s.area+=WORLD.cell**2;
}
for(const s of sectors){s.w=s.bounds.maxX-s.bounds.minX;s.d=s.bounds.maxZ-s.bounds.minZ;s.kind=`${(s.area/1e6).toFixed(2).replace('.',',')} km² · 6 zonas e ramificações`;}
export const sectorSites=sectors.flatMap(s=>s.sites);
export const locations = [...settlement, ...sectors, ...sectorSites];
export const trails = [
  [[0, -WORLD.clearingHalf], [0, -20], [16, -12], [16, 16], [0, 28], [0, WORLD.clearingHalf]],
  [[-WORLD.clearingHalf, 0], [-20, 0], [-16, -14], [15, -14], [28, 0], [WORLD.clearingHalf, 0]],
  [[-105, -95], [-64, -39], [-35, -15], [-20, 0], [-49, 17], [-58, 43], [-34, 60], [-58, 90]],
  [[28, 0], [45, -43], [78, -47]],
  [[0, 28], [49, 54], [24, 61], [49, 132], [85, 96]],
];
export function distanceToTrail(x, z) {
  let nearest = Infinity;
  for (const trail of trails) for (let i=1;i<trail.length;i++) {
    const [ax,az]=trail[i-1], [bx,bz]=trail[i], dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    nearest=Math.min(nearest,Math.hypot(x-ax-t*dx,z-az-t*dz));
  }
  return nearest;
}
export function onBuildingSite(x,z){return settlement.some(s=>s.id!=='grove'&&s.id!=='lake'&&Math.abs(x-s.x)<s.w/2+1.5&&Math.abs(z-s.z)<s.d/2+1.5);}
