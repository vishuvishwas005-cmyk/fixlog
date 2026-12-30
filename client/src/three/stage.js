import * as THREE from 'three';
import { createInsects } from './insects.js';
import { addLights } from './lights.js';
import { clamp, ease, mix } from './math.js';
import { takePictures } from './pictures.js';

const LIME = new THREE.Color('#d4f23f');
const LILAC = new THREE.Color('#b8a0ff');
const PHONE_WIDTH = 760;

// Draws the 3D beetles behind the page. The scroll position moves the camera.
export function createStage({ canvas, labels, tip, onHover, onPick }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const ground = addLights(scene, renderer);

  ground.visible = false;
  const pictures = takePictures(renderer, scene);
  ground.visible = true;

  const insects = createInsects(scene, calm);
  const floorSection = document.getElementById('open-bugs');
  const pageBackground = document.documentElement.style;

  let width = 1;
  let height = 1;
  let tall = 1; // more than 1 on narrow screens, so the camera moves back
  let scroll = window.scrollY;
  let toFloor = 0;
  let age = 0;
  let lastTime = 0;
  let frameId = 0;
  let paused = false;
  let highlightedId = null;
  let hoveredId = null;

  const mouse = { x: 0, y: 0, smoothX: 0, smoothY: 0, overFloor: false, clientX: 0, clientY: 0 };
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const point = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const above = new THREE.Vector3();
  const background = new THREE.Color();

  function handleResize() {
    width = document.documentElement.clientWidth;
    height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    tall = Math.max(1, 1.45 / camera.aspect);
    insects.setRoom({
      x: Math.min(8.2, 5.2 * camera.aspect * Math.sqrt(tall)),
      z: 2.1 * tall,
    });
  }

  const isFloor = (target) => !target.closest?.('button, a, header, main, dialog, .floor-info');

  function handlePointerMove(event) {
    mouse.x = (event.clientX / width) * 2 - 1;
    mouse.y = (event.clientY / height) * 2 - 1;
    mouse.clientX = event.clientX;
    mouse.clientY = event.clientY;
    mouse.overFloor = isFloor(event.target);
  }

  function handleClick(event) {
    if (!isFloor(event.target)) return;
    const insect = findInsectAt(event.clientX, event.clientY);
    if (insect) onPick(insect.bug._id);
  }

  // Finds the insect closest to a point on the screen.
  function findInsectAt(clientX, clientY) {
    if (toFloor < 0.95 || paused) return null;
    pointer.set((clientX / width) * 2 - 1, 1 - (clientY / height) * 2);
    raycaster.setFromCamera(pointer, camera);
    let closest = null;
    let closestDistance = Infinity;
    for (const insect of insects.getAll()) {
      const distance = raycaster.ray.distanceToPoint(point.set(insect.x, 0.4, insect.z));
      if (distance < insect.radius * 0.85 && distance < closestDistance) {
        closest = insect;
        closestDistance = distance;
      }
    }
    return closest;
  }

  // Three camera places: close, circling around, and high above the floor.
  function moveCamera(apart, circle) {
    const intro = calm ? 1 : 1 - (1 - clamp(age / 2.4)) ** 4;
    const angle = mix(0.1, -1.35, ease(circle)) + mouse.smoothX * 0.16;
    const back = tall ** 0.72;
    const distance = mix(mix(3.6, 9.3, intro) * back, 10.6 * back, apart);

    camera.position.set(
      Math.sin(angle) * distance,
      mix(1.7, 4.1, apart) - mouse.smoothY * 0.5,
      Math.cos(angle) * distance
    );
    above.set(mouse.smoothX * 0.8, 18 * tall ** 0.55, 6.5 * tall ** 0.55);
    camera.position.lerp(above, toFloor);

    const isPhone = width < PHONE_WIDTH;
    lookAt.set(isPhone ? 0 : -0.75 * (1 - apart), mix(1.8, isPhone ? 0.2 : 1.2, apart), 0.1);
    lookAt.lerp(above.set(0, 0, 0.35), toFloor);
    camera.lookAt(lookAt);
    camera.updateMatrixWorld();
  }

  // Each label sits on the right, with a line to its part of the beetle.
  function placeLabels(apart) {
    const opacity = clamp((apart - 0.8) * 5);
    const parts = insects.getLeaderParts();
    let nextY = 0;
    for (const label of labels) {
      label.style.opacity = opacity;
      if (opacity === 0) continue;
      const { part } = label.dataset;
      parts[part].getWorldPosition(point);
      point.y += part === 'shell' ? 0.5 : 0.1;
      point.project(camera);
      const x = ((point.x + 1) / 2) * width;
      const y = clamp(((1 - point.y) / 2) * height - 12, 80, height - 90);
      nextY = Math.max(nextY + 56, y);
      const line = Math.max(20, width * 0.95 - 212 - x);
      label.style.setProperty('--line', `${line}px`);
      label.style.transform = `translate(${x}px, ${nextY}px)`;
    }
  }

  function placeTip() {
    const insect = insects.getAll().find((item) => item.bug._id === highlightedId);
    const visible = Boolean(insect) && toFloor > 0.9 && !paused;
    tip.style.opacity = visible ? 1 : 0;
    if (!visible) return;
    const { title, owner, status } = insect.bug;
    tip.textContent = `${title} (${owner}, ${status})`;
    point.set(insect.x, 1.1, insect.z - insect.radius).project(camera);
    const x = ((point.x + 1) / 2) * width - tip.offsetWidth / 2;
    const y = ((1 - point.y) / 2) * height - 50;
    tip.style.transform = `translate(${clamp(x, 8, width - tip.offsetWidth - 8)}px, ${clamp(y, 70, height)}px)`;
  }

  function updateHover() {
    const insect = mouse.overFloor ? findInsectAt(mouse.clientX, mouse.clientY) : null;
    const id = insect?.bug._id ?? null;
    if (id === hoveredId) return;
    hoveredId = id;
    document.body.style.cursor = id ? 'pointer' : '';
    onHover(id);
  }

  function drawFrame(now) {
    frameId = requestAnimationFrame(drawFrame);
    const time = now / 1000;
    const seconds = Math.min(0.05, time - lastTime);
    lastTime = time;
    age += seconds;
    scroll = calm ? window.scrollY : mix(scroll, window.scrollY, 1 - Math.exp(-seconds * 7));

    // Nothing to draw while the white page covers the scene.
    const floorTop = floorSection.offsetTop;
    const end = floorTop + floorSection.offsetHeight;
    if (window.scrollY > end + 40 && scroll > end) {
      tip.style.opacity = 0;
      return;
    }

    mouse.smoothX = mix(mouse.smoothX, calm ? 0 : mouse.x, 0.06);
    mouse.smoothY = mix(mouse.smoothY, calm ? 0 : mouse.y, 0.06);

    toFloor = ease((scroll - (floorTop - height * 1.05)) / (height * 0.95));
    const opening = ease((scroll - height * 0.45) / (height * 0.95));
    const closing = ease((scroll - (floorTop - height * 1.5)) / (height * 0.7));
    const apart = opening * (1 - closing);
    const circle = clamp((scroll - height * 0.5) / (floorTop - height * 1.4));

    const lilac = ease((scroll - height * 0.45) / (height * 0.7)) * (1 - toFloor);
    background.copy(LIME).lerp(LILAC, lilac);
    pageBackground.background = `#${background.getHexString()}`;

    moveCamera(apart, circle);
    insects.update({ seconds, time, toFloor, apart, highlightedId });
    scene.updateMatrixWorld();
    placeLabels(apart);
    updateHover();
    placeTip();
    renderer.render(scene, camera);
  }

  handleResize();
  window.addEventListener('resize', handleResize);
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('click', handleClick);

  return {
    pictures,
    setBugs(bugs, flyingId) {
      insects.setBugs(bugs, flyingId);
      // Start drawing once there is something to draw.
      if (frameId === 0) frameId = requestAnimationFrame(drawFrame);
    },
    setHighlight(id) {
      highlightedId = id;
    },
    setPaused(value) {
      paused = value;
    },
    dispose() {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('click', handleClick);
      document.body.style.cursor = '';
      pageBackground.background = '';
      renderer.dispose();
    },
  };
}
