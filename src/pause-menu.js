export function setupPauseMenu({setView,immersion,keys,canvas,onResume,onPause}) {
  const $=id=>document.getElementById(id);
  const menu=document.createElement('section');
  menu.id='pause-menu';menu.hidden=true;menu.setAttribute('role','dialog');menu.setAttribute('aria-modal','true');menu.setAttribute('aria-labelledby','pause-title');
  menu.innerHTML=`<div class="pause-sheet"><header class="pause-header"><h1 id="pause-title">Pausa</h1><button id="resume-game">Continuar <kbd>Esc</kbd></button></header><div class="pause-columns"><div id="pause-explore"><h2>Perspectiva</h2><div id="pause-modes"></div><button id="operator-mode">Sala de controle</button><h2>Labirinto</h2><label>Ciclo das portas<select id="maze-cycle"><option value="auto">Automático</option><option value="open">Portas abertas</option><option value="closed">Portas fechadas</option></select></label><button id="shift-maze">Reconfigurar os setores</button><h2>Clima</h2><label>Condições<select id="weather"><option value="clear">Céu aberto</option><option value="heat">Calor extremo</option><option value="cloudy">Nublado</option><option value="drizzle">Garoa</option><option value="storm">Tempestade extrema</option></select></label><label class="check-label">Clima variável<input id="auto-weather" type="checkbox" /></label><label class="check-label">Passagem do tempo<input id="day-cycle" type="checkbox" checked /></label><div id="pause-tools"></div></div><div id="pause-settings"><h2>Preferências</h2></div><div id="pause-places"><h2>Locais e setores</h2></div></div><footer class="pause-footer">WASD · caminhar &nbsp; Mouse · olhar &nbsp; Shift · correr &nbsp; Espaço · pular &nbsp; E · interagir<br>No lago: Ctrl · mergulhar &nbsp; Esc · menu<div id="pause-status" role="status"></div></footer></div>`;
  $('app').append(menu);
  menu.querySelector('#pause-modes').append(document.querySelector('.view-controls'));
  menu.querySelector('#pause-settings').append($('settings'));
  menu.querySelector('#pause-places').append($('atlas'));
  menu.querySelector('#pause-tools').append(document.querySelector('.top-actions'),$('help-button'));
  menu.querySelector('.pause-footer').append($('toast'),$('sector-tour-panel'),$('sector-teleport-panel'),document.querySelector('.location'));
  $('settings').hidden=false;$('atlas').hidden=false;
  // The old floating panels now live permanently inside this menu.
  $('settings-close').remove();$('atlas-close').remove();$('settings-toggle').hidden=true;
  document.querySelector('.atlas-intro').remove();document.querySelector('.atlas-note').remove();
  const originalSettingsToggle=$('settings');
  function close(resume=true){menu.hidden=true;document.body.classList.remove('paused');keys.clear();originalSettingsToggle.hidden=true;$('atlas').hidden=true;if(resume)onResume();}
  let previousFocus;
  function open(){if(!menu.hidden)return;previousFocus=document.activeElement;menu.hidden=false;document.body.classList.add('paused');keys.clear();onPause();originalSettingsToggle.hidden=false;$('atlas').hidden=false;if(document.pointerLockElement)document.exitPointerLock();$('resume-game').focus();}
  $('resume-game').onclick=()=>{close();previousFocus?.focus?.();};
  $('operator-mode').onclick=()=>setView('control');
  $('weather').onchange=e=>immersion.setWeather(e.target.value);
  $('auto-weather').onchange=e=>immersion.setAutoWeather(e.target.checked);
  $('day-cycle').onchange=e=>immersion.setDayCycle(e.target.checked);
  $('maze-cycle').onchange=e=>immersion.setGateMode(e.target.value);
  $('shift-maze').onclick=()=>immersion.shiftMaze();
  // Touch users need a non-text entry point without a keyboard.
  const touch=document.createElement('button');touch.id='touch-pause';touch.setAttribute('aria-label','Abrir menu');touch.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';touch.onclick=open;$('app').append(touch);
  menu.addEventListener('keydown',e=>{if(e.code!=='Tab')return;const controls=[...menu.querySelectorAll('button,select,input,summary')].filter(el=>!el.disabled&&el.getClientRects().length);const first=controls[0],last=controls.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
  canvas.setAttribute('tabindex','0');
  return {open,close,toggle(){menu.hidden?open():close();},get isOpen(){return !menu.hidden;}};
}
