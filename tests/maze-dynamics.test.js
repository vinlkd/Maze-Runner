import test from 'node:test';
import assert from 'node:assert/strict';
import {gateOpenness,intersectsPanel,setMazeEdge} from '../src/maze-dynamics.js';
import {generateMaze} from '../src/maze-layout.js';
import {WORLD} from '../src/locations.js';

test('doors stay open during the day, close progressively, and reopen after night',()=>{
  assert.equal(gateOpenness(80),1);
  assert.equal(gateOpenness(225),.5);
  assert.equal(gateOpenness(280),0);
  assert.equal(gateOpenness(347.5),.5);
  assert.equal(gateOpenness(440),1);
  assert.equal(gateOpenness(280,'open'),1);
  assert.equal(gateOpenness(80,'closed'),0);
});

test('closing a gate updates both neighboring maze cells and can be reversed',()=>{
  const {cells}=generateMaze();const {size,mid,clearMin}=WORLD;
  setMazeEdge(cells,size,mid,clearMin,0,true);
  assert.equal(cells[clearMin*size+mid].walls[0],true);
  assert.equal(cells[(clearMin-1)*size+mid].walls[2],true);
  setMazeEdge(cells,size,mid,clearMin,0,false);
  assert.equal(cells[clearMin*size+mid].walls[0],false);
  assert.equal(cells[(clearMin-1)*size+mid].walls[2],false);
});

test('moving panels block the avatar only at their current position and height',()=>{
  const panel={minX:-8,maxX:8,minZ:-2,maxZ:2,minY:0,maxY:76,active:true};
  assert.equal(intersectsPanel(panel,0,0,0,.7,4),true);
  assert.equal(intersectsPanel(panel,0,3,0,.7,4),false);
  assert.equal(intersectsPanel({...panel,maxY:0},0,0,0,.7,4),false);
  assert.equal(intersectsPanel({...panel,active:false},0,0,0,.7,4),false);
});
