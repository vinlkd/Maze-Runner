import * as THREE from 'three';

function leafGeometry(width, length, cup = false) {
  const positions = [], uv = [], indices = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, w = Math.max(.008, Math.sin(t * Math.PI) ** .7 * width);
    for (const side of [-1, 0, 1]) {
      positions.push(side * w, cup ? .1 + t * t * .25 + Math.abs(side) * .12 : Math.sin(t * Math.PI) * .22 - t * t * .3 + Math.abs(side) * .025, t * length);
      uv.push((side + 1) / 2, t);
    }
    if (i < 8) for (let j = 0; j < 2; j++) {
      const at = i * 3 + j;
      indices.push(at, at + 3, at + 1, at + 1, at + 3, at + 4);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

export function buildFarm(scene, {box, timber, soil, texture, range, random, windUniform}, site) {
  const batches = new Map(), dummy = new THREE.Object3D();
  const leafMap = texture(512, (ctx, size) => {
    ctx.fillStyle = '#7b9654';ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 7000; i++) {
      ctx.fillStyle = i % 2 ? '#aac77428' : '#2e592a22';
      ctx.fillRect(random() * size, random() * size, range(1, 4), range(2, 15));
    }
    ctx.strokeStyle = '#d1d49888';ctx.lineWidth = 4;ctx.beginPath();ctx.moveTo(256, 0);ctx.lineTo(256, 512);ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let y = 15; y < size; y += 24) for (const side of [-1, 1]) {
      ctx.beginPath();ctx.moveTo(256, y);ctx.quadraticCurveTo(256 + side * 100, y + 8, 256 + side * 250, y + 105);ctx.stroke();
    }
  });
  leafMap.wrapS = leafMap.wrapT = THREE.ClampToEdgeWrapping;
  const green = new THREE.MeshStandardMaterial({map: leafMap, color: '#4a7a2c', side: THREE.DoubleSide, roughness: .88});
  if (windUniform) green.onBeforeCompile = shader => {
    shader.uniforms.farmTime = windUniform;
    shader.vertexShader = 'uniform float farmTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(farmTime * 1.3 + instanceMatrix[3].x * .7) * uv.y * uv.y * .035;');
  };
  const stem = new THREE.MeshStandardMaterial({color: '#527337', roughness: 1});
  const fruit = new THREE.MeshStandardMaterial({color: '#b94c29', roughness: .5});
  const hose = new THREE.MeshStandardMaterial({color: '#252b24', roughness: .85});
  const straw = new THREE.MeshStandardMaterial({color: '#aa925b', roughness: 1});
  const cone = new THREE.CylinderGeometry(.025, .04, 1, 6);
  const sphere = new THREE.SphereGeometry(1, 8, 6);
  const cornLeaf = leafGeometry(.11, 1.05), cabbageLeaf = leafGeometry(.28, .58, true), smallLeaf = leafGeometry(.07, .3);
  function emit(geometry, material, x, y, z, sx = 1, sy = 1, sz = 1, yaw = 0, pitch = 0, color = null, quaternion = null) {
    const key = geometry.uuid + material.uuid;
    if (!batches.has(key)) batches.set(key, {geometry, material, data: []});
    batches.get(key).data.push({x, y, z, sx, sy, sz, yaw, pitch, color, quaternion});
  }
  function beam(a, b, radius, material) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), direction = end.clone().sub(start), middle = start.clone().add(end).multiplyScalar(.5);
    emit(cone, material, middle.x, middle.y, middle.z, radius / .04, direction.length(), radius / .04, 0, 0, null, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
  }
  const profile = new THREE.Shape();
  profile.moveTo(-.5, 0);profile.lineTo(-.34, .22);profile.quadraticCurveTo(0, .38, .34, .22);profile.lineTo(.5, 0);profile.closePath();
  const mound = new THREE.ExtrudeGeometry(profile, {depth: 1, bevelEnabled: false, curveSegments: 3});
  mound.rotateY(Math.PI / 2);mound.translate(-.5, 0, 0);
  const length = 18, rows = 12, spacing = 3.3, plants = {corn: 0, tomatoes: 0, cabbage: 0, carrots: 0};
  // Raised soil has actual volume, drainage furrows, footpaths and drip irrigation.
  emit(box, soil, site.x, .025, site.z, site.w - 3, .05, site.d - 3);
  for (let row = 0; row < rows; row++) {
    const z = site.z - (rows - 1) * spacing / 2 + row * spacing, species = row % 4;
    emit(mound, soil, site.x, 0, z, length, 1, 2.5);
    for (const side of [-1, 1]) beam([site.x - length / 2, .19, z + side * spacing * .2], [site.x + length / 2, .19, z + side * spacing * .2], .022, hose);
    for (let col = 0; col < Math.floor(length / .75); col++) {
      const x = site.x - length / 2 +  .4 + col * .75 + range(-.12, .12);
      if(random()<.06)continue;
      const yaw = range(0, Math.PI * 2), growth = range(.83, 1), height = growth * 1.5;
      if (species === 0) {
        plants.corn++;
        emit(cone, stem, x, .2 + height / 2, z, 1, height, 1);
        for (let leaf = 0; leaf < 7; leaf++) emit(cornLeaf, green, x, .32 + leaf * height / 8, z, growth, growth, growth, yaw + leaf * 2.4, -.25 + leaf * .055, '#a1b76a');
        for (let t = 0; t < 5; t++) beam([x, height + .2, z], [x + Math.cos(t * 2.4) * .13, height + .38 + t * .025, z + Math.sin(t * 2.4) * .13], .012, straw);
      } else if (species === 1) {
        plants.tomatoes++;
        emit(cone, timber, x + .1, .87, z, 1.2, 1.74, 1.2);
        beam([x, .2, z], [x - .08,  .5 * growth, z + .06], .023, stem);
        for (let branch = 0; branch < 6; branch++) {
          const angle = yaw + branch * 2.4, y = .15 + branch * .045;
          const bx = x + Math.sin(angle) * .37, bz = z + Math.cos(angle) * .37;
          beam([x, y, z], [bx, y + .16, bz], .012, stem);
          for (let leaf = 0; leaf < 3; leaf++) emit(smallLeaf, green, bx, y + .12, bz, 1, 1, 1, angle + leaf * 2.1, -.3);
          if (branch % 2 === 0) emit(sphere, fruit, bx, y + .02, bz, .105, .12, .105, 0, 0, branch === 0 ? '#b73e21' : '#8d9a3b');
        }
      } else if (species === 2) {
        for (const subrow of [-.65, .65]) {
          plants.cabbage++;
          for (let leaf = 0; leaf < 10; leaf++) emit(cabbageLeaf, green, x, .17 + leaf * .008, z + subrow, growth, growth, growth, yaw + leaf * 2.4, leaf > 5 ? -.5 : .06, leaf > 5 ? '#9daf72' : '#6b8c4b');
          emit(sphere, green, x, .35, z + subrow, .23, .21, .23, yaw, 0, '#b5c891');
        }
      } else {
        for (const subrow of [-.7, 0, .7]) {
          plants.carrots++;
          for (let leaf = 0; leaf < 8; leaf++) emit(smallLeaf, green, x, .18, z + subrow, .7, 1.6, 1.5, yaw + leaf * 2.4, -.8, '#779a43');
        }
      }
    }
  }
  beam([site.x - length / 2 - .8, .1, site.z - site.d / 2 + 3], [site.x - length / 2 - .8, .1, site.z + site.d / 2 - 3], .06, hose);
  // Straw mulch, small stones and missing plants break the repetition of the rows.
  for (let i = 0; i < 850; i++) {
    const x = site.x + range(-length / 2, length / 2), z = site.z + range(-site.d * .41, site.d * .41);
    emit(box, straw, x, .06, z, range(.06, .2), .012, .012, range(0, 6.28));
  }
  const field=new THREE.Group();field.position.set(site.x,0,site.z);field.rotation.y=Math.PI/2;scene.add(field);
  let instances = 0;
  for (const {geometry, material, data} of batches.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, data.length);
    data.forEach((p, i) => {
      dummy.position.set(p.x-site.x, p.y, p.z-site.z);dummy.rotation.set(p.pitch, p.yaw, 0);
      if (p.quaternion) dummy.quaternion.copy(p.quaternion);
      dummy.scale.set(p.sx, p.sy, p.sz);dummy.updateMatrix();mesh.setMatrixAt(i, dummy.matrix);
      if (p.color) mesh.setColorAt(i, new THREE.Color(p.color));
    });
    mesh.castShadow = material !== straw;mesh.receiveShadow = true;
    mesh.computeBoundingSphere();field.add(mesh);instances += data.length;
  }
  return {plants, rows, bedWidth:2.5, bedLength:18, bedHeight:.3, aisle:.8, instances, batches: batches.size};
}
