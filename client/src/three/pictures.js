import * as THREE from 'three';
import { SEVERITIES } from '../utils/bugRules.js';
import { createBeetle } from './beetle.js';

// Takes one photo of each beetle from above, for the cards and the form.
export function takePictures(renderer, scene) {
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  camera.up.set(0, 0, 1);
  renderer.setPixelRatio(1);
  renderer.setSize(640, 640, false);

  const pictures = {};
  for (const severity of SEVERITIES) {
    const { group } = createBeetle(severity);
    scene.add(group);
    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(new THREE.Vector3());
    const size = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    camera.position.set(center.x, size * 2.62, center.z + 0.01);
    camera.lookAt(center);
    renderer.render(scene, camera);
    pictures[severity] = renderer.domElement.toDataURL('image/png');
    scene.remove(group);
  }
  return pictures;
}
