export const WORLD = Object.freeze({ size: 39, cell: 16, mid: 19, clearMin: 12, clearMax: 26, clearingHalf: 120 });
export const POND = Object.freeze({ x: 83, z: -8, rx: 10, rz: 16 });

// Settlement references: the film's handmade huts, Box, and secluded Map Room.
// The eight themed outer districts are an original interpretation for exploration.
export const settlement = [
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
  { id: 'maproom', name: 'Sala dos Mapas', kind: 'Maquete do labirinto escondida no bosque', x: 48, z: 91, w: 21, d: 17, entry: [48, 104], radius: 16 },
  { id: 'tower', name: 'Torre de vigia', kind: 'Andaimes, escadas e plataforma elevada', x: -99, z: -98, w: 11, d: 11, entry: [-99, -87], radius: 15 },
  { id: 'fire', name: 'Fogueira de reunião', kind: 'Roda de bancos e espaço de convivência', x: -16, z: 20, w: 12, d: 12, entry: [-6, 20], radius: 12 },
  { id: 'grove', name: 'Bosque dos Clareanos', kind: 'Trilhas, árvores e memorial', x: -79, z: 91, w: 33, d: 26, entry: [-58, 90], radius: 24 },
  { id: 'slammer', name: 'O Xadrez', kind: 'Pequeno cercado de contenção', x: 24, z: 70, w: 9, d: 9, entry: [24, 61], radius: 10 },
];

export const sectors = [
  { id: 'sector-1', number: 1, name: 'Aquedutos', kind: 'Arcos monumentais e canais de água', x: 0, z: -224, color: '#95c0bf', entry: [0, -206] },
  { id: 'sector-2', number: 2, name: 'Ruínas', kind: 'Pilares partidos e passagens desmoronadas', x: 208, z: -208, color: '#c6ad82', entry: [208, -190] },
  { id: 'sector-3', number: 3, name: 'Corredor de lâminas', kind: 'Aletas de concreto e mecanismos industriais', x: 224, z: 0, color: '#c39c84', entry: [224, 18] },
  { id: 'sector-4', number: 4, name: 'Jardim esquecido', kind: 'Pátio tomado por árvores e trepadeiras', x: 208, z: 208, color: '#9fba7c', entry: [208, 226] },
  { id: 'sector-5', number: 5, name: 'Cisternas', kind: 'Reservatórios, tubulações e passarelas', x: 0, z: 224, color: '#88aeb5', entry: [0, 242] },
  { id: 'sector-6', number: 6, name: 'Pátio das colunas', kind: 'Monólitos e estruturas partidas', x: -208, z: 208, color: '#c6be9c', entry: [-208, 226] },
  { id: 'sector-7', number: 7, name: 'Abismo dos Verdugos', kind: 'Fosso selado e portal mecânico', x: -224, z: 0, color: '#a8a5bd', entry: [-224, 18] },
  { id: 'sector-8', number: 8, name: 'Núcleo mecânico', kind: 'Engrenagens, turbinas e portões de aço', x: -208, z: -208, color: '#b5b4a0', entry: [-208, -190] },
].map(s => ({ ...s, number: s.number, w: 45, d: 45, radius: 38 }));

export const locations = [...settlement, ...sectors];
export const trails = [
  [[0, -120], [0, -20], [16, -12], [16, 16], [0, 28], [0, 120]],
  [[-120, 0], [-20, 0], [-16, -14], [15, -14], [28, 0], [120, 0]],
  [[-105, -95], [-64, -39], [-35, -15], [-20, 0], [-49, 17], [-58, 43], [-34, 60], [-58, 90]],
  [[28, 0], [45, -43], [78, -47]],
  [[0, 28], [49, 54], [24, 61], [48, 104], [85, 96]],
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
export function onBuildingSite(x,z){return settlement.some(s=>s.id!=='grove'&&Math.abs(x-s.x)<s.w/2+1.5&&Math.abs(z-s.z)<s.d/2+1.5);}
