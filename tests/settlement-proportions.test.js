import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {WORLD, PLAYER_SCENE_HEIGHT, settlement, BUILDING_SCALE_XZ} from '../src/locations.js';
import {buildArchitecture} from '../src/architecture.js';
import {generateMaze} from '../src/maze-layout.js';
import {createGrassGeometry} from '../src/grass-geometry.js';

test('expanded settlement stays inside the square and keeps the full-height player', () => {
  assert.equal(PLAYER_SCENE_HEIGHT, 4);
  assert.equal(WORLD.clearingHalf * 2, 290);
  for (const site of settlement) {
    assert.ok(Math.abs(site.x) + site.w * BUILDING_SCALE_XZ / 2 < WORLD.clearingHalf, site.id);
    assert.ok(Math.abs(site.z) + site.d * BUILDING_SCALE_XZ / 2 < WORLD.clearingHalf, site.id);
  }
  const tower = settlement.find(s => s.id === 'tower');
  assert.ok(Math.hypot(tower.x, tower.z) < 30);
});

test('observation deck, collision surfaces and four crops use the new scene dimensions', () => {
  const scene = new THREE.Scene(), material = new THREE.MeshStandardMaterial(), colliders = [];
  const architecture = buildArchitecture(scene, {
    box: new THREE.BoxGeometry(1, 1, 1), timber: material, bark: material,
    concrete: material, darkConcrete: material, roofMat: material, rockMat: material,
    foliage: material, ivyMaterial: material, surfaces: {soil: material},
    texture: () => new THREE.Texture(), range: (a, b) => (a + b) / 2, random: () => .5,
    addCollider: (...values) => colliders.push(values), mazeWalls: [],
    mazePlan: generateMaze(), chunkRegistry: [], windUniform: {value: 0},
  });
  const deck = architecture.upperFloors.find(f => f.minX > 0);
  assert.ok(deck.height < 20 && deck.height > PLAYER_SCENE_HEIGHT * 3);
  assert.equal(architecture.actions.get('tower').destination[1], deck.height + PLAYER_SCENE_HEIGHT);
  assert.equal(architecture.beds.length, 16);
  assert.ok(colliders.some(c => c[2] > 2.9 && c[3] > 6 && c[5] === 2.2));
  assert.equal(Object.keys(architecture.farm.plants).length, 4);
  assert.ok(Object.values(architecture.farm.plants).every(count => count > 50));
  assert.ok(architecture.farm.batches < 20);
  scene.updateMatrixWorld(true);
  scene.traverse(object => assert.ok(object.matrixWorld.elements.every(Number.isFinite)));
});

test('curved grass geometry has valid surfaces for lighting and instancing', () => {
  const geometry = createGrassGeometry();
  assert.ok(geometry.attributes.normal.array.every(Number.isFinite));
  assert.ok(geometry.attributes.position.array.every(Number.isFinite));
  const positions = geometry.attributes.position, indices = geometry.index.array;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < indices.length; i += 3) {
    a.fromBufferAttribute(positions, indices[i]);b.fromBufferAttribute(positions, indices[i + 1]);c.fromBufferAttribute(positions, indices[i + 2]);
    assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-12);
  }
});
