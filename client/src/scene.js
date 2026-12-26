// Draws the 3D warehouse with Three.js.
// Each rack holds one medicine, and each box on it stands for 10 packs.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { boxesFor, isLow } from './stock.js';

const COLOURS = ['#1f8a70', '#e07a3f', '#3b6fc4', '#8a5bb0', '#d1495b', '#c99a1c']; // one for each medicine
const HOME = { position: new THREE.Vector3(7.5, 9, 14), target: new THREE.Vector3(-0.3, 0.9, 0.4) };
const VAN_PARKED = -3;

const material = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.75 });

// Makes one block and adds it to a group.
function block(group, [width, height, depth], [x, y, z], surface) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), surface);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

// A flat picture drawn on a canvas: used for box labels, rack signs and the van.
function picture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function boxLabel(colour) {
  return picture(128, 128, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = colour;
    ctx.fillRect(0, 84, 128, 44);
    ctx.fillRect(56, 16, 16, 52); // the medical cross
    ctx.fillRect(38, 34, 52, 16);
  });
}

function signPicture(medicine) {
  return picture(640, 128, (ctx) => {
    ctx.fillStyle = isLow(medicine) ? '#b3261e' : '#17323a';
    ctx.fillRect(0, 0, 640, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = "600 52px 'Figtree Variable', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(medicine.name, 320, 66);
  });
}

function makeRack(index) {
  const rack = new THREE.Group();
  const steel = material('#45606b');
  for (const x of [-1.35, 1.35]) for (const z of [-0.42, 0.42]) block(rack, [0.09, 2.6, 0.09], [x, 1.3, z], steel);
  for (const y of [0.25, 1.05, 1.85]) block(rack, [2.8, 0.08, 0.95], [0, y, 0], steel);

  // 24 boxes: three shelves with eight boxes on each.
  const surface = new THREE.MeshStandardMaterial({ map: boxLabel(COLOURS[index]), roughness: 0.7 });
  const boxes = [];
  for (let i = 0; i < 24; i++) {
    const shelf = Math.floor(i / 8);
    const column = i % 4;
    const row = Math.floor((i % 8) / 4); // 0 = back, 1 = front
    boxes.push(block(rack, [0.56, 0.5, 0.4], [-0.97 + column * 0.65, 0.54 + shelf * 0.8, -0.22 + row * 0.44], surface));
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.54), new THREE.MeshBasicMaterial());
  sign.position.set(0, 2.85, 0.45);
  rack.add(sign);
  rack.position.set((index % 3) * 3.7 - 3.7, 0, index < 3 ? -3 : 1.6);
  return { rack, boxes, sign };
}

function makeVan() {
  const van = new THREE.Group();
  const white = material('#ffffff');
  block(van, [2.5, 1.35, 1.25], [-0.35, 1.05, 0], white);
  block(van, [0.95, 0.95, 1.2], [1.35, 0.85, 0], white);
  block(van, [0.5, 0.42, 1.22], [1.45, 1.05, 0], material('#29434d'));
  block(van, [2.52, 0.2, 1.27], [-0.35, 0.75, 0], material('#1f8a70'));
  for (const x of [-1, 1.2]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.32, 24), material('#1c2529'));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.32, 0);
    van.add(wheel);
  }
  van.position.set(VAN_PARKED, 0, 5.4);
  return van;
}

