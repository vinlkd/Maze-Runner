import * as THREE from 'three';

// Curved ribbons with a folded center catch light from both sides.
export function createGrassGeometry() {
  const vertices = [], uvs = [], indices = [];
  const segments = 5;
  for (let blade = 0; blade < 3; blade++) {
    const angle = blade * 2.15, start = vertices.length / 3;
    for (let step = 0; step <= segments; step++) {
      const t = step / segments, width = .048 * Math.pow(1 - t, .8) + .001;
      const bend = t * t * (blade ? -.19 : .25), height = t * (blade ? .76 : 1);
      for (const side of [-1, 1]) {
        const x = bend + side * width, z = Math.sin(t * Math.PI) * .025;
        vertices.push(x * Math.cos(angle) - z * Math.sin(angle), height, x * Math.sin(angle) + z * Math.cos(angle));
        uvs.push(side === -1 ? 0 : 1, t);
      }
      if (step < segments) {
        const i = start + step * 2;
        indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}
