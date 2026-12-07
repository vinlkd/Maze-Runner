import * as THREE from 'three';
import {EXIT} from './locations.js';
import {bladeOpenness,exitFloorHeight,validExitCode} from './exit-mechanics.js';

export function buildSectionSeven({scene,block,mesh,beam,concrete,darkConcrete,steel,black,collider,bound}){
  const red=new THREE.MeshBasicMaterial({color:'#ed3725'}),rails=new THREE.MeshStandardMaterial({color:'#383f42',metalness:.8,roughness:.4});
  const circle=new THREE.CylinderGeometry(25,25,1,64);
  mesh(circle,darkConcrete,EXIT.x,-.5,0);
  const abyssMaterial=black.clone();abyssMaterial.side=THREE.BackSide;mesh(new THREE.CylinderGeometry(1,1,1,48,1,true),abyssMaterial,EXIT.x,-39,0,51,80,44);
  block(steel,-694,-.3,0,30,.6,8.8);
  for(const z of [-3.8,3.8])beam([-705,-1,z],[-720,-26,z],.45,steel);
  for(let i=0;i<48;i++){
    const a=i/48*Math.PI*2,b=(i+1)/48*Math.PI*2;if(Math.abs(Math.sin(a))<.23)continue;
    const x=EXIT.x+Math.cos(a)*24,z=Math.sin(a)*24,xx=EXIT.x+Math.cos(b)*24,zz=Math.sin(b)*24;
    beam([x,1.3,z],[xx,1.3,zz],.07,rails);if(i%3===0)beam([x,0,z],[x,1.3,z],.07,rails);
    if(i%4===0){block(red,x,.12,z,.6,.08,.6);beam([x,-1,z],[EXIT.x,-35,0],.22,steel);}
  }
  const blades=[];
  for(let i=0;i<5;i++){
    const x=-646-i*11,leaves=[];
    for(const sign of [-1,1]){
      block(concrete,x,21,sign*7,3,42,4);
      const panel=block(steel,x,17,sign*8,2.4,34,4.4),c=collider();leaves.push({panel,c,sign});
      block(red,x+.5,5,sign*5.1,.3,5,.2);
    }
    block(concrete,x,40,0,4,4,18);blades.push({x,index:i,leaves,open:1});
  }
  // Industrial tunnel beyond the suspended chamber.
  for(const sign of [-1,1])block(concrete,-774,7,sign*5.4,38,14,1.4);
  block(steel,-774,14,0,38,1.2,12);block(steel,-774,-.2,0,38,.4,9);
  for(let i=0;i<7;i++)for(const sign of [-1,1])block(red,-756-i*5,3.5,sign*4.6,.4,5,.15);
  for(const x of [-721,-747,-768,-787]){const light=new THREE.PointLight('#e32a1b',65,25,2);light.position.set(x,6,0);scene.add(light);}
  const portal=block(steel,EXIT.portalX,6,0,1.4,12,9),portalCollider=collider();bound(portalCollider,EXIT.portalX,0,1.4,9,0,12);
  block(black,EXIT.terminalX,1.9,EXIT.terminalZ,2.6,3.8,2.6);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;const ctx=canvas.getContext('2d');
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  const screen=mesh(new THREE.PlaneGeometry(2.4,2.7),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),EXIT.terminalX+1.32,2.1,EXIT.terminalZ);screen.rotation.y=Math.PI/2;
  let unlocked=false,progress=0;
  function draw(text='--------',ok=false){ctx.fillStyle='#091214';ctx.fillRect(0,0,512,512);ctx.fillStyle=ok?'#83d8a6':'#d74d3d';ctx.font='42px monospace';ctx.textAlign='center';ctx.fillText(text,256,85);ctx.font='55px monospace';for(let i=0;i<9;i++)ctx.fillText(String(i+1),125+i%3*130,190+Math.floor(i/3)*100);ctx.fillText('0',256,490);tex.needsUpdate=true;}
  draw();
  function nearTerminal(player){return Math.hypot(player.x-EXIT.terminalX,player.z-EXIT.terminalZ)<6&&player.y<10;}
  return {
    update(clock,dt,player,paused){
      if(!paused)for(const blade of blades){
        const target=bladeOpenness(clock,blade.index),candidate=THREE.MathUtils.damp(blade.open,target,2,dt);let blocked=false;
        for(const leaf of blade.leaves){const z=leaf.sign*(2.2+candidate*5);if(candidate<blade.open&&Math.abs(player.x-blade.x)<2.6&&Math.abs(player.z-z)<4)blocked=true;}
        if(!blocked)blade.open=candidate;
        for(const leaf of blade.leaves){leaf.panel.position.z=leaf.sign*(2.2+blade.open*5);bound(leaf.c,blade.x,leaf.panel.position.z,2.4,4.4,0,34);}
      }
      progress=THREE.MathUtils.damp(progress,unlocked?1:0,1.2,dt);portal.position.z=progress*11;bound(portalCollider,EXIT.portalX,portal.position.z,1.4,9,0,12);
    },
    interact(player){if(!nearTerminal(player))return false;window.dispatchEvent(new Event('glade:exit-terminal'));return true;},
    submit(code,player,operator=false){if(!operator&&!nearTerminal(player))return {ok:false,message:'Aproxime-se do painel na câmara da Seção 7.'};if(!validExitCode(code)){draw('--------');return {ok:false,message:'Código não reconhecido. Consulte a sequência dos dias na Sala dos Mapas.'};}unlocked=true;draw(String(code),true);return {ok:true,message:'Portal liberado. Volte ao jogo e atravesse o túnel vermelho.'};},
    floorHeight:exitFloorHeight,
    reachedExit(player){return unlocked&&progress>.8&&player.x<-781&&Math.abs(player.z)<4.4&&player.y>-1;},
    get status(){return {unlocked,portalOpenness:progress,blades:blades.map(b=>b.open),terminal:[EXIT.terminalX,EXIT.terminalZ]};},
  };
}