export function createScene(container, onSelect) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  container.append(renderer.domElement);
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '3D view of the warehouse');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d5e3e6');
  scene.fog = new THREE.Fog('#d5e3e6', 24, 46); // hides the edges of the floor
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.copy(HOME.position);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(HOME.target);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.maxPolarAngle = 1.45; // stops the camera going under the floor
  controls.minDistance = 4;
  controls.maxDistance = 30;

  // Lights
  const lamp = new THREE.DirectionalLight('#fff8ee', 2.1);
  lamp.position.set(6, 13, 9);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  Object.assign(lamp.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11 });
  lamp.shadow.bias = -0.0005;
  lamp.shadow.normalBias = 0.03;
  scene.add(lamp, new THREE.HemisphereLight('#ffffff', '#9fb4b8', 1.35));

  // Floor, walls, road, racks and van
  block(scene, [15, 4.6, 0.2], [0, 2.3, -4.6], material('#b4cdd0'));
  block(scene, [0.2, 4.6, 8.4], [-7.4, 2.3, -0.5], material('#a3c0c4'));
  block(scene, [14.8, 0.02, 8.2], [0, 0.01, -0.5], material('#a9bcc0')); // inside floor
  block(scene, [90, 0.1, 90], [0, -0.05, 0], material('#c4d3d6'));
  block(scene, [90, 0.02, 2.6], [0, 0.01, 5.4], material('#6b7f86'));
  for (let x = -40; x <= 40; x += 2) block(scene, [0.9, 0.02, 0.09], [x, 0.03, 6.45], material('#ffffff'));
  const racks = COLOURS.map((colour, index) => makeRack(index));
  racks.forEach(({ rack }) => scene.add(rack));
  const van = makeVan();
  scene.add(van);

  // Shows the right number of boxes on each rack.
  let medicines = [];
  function showStock(newMedicines) {
    medicines = newMedicines;
    racks.forEach(({ boxes, sign }, index) => {
      const medicine = medicines[index];
      const count = medicine ? boxesFor(medicine.stock) : 0;
      boxes.forEach((box, i) => { box.visible = i < count; });
      sign.visible = Boolean(medicine);
      if (medicine) {
        sign.material.map?.dispose();
        sign.material.map = signPicture(medicine);
        sign.material.needsUpdate = true;
      }
    });
  }

  // Moves the camera to one rack, or back to the full view.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let flight = null;
  function focus(id) {
    const chosen = racks[medicines.findIndex((medicine) => medicine.id === id)];
    if (!chosen) {
      const zoom = camera.aspect < 1.2 ? 1.25 : 1;
      flight = { target: HOME.target, position: HOME.target.clone().lerp(HOME.position, zoom) };
      return;
    }
    const target = chosen.rack.position.clone().setY(1.5);
    flight = { target, position: target.clone().add(new THREE.Vector3(1.6, 2.3, 5.6)) };
  }

  // The van leaves on the right and comes back from the left.
  let vanDistance = 0;
  const TRIP = 60;
  function driveVan() {
    if (!calm) vanDistance = TRIP;
  }

  // A click (not a drag) on a rack selects it.
  const raycaster = new THREE.Raycaster();
  function rackAt(event) {
    const area = canvas.getBoundingClientRect();
    const point = new THREE.Vector2(((event.clientX - area.left) / area.width) * 2 - 1, 1 - ((event.clientY - area.top) / area.height) * 2);
    raycaster.setFromCamera(point, camera);
    const index = racks.findIndex(({ rack }) => rack === raycaster.intersectObjects(racks.map((r) => r.rack))[0]?.object.parent);
    return medicines[index];
  }
  let pressed = null;
  canvas.addEventListener('pointerdown', (event) => { pressed = event; });
  canvas.addEventListener('pointermove', (event) => { canvas.style.cursor = rackAt(event) ? 'pointer' : 'grab'; });
  canvas.addEventListener('pointerup', (event) => {
    const moved = !pressed || Math.hypot(event.clientX - pressed.clientX, event.clientY - pressed.clientY) > 5;
    const medicine = rackAt(event);
    if (!moved && medicine) onSelect(medicine.id);
    pressed = null;
  });
  controls.addEventListener('start', () => { flight = null; }); // the user takes control

  const resizer = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  });
  resizer.observe(container);

  // Draws the picture again and again, about 60 times a second.
  const timer = new THREE.Timer();
  renderer.setAnimationLoop((time) => {
    timer.update(time);
    const seconds = Math.min(timer.getDelta(), 0.1);
    if (flight) {
      const step = calm ? 1 : 1 - Math.exp(-seconds * 4);
      controls.target.lerp(flight.target, step);
      camera.position.lerp(flight.position, step);
      if (camera.position.distanceTo(flight.position) < 0.01) flight = null;
    }
    if (vanDistance > 0) {
      vanDistance = Math.max(0, vanDistance - seconds * 13);
      const travelled = TRIP - vanDistance;
      van.position.x = VAN_PARKED + (travelled < TRIP / 2 ? travelled : travelled - TRIP);
    }
    controls.update();
    renderer.render(scene, camera);
  });

  showStock([]);
  function dispose() {
    renderer.setAnimationLoop(null);
    resizer.disconnect();
    controls.dispose();
    renderer.dispose();
    canvas.remove();
  }
  return { showStock, focus, driveVan, dispose };
}
