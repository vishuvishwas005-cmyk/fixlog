import * as THREE from 'three';

// A small room of bright lamps. The shells reflect it, which gives the metal look.
function createReflections(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x50505c);

  function addLamp(color, brightness, position, width, height) {
    const lamp = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(brightness),
        side: THREE.DoubleSide,
      })
    );
    lamp.position.set(...position);
    lamp.lookAt(0, 0, 0);
    room.add(lamp);
  }

  addLamp(0xffffff, 9, [0, 8, 1], 7, 3);
  addLamp(0xffffff, 6, [-7, 4, 4], 1.2, 7);
  addLamp(0xff8adf, 5, [7, 3, -4], 3, 6);
  addLamp(0x6fe9ff, 5, [-5, 2, -7], 5, 3);
  addLamp(0xeaff8a, 2.5, [0, -6, 0], 14, 14);
  addLamp(0xffffff, 5, [6, 5, 6], 1, 5);

  return new THREE.PMREMGenerator(renderer).fromScene(room, 0.02).texture;
}

export function addLights(scene, renderer) {
  scene.environment = createReflections(renderer);

  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-5, 12, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, far: 40 });
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // An invisible floor that only shows shadows.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ opacity: 0.34, color: 0x1a1d08 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  return ground;
}
