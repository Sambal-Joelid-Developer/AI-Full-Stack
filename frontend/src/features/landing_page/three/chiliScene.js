import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createChili } from "./chiliModel";

// Scene cabai 3D di lingkaran hero landing page.
// - Muncul sekali dengan putaran saat pertama terlihat.
// - Melayang pelan dan sedikit menoleh mengikuti kursor.
// - Bisa digeser kiri/kanan untuk memutar, lalu kembali ke posisi awal.
// - Berhenti render saat tidak terlihat; prefers-reduced-motion mematikan animasi otomatis.

const INTRO_DURATION = 1.6;
const FULL_TURN = Math.PI * 2;
const CHILI_Y = 0.3;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

// Bayangan elips di bawah cabai, sama seperti elips pada ilustrasi SVG
function createShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(120, 104, 64, 0.5)");
  gradient.addColorStop(1, "rgba(120, 104, 64, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.36),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
  shadow.position.set(0, -1.2, -0.6);
  return shadow;
}

export function createChiliScene(container, { reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  scene.environment = environment;
  scene.environmentIntensity = 0.8;

  // Cahaya utama dari kiri atas, searah kilau pada ilustrasi SVG
  const keyLight = new THREE.DirectionalLight("#fff4e0", 2.4);
  keyLight.position.set(-3, 4, 5);
  const fillLight = new THREE.DirectionalLight("#fff0d6", 0.7);
  fillLight.position.set(4, -1, 3);
  const rimLight = new THREE.DirectionalLight("#ffffff", 1.2);
  rimLight.position.set(2, 3, -4);
  scene.add(keyLight, fillLight, rimLight);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 8.2);

  const chili = createChili();
  // Miring 8 derajat seperti ilustrasi aslinya
  chili.group.rotation.z = -0.14;
  const pivot = new THREE.Group();
  pivot.add(chili.group);
  scene.add(pivot);

  const shadow = createShadow();
  scene.add(shadow);

  const state = {
    running: false,
    frame: 0,
    lastTime: null,
    introStart: null,
    pointerX: 0,
    pointerY: 0,
    tiltX: 0,
    tiltY: 0,
    spin: 0,
    spinVelocity: 0,
    dragging: false,
    lastPointerX: 0,
    needsRender: true,
  };

  const tick = (now) => {
    state.frame = requestAnimationFrame(tick);
    const time = now / 1000;
    const delta = state.lastTime === null ? 0 : Math.min(time - state.lastTime, 0.05);
    state.lastTime = time;
    const frames = delta * 60;

    // Putaran saat digeser: ada sisa dorongan, lalu pelan-pelan kembali ke posisi awal
    if (!state.dragging) {
      if (Math.abs(state.spinVelocity) > 0.002) {
        state.spin += state.spinVelocity * frames;
        state.spinVelocity *= 0.93 ** frames;
      } else {
        state.spinVelocity = 0;
        const target = Math.round(state.spin / FULL_TURN) * FULL_TURN;
        state.spin += (target - state.spin) * (1 - 0.9 ** frames);
        if (Math.abs(target - state.spin) < 0.0005) state.spin = target;
      }
    }

    const settled = !state.dragging && state.spinVelocity === 0 && state.spin % FULL_TURN === 0;
    if (reducedMotion && settled && !state.needsRender) return;
    state.needsRender = false;

    let introTurn = 0;
    let introScale = 1;
    let idle = 0;
    if (!reducedMotion) {
      if (state.introStart === null) state.introStart = time;
      const progress = clamp((time - state.introStart) / INTRO_DURATION, 0, 1);
      introTurn = (1 - easeOutCubic(progress)) * -Math.PI * 1.25;
      introScale = 0.75 + 0.25 * easeOutBack(progress);
      idle = 1;

      const follow = 1 - 0.92 ** frames;
      state.tiltY += (state.pointerX * 0.4 - state.tiltY) * follow;
      state.tiltX += (state.pointerY * 0.25 - state.tiltX) * follow;
    }

    const float = Math.sin(time * 1.2) * 0.08 * idle;
    pivot.position.y = CHILI_Y + float;
    pivot.rotation.y = introTurn + state.spin + state.tiltY + Math.sin(time * 0.6) * 0.3 * idle;
    pivot.rotation.x = state.tiltX + Math.sin(time * 0.8) * 0.05 * idle;
    pivot.rotation.z = Math.sin(time * 0.9) * 0.04 * idle;
    pivot.scale.setScalar(introScale);

    // Bayangan mengecil & memudar saat cabai naik, supaya terasa melayang
    const shadowScale = (1 - float * 1.2) * introScale;
    shadow.scale.set(shadowScale, shadowScale, 1);
    shadow.material.opacity = 1 - float * 2.5;

    renderer.render(scene, camera);
  };

  const start = () => {
    if (state.running) return;
    state.running = true;
    state.lastTime = null;
    state.needsRender = true;
    state.frame = requestAnimationFrame(tick);
  };

  const stop = () => {
    state.running = false;
    cancelAnimationFrame(state.frame);
  };

  const resize = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    state.needsRender = true;
  };

  // Posisi kursor dihitung dari tengah cabai, dinormalkan dengan ukuran layar
  const handleWindowPointerMove = (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = container.getBoundingClientRect();
    state.pointerX = clamp((event.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 2), -1, 1);
    state.pointerY = clamp((event.clientY - (rect.top + rect.height / 2)) / (window.innerHeight / 2), -1, 1);
  };

  const resetPointer = () => {
    state.pointerX = 0;
    state.pointerY = 0;
  };

  const handlePointerDown = (event) => {
    state.dragging = true;
    state.lastPointerX = event.clientX;
    state.spinVelocity = 0;
    container.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (!state.dragging) return;
    const step = (event.clientX - state.lastPointerX) * 0.012;
    state.lastPointerX = event.clientX;
    state.spin += step;
    state.spinVelocity = step;
    state.needsRender = true;
  };

  const handlePointerUp = (event) => {
    state.dragging = false;
    if (container.hasPointerCapture(event.pointerId)) container.releasePointerCapture(event.pointerId);
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  const visibilityObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) start();
    else stop();
  });
  visibilityObserver.observe(container);

  window.addEventListener("pointermove", handleWindowPointerMove);
  document.documentElement.addEventListener("pointerleave", resetPointer);
  container.addEventListener("pointerdown", handlePointerDown);
  container.addEventListener("pointermove", handlePointerMove);
  container.addEventListener("pointerup", handlePointerUp);
  container.addEventListener("pointercancel", handlePointerUp);

  return {
    dispose() {
      stop();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      window.removeEventListener("pointermove", handleWindowPointerMove);
      document.documentElement.removeEventListener("pointerleave", resetPointer);
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerup", handlePointerUp);
      container.removeEventListener("pointercancel", handlePointerUp);

      chili.dispose();
      shadow.geometry.dispose();
      shadow.material.map.dispose();
      shadow.material.dispose();
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
