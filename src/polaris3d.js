// P da Polaris em 3D (Three.js).
// Formas tiradas do Logo.jpeg: arco do P, haste, anel com o ponto e a estrela no encontro.
// A posição/escala/rotação vem de `pose`, que as cenas de rolagem animam.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const S = 4; // tamanho do logo em unidades da cena
const P = (u, v) => new THREE.Vector2((u - 0.5) * S, -(v - 0.5) * S);

function bowlShape() {
  const s = new THREE.Shape();
  const c = P(0.555, 0.44);
  const ro = 0.157 * S, ri = 0.095 * S;
  s.moveTo(P(0.33, 0.283).x, P(0.33, 0.283).y);
  s.lineTo(c.x, c.y + ro);
  s.absarc(c.x, c.y, ro, Math.PI / 2, -Math.PI / 2, true);
  s.lineTo(P(0.53, 0.597).x, P(0.53, 0.597).y);
  s.lineTo(P(0.53, 0.535).x, P(0.53, 0.535).y);
  s.lineTo(c.x, c.y - ri);
  s.absarc(c.x, c.y, ri, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(P(0.39, 0.345).x, P(0.39, 0.345).y);
  s.closePath();
  return s;
}

function stemShape() {
  const s = new THREE.Shape();
  const pts = [P(0.375, 0.503), P(0.46, 0.503), P(0.46, 0.745), P(0.375, 0.81)];
  s.moveTo(pts[0].x, pts[0].y);
  pts.slice(1).forEach((p) => s.lineTo(p.x, p.y));
  s.closePath();
  return s;
}

// degradê do logo: ciano em cima, índigo embaixo
function paintGradient(geo) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color('#5fc4ff');
  const mid = new THREE.Color('#3f6df2');
  const bot = new THREE.Color('#3a25c9');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - min.y) / (max.y - min.y || 1);
    const tx = (pos.getX(i) + S / 2) / S;
    const k = Math.min(1, Math.max(0, t * 0.85 + (1 - tx) * 0.15));
    if (k > 0.5) c.copy(mid).lerp(top, (k - 0.5) * 2);
    else c.copy(bot).lerp(mid, k * 2);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function flareTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.08, 'rgba(220,236,255,0.9)');
  r.addColorStop(0.25, 'rgba(110,170,255,0.25)');
  r.addColorStop(1, 'rgba(60,90,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'lighter';
  const ray = (w, h, a) => {
    const lg = g.createLinearGradient(128 - w / 2, 0, 128 + w / 2, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.5, `rgba(255,255,255,${a})`);
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg;
    g.fillRect(128 - w / 2, 128 - h / 2, w, h);
  };
  ray(256, 4, 0.95);
  g.save(); g.translate(128, 128); g.rotate(Math.PI / 2); g.translate(-128, -128); ray(256, 4, 0.95); g.restore();
  g.save(); g.translate(128, 128); g.rotate(Math.PI / 4); g.translate(-128, -128); ray(110, 2, 0.5); g.restore();
  g.save(); g.translate(128, 128); g.rotate(-Math.PI / 4); g.translate(-128, -128); ray(110, 2, 0.5); g.restore();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createPolaris3D(canvas, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // luzes nas cores da marca
  scene.add(new THREE.AmbientLight('#8fb4ff', 0.25));
  const key = new THREE.DirectionalLight('#ffffff', 1.5);
  key.position.set(3, 5, 6);
  scene.add(key);
  const rimA = new THREE.PointLight('#7ec8ff', 30, 20);
  rimA.position.set(-4, 3, 2);
  scene.add(rimA);
  const rimB = new THREE.PointLight('#6b4dff', 30, 20);
  rimB.position.set(4, -3, 1);
  scene.add(rimB);

  const root = new THREE.Group(); // posição/escala por rolagem
  const spin = new THREE.Group(); // rotação (mouse + rolagem)
  root.add(spin);
  scene.add(root);

  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    metalness: 0.15,
    roughness: 0.22,
    clearcoat: 0.8,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.55,
  });
  const extrude = { depth: 0.36, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4, curveSegments: 48 };
  const logo = new THREE.Group();
  [bowlShape(), stemShape()].forEach((shape) => {
    const geo = new THREE.ExtrudeGeometry(shape, extrude);
    geo.translate(0, 0, -extrude.depth / 2);
    paintGradient(geo);
    logo.add(new THREE.Mesh(geo, mat));
  });

  // anel aberto e o ponto
  const ringC = P(0.505, 0.49);
  const ringMat = new THREE.MeshStandardMaterial({ color: '#7ea8f7', emissive: '#4f7ef7', emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.3 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31 * S, 0.014, 12, 220, Math.PI * 1.72), ringMat);
  ring.position.set(ringC.x, ringC.y, -0.05);
  ring.rotation.z = (-205 * Math.PI) / 180;
  logo.add(ring);
  const dotP = P(0.272, 0.302);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 24), ringMat);
  dot.position.set(dotP.x, dotP.y, 0);
  logo.add(dot);

  // estrela
  const starP = P(0.503, 0.485);
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  flare.position.set(starP.x, starP.y, 0.32);
  flare.scale.setScalar(2.4);
  logo.add(flare);
  const starLight = new THREE.PointLight('#cfe6ff', 8, 4);
  starLight.position.copy(flare.position);
  logo.add(starLight);

  logo.position.set(-0.02 * S, 0.02 * S, 0);
  spin.add(logo);

  // estado público
  const pose = { x: 0, y: 0, scale: 1, rotY: 0, rotX: 0, rotZ: 0, opacity: 1 };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
  });

  let w = 0, h = 0, unit = 1;
  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // unidades visíveis na largura no plano z=0, para posicionar em "vw"
    const visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    unit = (visH * camera.aspect) / 100; // 1 vw em unidades da cena
    root.userData.vh = visH / 100;
  }
  window.addEventListener('resize', resize);
  resize();

  const clock = new THREE.Timer();
  let running = true;
  function frame() {
    if (!running) return;
    clock.update();
    const t = clock.getElapsed();
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    // tamanho base: o logo ocupa ~38% da altura da tela (menos em telas estreitas)
    const base = Math.min(root.userData.vh * 62, unit * 82) / S;
    root.position.set(pose.x * unit, -pose.y * root.userData.vh + (reduced ? 0 : Math.sin(t * 0.9) * 0.08), 0);
    root.scale.setScalar(base * pose.scale);
    spin.rotation.y = pose.rotY + (reduced ? 0 : mouse.x * 0.55 + Math.sin(t * 0.5) * 0.08);
    spin.rotation.x = pose.rotX + (reduced ? 0 : mouse.y * 0.35);
    spin.rotation.z = pose.rotZ;
    flare.material.opacity = pose.opacity * (0.85 + Math.sin(t * 2.4) * 0.15);
    flare.material.rotation = t * 0.15;
    mat.opacity = ringMat.opacity = pose.opacity;
    mat.transparent = ringMat.transparent = pose.opacity < 1;
    root.visible = pose.opacity > 0.01 && pose.scale > 0.01;

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();

  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) frame();
  });

  return { pose };
}
