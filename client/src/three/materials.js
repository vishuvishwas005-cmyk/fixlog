import * as THREE from 'three';
import { SEVERITIES } from '../utils/bugRules.js';

export const SEVERITY_COLORS = {
  Low: 0xff5a00,
  Medium: 0x0a3cff,
  High: 0xb800a8,
  Critical: 0xd8052f,
};

// Draws a small picture in memory and uses it as a surface texture.
function drawTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

// Long grooves with small pits, like a real beetle shell.
const grooves = drawTexture(512, 1024, (ctx) => {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 512, 1024);
  for (let line = 1; line < 9; line++) {
    const x = line * 57;
    ctx.fillStyle = '#777';
    ctx.fillRect(x - 3, 0, 7, 1024);
    ctx.fillStyle = '#222';
    for (let y = 8; y < 1024; y += 24) {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
});

const ladybirdSpots = drawTexture(512, 512, (ctx) => {
  ctx.fillStyle = '#ff5200';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#0c0808';
  const spots = [
    [250, 120, 62],
    [230, 330, 66],
    [420, 225, 48],
    [505, 440, 58],
  ];
  for (const [x, y, radius] of spots) {
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
  }
});
ladybirdSpots.colorSpace = THREE.SRGBColorSpace;

const wingVeins = drawTexture(512, 256, (ctx) => {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#5a3a6a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.quadraticCurveTo(220, 20 + i * 27, 512, i * 32);
    ctx.stroke();
  }
});

// Metal-like surface with a clear coat, like car paint.
function shiny(options) {
  return new THREE.MeshPhysicalMaterial({
    metalness: 0.72,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.25,
    side: THREE.DoubleSide,
    ...options,
  });
}

export const darkMaterial = shiny({ color: 0x120c16, metalness: 0.55, roughness: 0.28 });
export const eyeMaterial = shiny({ color: 0x000000, metalness: 0.1, roughness: 0.02 });

function createShell(severity) {
  if (severity === 'Low') return shiny({ map: ladybirdSpots, metalness: 0.12, roughness: 0.16 });
  return shiny({
    color: SEVERITY_COLORS[severity],
    bumpMap: grooves,
    bumpScale: 2.2,
    iridescence: severity === 'Critical' ? 0.12 : 0.3,
    iridescenceIOR: 1.9,
    iridescenceThicknessRange: [260, 260],
  });
}

function createPlate(severity) {
  if (severity === 'Low') return darkMaterial;
  return shiny({
    color: SEVERITY_COLORS[severity],
    iridescence: 0.3,
    iridescenceIOR: 1.9,
    iridescenceThicknessRange: [330, 330],
  });
}

export const shellMaterials = Object.fromEntries(SEVERITIES.map((s) => [s, createShell(s)]));
export const plateMaterials = Object.fromEntries(SEVERITIES.map((s) => [s, createPlate(s)]));

export const wingMaterial = new THREE.MeshPhysicalMaterial({
  map: wingVeins,
  transparent: true,
  opacity: 0.5,
  roughness: 0.15,
  iridescence: 1,
  iridescenceIOR: 1.6,
  side: THREE.DoubleSide,
  depthWrite: false,
});

export const glassMaterial = new THREE.MeshPhysicalMaterial({
  transparent: true,
  opacity: 0.27,
  roughness: 0.03,
  clearcoat: 1,
  envMapIntensity: 2.4,
  side: THREE.DoubleSide,
  depthWrite: false,
});

export const rimMaterial = new THREE.MeshPhysicalMaterial({ metalness: 0.3, roughness: 0.1 });
