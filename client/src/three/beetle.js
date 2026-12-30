import * as THREE from 'three';
import {
  darkMaterial,
  eyeMaterial,
  glassMaterial,
  plateMaterials,
  rimMaterial,
  shellMaterials,
  wingMaterial,
} from './materials.js';
import { mix } from './math.js';
import { jarGlass, jarRim, legPieces, shellHalves, sphere, taperedTube, wing } from './shapes.js';

const SIDES = [-1, 1]; // left and right
const BODY_HEIGHT = 0.52;
const BODY_Z = -0.5;

// Each severity is a different kind of beetle.
const BODY_SIZE = {
  Low: { width: 1, length: 1, height: 0.88 },
  Medium: { width: 0.72, length: 1.25, height: 0.6 },
  High: { width: 0.84, length: 1.28, height: 0.68 },
  Critical: { width: 0.95, length: 1.36, height: 0.76 },
};

function addMesh(parent, geometry, material, position = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = material !== wingMaterial;
  mesh.receiveShadow = material !== wingMaterial;
  parent.add(mesh);
}

function addHorns(severity, chest, head) {
  if (severity === 'Critical') {
    addMesh(chest, taperedTube([[0, 0.36, 0.05], [0, 0.86, 0.55], [0, 0.98, 1.25], [0, 0.62, 2]], 0.24, 0.035), darkMaterial);
    addMesh(head, taperedTube([[0, 0.02, 0.15], [0, 0.02, 0.7], [0, 0.3, 1.2], [0, 0.78, 1.4]], 0.17, 0.03), darkMaterial);
  }
  for (const s of SIDES) {
    if (severity === 'Critical') {
      addMesh(chest, taperedTube([[s * 0.4, 0.3, 0.1], [s * 0.56, 0.52, 0.4], [s * 0.52, 0.55, 0.72]], 0.11, 0.02), darkMaterial);
    }
    if (severity === 'High') {
      addMesh(head, taperedTube([[s * 0.16, 0, 0.15], [s * 0.62, 0.04, 0.62], [s * 0.62, 0.1, 1.15], [s * 0.14, 0.16, 1.5]], 0.14, 0.03), darkMaterial);
      addMesh(head, taperedTube([[s * 0.6, 0.07, 0.85], [s * 0.42, 0.09, 0.98], [s * 0.28, 0.1, 1]], 0.07, 0.015), darkMaterial);
    }
    if (severity === 'Medium') {
      addMesh(head, taperedTube([[s * 0.14, 0.12, 0.2], [s * 0.7, 0.5, 0.8], [s * 1.4, 0.5, 0.65], [s * 2, 0.2, -0.1]], 0.04, 0.012), darkMaterial);
    }
    if (severity === 'Low') {
      addMesh(head, taperedTube([[s * 0.14, 0.1, 0.2], [s * 0.32, 0.24, 0.45], [s * 0.46, 0.2, 0.6]], 0.035, 0.045), darkMaterial);
    }
  }
}

