import * as THREE from 'three';

function projectConcrete(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 surfaceWorld;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vec4 surfacePoint=vec4(position,1.0);
      vec3 surfaceNormal=normal;
      #ifdef USE_INSTANCING
        surfacePoint=instanceMatrix*surfacePoint;
        surfaceNormal=mat3(instanceMatrix)*surfaceNormal;
      #endif
      surfaceWorld=(modelMatrix*surfacePoint).xyz;
      surfaceNormal=normalize(mat3(modelMatrix)*surfaceNormal);
      vec3 axis=abs(surfaceNormal);
      vec2 concreteUv=axis.y>max(axis.x,axis.z)?surfaceWorld.xz/5.0:axis.x>axis.z?surfaceWorld.zy/5.0:surfaceWorld.xy/5.0;
      vMapUv=concreteUv;
      vNormalMapUv=concreteUv;
      vRoughnessMapUv=concreteUv;
      vAoMapUv=concreteUv;
    `);
    shader.fragmentShader = 'varying vec3 surfaceWorld;\n' + shader.fragmentShader;
    // Per-tile rotation and phase avoid a recognisable repeated stain on long walls.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 cell=floor(vMapUv),localUv=fract(vMapUv)-.5;
      float tileRandom=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
      if(tileRandom>.5)localUv=localUv.yx;
      localUv.x*=tileRandom>.25?-1.0:1.0;
      localUv.y*=tileRandom>.75?-1.0:1.0;
      vec2 tileOffset=vec2(fract(tileRandom*13.0),fract(tileRandom*7.0));
      diffuseColor*=texture2D(map,localUv+.5+tileOffset);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float mineral=sin(surfaceWorld.x*.13+surfaceWorld.z*.17)*sin(surfaceWorld.y*.19);
      float damp=(1.0-smoothstep(0.0,15.0,surfaceWorld.y))*(.7+.3*sin(surfaceWorld.x*.6+surfaceWorld.z*.7));
      float grey=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey),.66)*(0.76+mineral*.09);
      diffuseColor.rgb*=mix(vec3(1.0),vec3(.20,.28,.12),damp*.78);
    `);
  };
  material.customProgramCacheKey = () => 'world-concrete-weathering-v1';
}

// Color is sRGB; normals, roughness and occlusion are linear data.
// Images ship with the game, so rendering never depends on a third-party host.
export async function loadSurfaceMaterials(renderer) {
  const loader = new THREE.TextureLoader();
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  async function surface(asset, repeat, color, normalStrength = 1) {
    const maps = await Promise.all(['color', 'normal', 'roughness', 'ao'].map(async kind => {
      const map = await loader.loadAsync(`/textures/${asset}-${kind}.jpg`);
      map.colorSpace = kind === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(...repeat);
      map.anisotropy = anisotropy;
      return map;
    }));
    const material = new THREE.MeshStandardMaterial({
      map: maps[0], normalMap: maps[1], roughnessMap: maps[2], aoMap: maps[3],
      normalScale: new THREE.Vector2(normalStrength, normalStrength),
      aoMapIntensity: .7, roughness: 1, color,
    });
    material.userData.dryColor = material.color.clone();
    return material;
  }
  const [concrete, ground, soil, timber, forest] = await Promise.all([
    surface('concrete_wall_003', [2, 8], '#6e7375', 1.05),
    surface('grass_path_2', [625, 625], '#5b7336', .75),
    surface('brown_mud_02', [6, 6], '#2e2014', 1.25),
    surface('weathered_brown_planks', [1, 3], '#bbaa8f', .85),
    surface('forest_ground_04', [1, 1], '#a7ae91', .75),
  ]);
  const darkConcrete = concrete.clone();
  darkConcrete.color.set('#777c70');
  darkConcrete.userData.dryColor = darkConcrete.color.clone();
  projectConcrete(concrete);projectConcrete(darkConcrete);
  const dirt = soil.clone();
  dirt.color.set('#6b533b');
  dirt.userData.dryColor = dirt.color.clone();
  for (const key of ['map', 'normalMap', 'roughnessMap', 'aoMap']) {
    dirt[key] = dirt[key].clone();
    dirt[key].repeat.set(2, 2);
  }
  concrete.roughness=.9;soil.roughness=.95;timber.roughness=.85;
  const materials = {concrete, darkConcrete, ground, soil, timber, dirt, forest};
  for(const material of Object.values(materials))material.userData.dryRoughness=material.roughness;
  return {
    ...materials,
    updateWetness(rain) {
      const wet = THREE.MathUtils.clamp(rain / 7000, 0, 1);
      for (const material of Object.values(materials)) {
        material.roughness = material.userData.dryRoughness - wet * (material === soil || material === dirt ? .65 : .35);
        material.color.copy(material.userData.dryColor).multiplyScalar(1 - wet * .22);
      }
    },
  };
}
