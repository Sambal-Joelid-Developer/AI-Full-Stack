import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MASCOT_FRAMES, stageBounds } from "../components/mascot/framing";
import { createMascot } from "./mascotModel";
import { clamp } from "./utils";

// Panggung untuk satu maskot: renderer transparan, kamera, lampu, dan bayangan bulat di bawah kaki.
// framing "full" dan "peek" dijelaskan di framing.js; "stage" = kanvas layar penuh untuk animasi pembuka.

const FOV = 20;

function createBlobShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 10, 64, 64, 64);
  gradient.addColorStop(0, "rgba(40, 30, 12, 0.36)");
  gradient.addColorStop(1, "rgba(40, 30, 12, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.9),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.004, 0.02);
  mesh.renderOrder = -1;
  return mesh;
}

export function createMascotScene(container, { framing = "full", reducedMotion = false, stageHeight = 0.34 } = {}) {
  const motion = !reducedMotion;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.localClippingEnabled = framing === "peek";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  scene.environment = environment;
  scene.environmentIntensity = 0.45;

  const keyLight = new THREE.DirectionalLight("#fff1dc", 2.1);
  keyLight.position.set(-2.5, 4, 4.2);
  const rimLight = new THREE.DirectionalLight("#ffe0b0", 1.3);
  rimLight.position.set(3, 2.5, -3);
  const fillLight = new THREE.HemisphereLight("#fff8ec", "#cfc7a8", 0.55);
  scene.add(keyLight, rimLight, fillLight);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  const mascot = createMascot();
  scene.add(mascot.group);

  const shadow = createBlobShadow();
  shadow.visible = framing !== "peek";
  scene.add(shadow);
  // bayangan dimatikan pelan-pelan saat maskot dipindah lewat udara dari luar (lihat setShadow)
  let shadowTarget = 1;
  let shadowLevel = 1;

  if (framing === "peek") {
    // Badan di bawah garis tepi disembunyikan, tangan tetap terlihat memegang tepi
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -MASCOT_FRAMES.peek.edge);
    mascot.clippable.forEach((material) => {
      material.clippingPlanes = [plane];
    });
  }

  const frameCallbacks = new Set();
  const view = { width: 1, height: 1, top: 0, bottom: 0 };
  let running = false;
  let frame = 0;
  let lastTime = null;
  let needsRender = true;

  const fitCamera = () => {
    const { minY, maxY } = framing === "stage" ? stageBounds(stageHeight) : MASCOT_FRAMES[framing];
    const height = maxY - minY;
    const distance = height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.set(0, (minY + maxY) / 2, distance);
    camera.lookAt(0, (minY + maxY) / 2, 0);
    view.bottom = minY;
    view.top = maxY;
  };

  const render = () => {
    renderer.render(scene, camera);
  };

  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const seconds = now / 1000;
    const dt = lastTime === null ? 0 : Math.min(seconds - lastTime, 0.1);
    lastTime = seconds;
    if (!motion && !needsRender) return;
    needsRender = false;

    frameCallbacks.forEach((callback) => callback(dt));
    if (motion) mascot.update(dt);
    const lift = mascot.hopHeight;
    shadowLevel += (shadowTarget - shadowLevel) * (motion ? 1 - Math.exp(-dt * 14) : 1);
    shadow.scale.setScalar(clamp(1 - lift * 0.25, 0.4, 1));
    shadow.material.opacity = clamp(1 - lift * 0.45, 0, 1) * shadowLevel;
    render();
  };

  const start = () => {
    if (running) return;
    running = true;
    lastTime = null;
    needsRender = true;
    frame = requestAnimationFrame(tick);
  };

  const stop = () => {
    running = false;
    cancelAnimationFrame(frame);
  };

  const resize = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    view.width = width;
    view.height = height;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    fitCamera();
    camera.updateProjectionMatrix();
    needsRender = true;
  };

  // Tanpa animasi: langsung ke pose akhir lalu gambar sekali
  const refresh = () => {
    if (motion) return;
    mascot.settle();
    needsRender = true;
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();
  if (!motion) mascot.settle();

  const visibilityObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) start();
    else stop();
  });
  visibilityObserver.observe(container);

  return {
    canvas: renderer.domElement,
    get busy() {
      return mascot.busy;
    },
    setPose(name) {
      mascot.setPose(name);
      refresh();
    },
    setMood(name) {
      mascot.setMood(name);
      refresh();
    },
    setSpice(level) {
      mascot.setSpice(level);
      refresh();
    },
    play(name, options) {
      if (!motion) {
        options?.onDone?.();
        options?.onExit?.();
        return;
      }
      mascot.play(name, options);
    },
    stop() {
      mascot.stop();
    },
    setMotion(vx, vy) {
      mascot.setMotion(vx, vy);
    },
    setShadow(visible) {
      shadowTarget = visible ? 1 : 0;
      needsRender = true;
    },
    setLook(x, y) {
      if (!motion) return;
      mascot.setLook(x, y);
    },
    // Lirik ke titik di layar (clientX/clientY). Sudut dihitung seolah penonton ~65 cm dari layar.
    lookAtClient(clientX, clientY) {
      if (!motion) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const faceY = rect.top + rect.height * (1 - (mascot.eyeHeight - view.bottom) / (view.top - view.bottom));
      const faceX = rect.left + rect.width / 2;
      const x = Math.atan2(clientX - faceX, 650) / 0.75;
      const y = Math.atan2(faceY - clientY, 650) / 0.6;
      mascot.setLook(clamp(x, -1, 1), clamp(y, -1, 1));
    },
    clearLook() {
      mascot.setLook(null);
    },
    onFrame(callback) {
      frameCallbacks.add(callback);
      return () => frameCallbacks.delete(callback);
    },
    invalidate() {
      needsRender = true;
    },
    dispose() {
      stop();
      frameCallbacks.clear();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      mascot.dispose();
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
