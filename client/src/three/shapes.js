import * as THREE from 'three';

const TUBE_SIDES = 10;

export const sphere = new THREE.SphereGeometry(1, 48, 32);

// A curved tube that gets thinner towards its end: legs, horns and antennae.
export function taperedTube(points, startRadius, endRadius, segments = 28) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geometry = new THREE.TubeGeometry(curve, segments, 1, TUBE_SIDES);
  const position = geometry.attributes.position;
  const center = new THREE.Vector3();
  const point = new THREE.Vector3();

  for (let ring = 0; ring <= segments; ring++) {
    const progress = ring / segments;
    const radius = startRadius + (endRadius - startRadius) * progress;
    curve.getPointAt(progress, center);
    for (let side = 0; side <= TUBE_SIDES; side++) {
      const index = ring * (TUBE_SIDES + 1) + side;
      point.fromBufferAttribute(position, index).sub(center).multiplyScalar(radius).add(center);
      position.setXYZ(index, point.x, point.y, point.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Half of the beetle's shell. side is -1 for left and 1 for right.
function createShellHalf(side) {
  const start = side < 0 ? -Math.PI / 2 : Math.PI / 2;
  const geometry = new THREE.SphereGeometry(1, 40, 36, start, Math.PI, 0, Math.PI * 0.57);
  const { position, uv } = geometry.attributes;

  // Place the texture so the grooves run from head to tail.
  for (let i = 0; i < position.count; i++) {
    const angle = Math.atan2(position.getY(i), Math.abs(position.getX(i)));
    const across = Math.min(1, Math.max(0, angle / (Math.PI / 2)));
    uv.setXY(i, across, (position.getZ(i) + 1) / 2);
  }
  return geometry;
}

export const shellHalves = { '-1': createShellHalf(-1), 1: createShellHalf(1) };

function createLeg(side) {
  const mirror = (points) => points.map(([x, y, z]) => [x * side, y, z]);
  return [
    taperedTube(mirror([[0, 0, 0], [0.3, 0.24, 0], [0.62, 0.34, 0]]), 0.1, 0.085, 8),
    taperedTube(mirror([[0.6, 0.35, 0], [0.86, 0.08, 0], [1.08, -0.3, 0]]), 0.075, 0.05, 8),
    taperedTube(mirror([[1.07, -0.29, 0], [1.2, -0.47, 0], [1.48, -0.5, 0]]), 0.04, 0.018, 8),
  ];
}

export const legPieces = { '-1': createLeg(-1), 1: createLeg(1) };

function createWing() {
  const outline = new THREE.Shape();
  outline.moveTo(0, 0);
  outline.bezierCurveTo(0.7, 0.55, 1.9, 0.75, 2.5, 0.3);
  outline.bezierCurveTo(2.6, -0.2, 1.5, -0.75, 0, -0.12);

  const geometry = new THREE.ShapeGeometry(outline, 20);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / 2.6, position.getY(i) / 1.5 + 0.5);
  }
  return geometry.rotateX(-Math.PI / 2); // lay it flat
}

export const wing = createWing();

const jarOutline = [
  [1, 0], [1.03, 0.04], [1, 0.1], [1, 0.95], [0.93, 1.3], [0.72, 1.58], [0.4, 1.74], [0, 1.79],
];
export const jarGlass = new THREE.LatheGeometry(
  jarOutline.map(([x, y]) => new THREE.Vector2(x, y)),
  56
);
export const jarRim = new THREE.TorusGeometry(1.01, 0.03, 12, 64);