export function createBeetle(severity) {
  const { width, length, height } = BODY_SIZE[severity];
  const plate = plateMaterials[severity];
  const chestZ = BODY_Z + length * 0.93 + 0.16;
  const headZ = chestZ + 0.46;
  const group = new THREE.Group();

  // A part remembers its home, so it can move away and come back.
  function createPart(x, y, z, extra) {
    const part = new THREE.Group();
    part.position.set(x, y, z);
    Object.assign(part.userData, { home: part.position.clone(), ...extra });
    group.add(part);
    return part;
  }

  const body = createPart(0, BODY_HEIGHT, BODY_Z);
  addMesh(body, sphere, darkMaterial, [0, -0.02, 0], [width * 0.93, height * 0.6, length * 0.97]);
  for (let ring = 0; ring < 5; ring++) {
    const ringWidth = width * (0.86 - Math.abs(ring - 1.6) * 0.07);
    addMesh(body, sphere, plate, [0, 0.02, length * (0.5 - ring * 0.27)], [ringWidth, height * 0.62, 0.13]);
  }

  const shells = SIDES.map((side) => {
    const part = createPart(side * 0.012, BODY_HEIGHT, BODY_Z + length * 0.8, { side });
    addMesh(part, shellHalves[side], shellMaterials[severity], [0, 0, -length * 0.8], [width, height, length]);
    return part;
  });

  const wings = SIDES.map((side) => {
    const part = createPart(side * 0.12, BODY_HEIGHT + height * 0.62, BODY_Z + length * 0.55, { side });
    addMesh(part, wing, wingMaterial, [0, 0, 0], [side, 1, 1]);
    return part;
  });

  const chest = createPart(0, BODY_HEIGHT, chestZ);
  addMesh(chest, sphere, plate, [0, 0.02, 0], [width * 0.86, height * 0.84, 0.52]);

  const head = createPart(0, BODY_HEIGHT - 0.06, headZ);
  addMesh(head, sphere, darkMaterial, [0, 0, 0], [width * 0.44, height * 0.46, 0.34]);
  for (const side of SIDES) {
    addMesh(head, sphere, eyeMaterial, [side * width * 0.36, 0.1, 0.1], [0.12, 0.13, 0.14]);
  }
  addHorns(severity, chest, head);

  // Three pairs of legs: front, middle and back.
  const legPlaces = [
    { z: chestZ - 0.02, angle: 0.75 },
    { z: BODY_Z + length * 0.42, angle: -0.05 },
    { z: BODY_Z + length * 0.02, angle: -0.72 },
  ];
  const legs = legPlaces.flatMap(({ z, angle }, pair) =>
    SIDES.map((side) => {
      // Real insects move three legs at a time, so half of them are out of step.
      const delay = (pair + (side > 0 ? 1 : 0)) % 2 ? 0 : Math.PI;
      const part = createPart(side * width * 0.52, BODY_HEIGHT - 0.02, z, { side, angle, delay });
      for (const piece of legPieces[side]) addMesh(part, piece, darkMaterial);
      return part;
    })
  );

  // step: walking position, stride: size of steps,
  // apart: 0 is whole and 1 is in pieces, flying: 0 is closed and 1 is wings open
  function setPose({ step = 0, stride = 0, apart = 0, flying = 0 }) {
    for (const leg of legs) {
      const { home, side, angle, delay } = leg.userData;
      const time = step + delay;
      leg.rotation.y = -side * (angle + Math.sin(time) * 0.3 * stride);
      leg.rotation.z = side * Math.max(0, Math.cos(time)) * 0.26 * stride;
      leg.position.x = home.x + side * apart * 0.5;
      leg.position.y = home.y - apart * 0.05;
    }
    for (const shell of shells) {
      const { home, side } = shell.userData;
      shell.position.set(home.x + side * apart * 0.5, home.y + apart * 1.75 + flying * 0.12, home.z - apart * 0.1);
      shell.rotation.set(flying * 0.45, -side * flying * 0.95, side * (flying * 0.5 - apart * 0.28));
    }
    const wingsOut = Math.max(flying, apart);
    for (const part of wings) {
      const { home, side } = part.userData;
      part.visible = wingsOut > 0.02;
      part.position.y = home.y + apart * 0.62;
      part.rotation.y = side * mix(1.5, 0.25, wingsOut);
      part.rotation.z = side * (flying ? Math.sin(step * 3.2) * 0.5 * flying : apart * 0.12);
      part.scale.setScalar(mix(0.4, 1, wingsOut));
    }
    chest.position.y = chest.userData.home.y + apart * 0.3;
    chest.position.z = chest.userData.home.z + apart * 0.75;
    head.position.y = head.userData.home.y + apart * 0.08;
    head.position.z = head.userData.home.z + apart * 1.5;
  }

  setPose({});
  return { group, setPose, parts: { shell: shells[1], wing: wings[0], body, head } };
}

export function createJar() {
  const jar = new THREE.Group();
  const knob = new THREE.Mesh(sphere, glassMaterial);
  knob.scale.setScalar(0.15);
  knob.position.y = 1.92;
  const rim = new THREE.Mesh(jarRim, rimMaterial);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.03;
  rim.castShadow = true;
  jar.add(new THREE.Mesh(jarGlass, glassMaterial), knob, rim);
  return jar;
}
