import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayerMotion } from '../src/player-motion.js';

test('jump rises and lands at the same height at different frame rates',()=>{
  const heights=[];
  for(const fps of [30,60,120]){const motion=createPlayerMotion();motion.requestJump();let apex=0;for(let i=0;i<fps*2;i++){motion.vertical(1/fps,0);apex=Math.max(apex,motion.state.feetY);}assert.ok(apex>2&&apex<2.2);assert.equal(motion.state.feetY,0);assert.equal(motion.state.grounded,true);heights.push(apex);}assert.ok(Math.max(...heights)-Math.min(...heights)<.01);
});
test('jump cannot be stacked in midair and respects a ceiling',()=>{
  const motion=createPlayerMotion();motion.requestJump();for(let i=0;i<15;i++)motion.vertical(1/60,0);const before=motion.state.verticalSpeed;motion.requestJump();motion.vertical(1/60,0);assert.ok(motion.state.verticalSpeed<before);
  motion.reset();motion.requestJump();for(let i=0;i<80;i++){motion.vertical(1/60,0,.6);assert.ok(motion.state.feetY<=.6);}assert.equal(motion.state.grounded,true);
});
test('movement accelerates smoothly and brakes; relocation clears momentum',()=>{
  const motion=createPlayerMotion();motion.horizontal(1/60,10,0);assert.ok(motion.state.velocityX>0&&motion.state.velocityX<10);for(let i=0;i<60;i++)motion.horizontal(1/60,0,0);assert.ok(motion.state.velocityX<.001);motion.reset(21.3);assert.equal(motion.state.feetY,21.3);assert.equal(motion.state.verticalSpeed,0);assert.equal(motion.state.velocityX,0);
});
