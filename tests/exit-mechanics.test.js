import test from 'node:test';
import assert from 'node:assert/strict';
import {EXIT,SECTION_SEQUENCE} from '../src/locations.js';
import {bladeOpenness,exitFloorHeight,bridgeFloorHeight,validExitCode} from '../src/exit-mechanics.js';
import {dailyCycle,sectionForDay,samplePatrolPath} from '../src/maze-dynamics.js';

test('the eight-day sequence starts at section 7 and repeats without skipping a section',()=>{
  assert.deepEqual(Array.from({length:8},(_,i)=>sectionForDay(i)),[7,1,5,2,6,4,8,3]);
  for(let i=0;i<24;i++){assert.equal(dailyCycle(i*360+80).section,SECTION_SEQUENCE[i%8]);assert.equal(dailyCycle(i*360+80).day,i+1);}
  assert.equal(dailyCycle(359.99).section,7);assert.equal(dailyCycle(360).section,1);
});

test('the suspended platform, bridge and tunnel stand above a real void',()=>{
  assert.equal(exitFloorHeight(EXIT.x,0),0);
  assert.equal(exitFloorHeight(-695,0),0);
  assert.equal(exitFloorHeight(-777,0),0);
  assert.equal(exitFloorHeight(EXIT.x,32),-80);
  assert.equal(exitFloorHeight(-700,20),-80);
  assert.equal(exitFloorHeight(0,0),null);
});

test('industrial portal requires exactly the full eight-digit sequence',()=>{
  assert.equal(validExitCode('71526483'),true);
  for(const code of ['7152648','071526483','71526484','',null])assert.equal(validExitCode(code),false);
});

test('intermediate bridges carry the player over open service trenches',()=>{
  assert.equal(bridgeFloorHeight(0,-380),0);
  assert.equal(bridgeFloorHeight(12,-380),-80);
  assert.equal(bridgeFloorHeight(380,0),0);
  assert.equal(bridgeFloorHeight(380,12),-80);
  assert.equal(bridgeFloorHeight(0,0),null);
});

test('blade closures are staggered, bounded and periodic',()=>{
  assert.notEqual(bladeOpenness(8,0),bladeOpenness(8,2));
  for(let i=0;i<5;i++)for(let t=0;t<32;t+=.25){const open=bladeOpenness(t,i);assert.ok(open>=0&&open<=1);assert.ok(Math.abs(open-bladeOpenness(t+16,i))<1e-12);}
});

test('Griever patrol follows right-angle corridors and turns back along the same route',()=>{
  const points=[[0,0],[10,0],[10,20]];
  assert.deepEqual(samplePatrolPath(points,5),{x:5,z:0,yaw:-Math.PI/2});
  assert.equal(samplePatrolPath(points,20).z,10);
  assert.equal(samplePatrolPath(points,40).z,10);
  assert.equal(samplePatrolPath(points,60).x,0);
});
