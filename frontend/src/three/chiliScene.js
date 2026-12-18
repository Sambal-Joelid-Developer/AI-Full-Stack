import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CHILI_PRESETS, createChili } from "./chiliModel";
import { createCobek, createSambal, createSplash, createStoneMaterials, createUlekan, SAMBAL_LEVEL } from "./cobekModel";
import { clamp, easeInOutCubic, scrollProgress, seededRandom, stepSpring } from "./utils";

// Scene hero: cabai besar melayang di atas cobek berisi sambal.
// - Saat pertama terlihat, cabai meloncat keluar dari sambal ("balik lagi") lalu melayang.
// - Klik/tap/Enter: cabai ancang-ancang, menyelam ke sambal, sambal muncrat, ulekan mengulek,
//   lalu cabai meloncat keluar lagi sambil berputar.
// - Kursor masuk: cabai gemetar kepedasan. Digeser: seluruh cobek ikut berputar.
// - Halaman di-scroll: cobek pelan-pelan berputar dan kamera naik melihat ke dalam sambal.
// - Berhenti render saat tidak terlihat; prefers-reduced-motion mematikan semua animasi otomatis.

const HERO_SCALE = 0.66;
const HOVER_Y = 1.72;
const HOVER_TILT = -0.14;
const DIVE_TILT = 0.85;
const GRAVITY = 14;
const FULL_TURN = Math.PI * 2;
const GRIND_LIFT = 0.3;
const GRIND_RETURN = 0.35;
const GRIND_DURATION = 1.7;
// Saat hero di-scroll satu layar penuh: cobek berputar segini (radian), kamera naik & mendekat segini
const SCROLL_TURN = 1.1;
const SCROLL_RISE = 1.6;
const SCROLL_CLOSER = 0.8;
// titik pandang ikut turun sedikit supaya cobek tidak melorot menutupi tulisan di bawahnya
const SCROLL_LOOK_DOWN = 0.45;
const CAMERA_REST = new THREE.Vector3(0, 3.4, 7.6);
const CAMERA_TARGET = new THREE.Vector3(0, 0.64, 0);
const UP = new THREE.Vector3(0, 1, 0);

const ULEKAN_REST = {
  tip: new THREE.Vector3(0.4, SAMBAL_LEVEL + 0.02, 0.12),
  quaternion: new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(0.5, 0.74, -0.45).normalize()),
};

// Posisi ulekan saat mengulek: ujungnya berputar kecil di tengah sambal, gagang condong berlawanan arah
function grindPose(theta, press, target) {
  const tilt = 0.45;
  const azimuth = theta + Math.PI;
  target.tip.set(Math.cos(theta) * 0.13, SAMBAL_LEVEL + 0.03 - press, Math.sin(theta) * 0.13);
  target.quaternion.setFromUnitVectors(
    UP,
    new THREE.Vector3(Math.sin(tilt) * Math.cos(azimuth), Math.cos(tilt), Math.sin(tilt) * Math.sin(azimuth)),
  );
  return target;
}

// Bayangan lembut tepat di bawah cobek supaya terasa menapak di lantai
function createContactShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 20, 64, 64, 64);
  gradient.addColorStop(0, "rgba(70, 52, 24, 0.42)");
  gradient.addColorStop(1, "rgba(70, 52, 24, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.7),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.003;
  return mesh;
}

// held: cabai menunggu di dalam sambal sampai release() dipanggil (dipakai selama animasi pembuka)
export function createChiliScene(container, { reducedMotion = false, held = false } = {}) {
  const motion = !reducedMotion;
  const random = seededRandom(41);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  scene.environment = environment;
  scene.environmentIntensity = 0.5;

  // Cahaya utama dari kiri depan atas, bayangan jatuh ke kanan belakang
  const keyLight = new THREE.DirectionalLight("#fff3e0", 2.3);
  keyLight.position.set(-2.6, 5.2, 3.2);
  keyLight.target.position.set(0, 0.6, 0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  Object.assign(keyLight.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 14 });
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.radius = 4;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  const rimLight = new THREE.DirectionalLight("#ffe2b8", 1.1);
  rimLight.position.set(3, 2.6, -3.5);
  const fillLight = new THREE.HemisphereLight("#fff8ec", "#d9cfb3", 0.35);
  scene.add(keyLight, keyLight.target, rimLight, fillLight);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.copy(CAMERA_REST);
  camera.lookAt(CAMERA_TARGET);

  // Semua benda ada di "stage" supaya bisa diputar bersama saat digeser
  const stage = new THREE.Group();
  scene.add(stage);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9),
    new THREE.ShadowMaterial({ color: "#5c4a26", opacity: 0.24 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const contactShadow = createContactShadow();
  stage.add(ground, contactShadow);

  const stone = createStoneMaterials();
  const cobek = createCobek(stone);
  cobek.castShadow = true;
  cobek.receiveShadow = true;
  const ulekan = createUlekan(stone);
  ulekan.castShadow = true;
  ulekan.receiveShadow = true;
  const sambal = createSambal();
  sambal.surface.receiveShadow = true;
  const splash = createSplash();
  splash.mesh.castShadow = true;
  stage.add(cobek, ulekan, sambal.group, splash.mesh);

  // Cabai utama. Bagian yang masuk ke bawah permukaan sambal dipotong (clipping),
  // jadi kelihatan benar-benar tenggelam di dalam cobek.
  const hero = createChili(CHILI_PRESETS.hero);
  hero.group.scale.setScalar(HERO_SCALE);
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(SAMBAL_LEVEL + 0.012));
  hero.materials.forEach((material) => {
    material.clippingPlanes = [clipPlane];
    material.clipShadows = true;
  });
  const heroTilt = new THREE.Group();
  heroTilt.add(hero.group);
  const heroSpin = new THREE.Group();
  heroSpin.add(heroTilt);
  const heroRoot = new THREE.Group();
  heroRoot.add(heroSpin);
  heroRoot.traverse((child) => {
    if (child.isMesh) child.castShadow = true;
  });

  // Ukur cabai saat posisi menyelam (tegak, ujung di bawah) untuk menentukan kapan menyentuh sambal
  heroTilt.rotation.z = DIVE_TILT;
  heroRoot.updateWorldMatrix(false, true);
  const diveBox = new THREE.Box3().setFromObject(heroRoot);
  const diveBottom = diveBox.min.y;
  const diveTop = diveBox.max.y;
  const submergedY = SAMBAL_LEVEL - 0.06 - diveTop;
  heroTilt.rotation.z = HOVER_TILT;
  stage.add(heroRoot);

  // Dua cabai rawit rebahan di lantai, ikut terloncat saat sambal muncrat
  const rawits = [
    { preset: CHILI_PRESETS.rawitGreen, x: -1.18, z: 0.18, yaw: 0.9 },
    { preset: CHILI_PRESETS.rawitRed, x: 1.16, z: 0.42, yaw: -0.75 },
  ].map(({ preset, x, z, yaw }) => {
    const chili = createChili(preset);
    chili.group.rotation.x = -Math.PI / 2;
    chili.group.updateWorldMatrix(false, true);
    chili.group.position.y = -new THREE.Box3().setFromObject(chili.group).min.y;
    const holder = new THREE.Group();
    holder.add(chili.group);
    holder.position.set(x, 0, z);
    holder.rotation.y = yaw;
    holder.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    stage.add(holder);
    return { chili, holder, x, z, yaw, y: 0, vy: 0, delay: -1, impulse: 0, wobble: { value: 0, velocity: 0 } };
  });

  const heroState = {
    mode: motion ? "submerged" : "hover",
    modeTime: 0,
    wait: held ? Infinity : 0.45,
    y: { value: motion ? submergedY : HOVER_Y, velocity: 0 },
    tilt: { value: motion ? DIVE_TILT : HOVER_TILT, velocity: 0 },
    stretch: { value: 0, velocity: 0 },
    sway: { value: 0, velocity: 0 },
    splashed: false,
    exitSplashed: false,
    surfaced: false,
    flourishStart: null,
    shiver: 0,
  };
  const grind = { active: false, time: 0, swirlFrom: 0 };
  const grindStart = grindPose(0, 0, { tip: new THREE.Vector3(), quaternion: new THREE.Quaternion() });
  const grindCurrent = { tip: new THREE.Vector3(), quaternion: new THREE.Quaternion() };
  const view = {
    pointerX: 0,
    pointerY: 0,
    tiltX: 0,
    tiltY: 0,
    spin: 0,
    spinVelocity: 0,
    dragging: false,
    moved: false,
    downX: 0,
    downY: 0,
    lastPointerX: 0,
    scroll: 0,
  };
  // restTop = jarak kotak scene dari atas halaman; dirty = perlu baca ulang posisi kotak di frame berikutnya
  const scrollState = { target: 0, restTop: 0, dirty: true };
  const splashOrigin = new THREE.Vector3(0, SAMBAL_LEVEL + 0.03, 0);
  let clock = 0;
  let running = false;
  let frame = 0;
  let lastTime = null;
  let needsRender = true;

  const setMode = (mode) => {
    heroState.mode = mode;
    heroState.modeTime = 0;
  };

  const triggerSplash = (power) => {
    splash.burst(splashOrigin, Math.round(34 * power), power);
    sambal.addRipple(0, 0, 0.05 * power, clock);
    rawits.forEach((rawit) => {
      rawit.delay = 0.05 + Math.hypot(rawit.x, rawit.z) * 0.06;
      rawit.impulse = 1.6 * power;
    });
  };

  const startGrind = () => {
    grind.active = true;
    grind.time = 0;
    grind.swirlFrom = sambal.swirl;
  };

  const ulek = () => {
    if (!motion || heroState.mode !== "hover") return;
    heroState.splashed = false;
    setMode("anticipate");
  };

  function updateHero(dt) {
    const state = heroState;
    state.modeTime += dt;

    if (state.mode === "hover") {
      const bob = motion ? Math.sin(clock * 1.3) * 0.05 : 0;
      stepSpring(state.y, HOVER_Y + bob, 60, 7, dt);
      stepSpring(state.tilt, HOVER_TILT, 90, 9, dt);
      stepSpring(state.stretch, 0, 160, 8, dt);
    } else if (state.mode === "anticipate") {
      // Ancang-ancang: naik sedikit sambil mengerut, mulai menunduk
      stepSpring(state.y, HOVER_Y + 0.2, 120, 14, dt);
      stepSpring(state.tilt, HOVER_TILT + (DIVE_TILT - HOVER_TILT) * 0.3, 120, 14, dt);
      stepSpring(state.stretch, -0.14, 220, 16, dt);
      if (state.modeTime > 0.24) {
        state.y.velocity = 0;
        setMode("falling");
      }
    } else if (state.mode === "falling") {
      state.y.velocity -= GRAVITY * dt;
      state.y.value += state.y.velocity * dt;
      stepSpring(state.tilt, DIVE_TILT, 260, 24, dt);
      stepSpring(state.stretch, clamp(-state.y.velocity * 0.035, 0, 0.22), 300, 20, dt);
      if (!state.splashed && state.y.value + diveBottom <= SAMBAL_LEVEL) {
        state.splashed = true;
        triggerSplash(1);
      }
      if (state.y.value <= submergedY) {
        setMode("submerged");
        state.wait = GRIND_DURATION;
        startGrind();
      }
    } else if (state.mode === "submerged") {
      state.y.value = submergedY;
      state.y.velocity = 0;
      state.tilt.value = DIVE_TILT;
      state.tilt.velocity = 0;
      state.stretch.value = 0;
      state.stretch.velocity = 0;
      if (state.modeTime >= state.wait) {
        state.y.velocity = Math.sqrt(2 * GRAVITY * (HOVER_Y + 0.4 - submergedY));
        state.exitSplashed = false;
        state.surfaced = false;
        setMode("emerging");
      }
    } else if (state.mode === "emerging") {
      state.y.velocity -= GRAVITY * dt;
      state.y.value += state.y.velocity * dt;
      if (!state.exitSplashed && state.y.value + diveTop >= SAMBAL_LEVEL) {
        state.exitSplashed = true;
        triggerSplash(0.6);
      }
      if (!state.surfaced && state.y.value + diveBottom > SAMBAL_LEVEL + 0.05) {
        state.surfaced = true;
        state.flourishStart = clock;
      }
      if (state.surfaced) stepSpring(state.tilt, HOVER_TILT, 70, 10, dt);
      stepSpring(state.stretch, clamp(state.y.velocity * 0.03, -0.12, 0.2), 300, 20, dt);
      if (state.y.velocity < 0 && state.y.value <= HOVER_Y + 0.08) {
        state.stretch.velocity -= 2.2;
        setMode("hover");
      }
    }

    stepSpring(state.sway, state.mode === "hover" && motion ? 1 : 0, 20, 9, dt);
    state.shiver = Math.max(0, state.shiver - dt * 1.4);
  }

  function updateUlekan(dt) {
    if (!grind.active) {
      ulekan.position.copy(ULEKAN_REST.tip);
      ulekan.quaternion.copy(ULEKAN_REST.quaternion);
      return;
    }
    grind.time += dt;
    const time = grind.time;
    const grindEnd = GRIND_DURATION - GRIND_RETURN;
    if (time < GRIND_LIFT) {
      const k = easeInOutCubic(time / GRIND_LIFT);
      ulekan.position.lerpVectors(ULEKAN_REST.tip, grindStart.tip, k);
      ulekan.position.y += Math.sin(Math.PI * k) * 0.22;
      ulekan.quaternion.slerpQuaternions(ULEKAN_REST.quaternion, grindStart.quaternion, k);
    } else if (time < grindEnd) {
      // Dua putaran ulek, ditekan setiap setengah putaran; sambal ikut berpusar
      const theta = easeInOutCubic((time - GRIND_LIFT) / (grindEnd - GRIND_LIFT)) * 2 * FULL_TURN;
      grindPose(theta, 0.02 * Math.abs(Math.sin(theta * 2)), grindCurrent);
      ulekan.position.copy(grindCurrent.tip);
      ulekan.quaternion.copy(grindCurrent.quaternion);
      sambal.setSwirl(grind.swirlFrom + theta * 0.3);
    } else if (time < GRIND_DURATION) {
      const k = easeInOutCubic((time - grindEnd) / GRIND_RETURN);
      ulekan.position.lerpVectors(grindStart.tip, ULEKAN_REST.tip, k);
      ulekan.position.y += Math.sin(Math.PI * k) * 0.18;
      ulekan.quaternion.slerpQuaternions(grindStart.quaternion, ULEKAN_REST.quaternion, k);
    } else {
      grind.active = false;
    }
  }

  function updateRawits(dt) {
    rawits.forEach((rawit) => {
      if (rawit.delay >= 0) {
        rawit.delay -= dt;
        if (rawit.delay < 0) {
          rawit.vy = rawit.impulse;
          rawit.wobble.velocity += (random() - 0.5) * 10;
        }
      }
      if (rawit.vy !== 0 || rawit.y > 0) {
        rawit.vy -= 12 * dt;
        rawit.y += rawit.vy * dt;
        if (rawit.y <= 0) {
          rawit.y = 0;
          rawit.vy = Math.abs(rawit.vy) < 0.6 ? 0 : -rawit.vy * 0.3;
        }
      }
      stepSpring(rawit.wobble, 0, 60, 5, dt);
      rawit.holder.position.y = rawit.y;
      rawit.holder.rotation.y = rawit.yaw + rawit.wobble.value * 0.4;
      rawit.holder.rotation.z = rawit.wobble.value * 0.25;
    });
  }

  function applyHeroTransform() {
    const state = heroState;
    let flourish = 0;
    if (state.flourishStart !== null) {
      // Putaran penuh saat cabai meloncat keluar
      const k = clamp((clock - state.flourishStart) / 0.7, 0, 1);
      flourish = k < 1 ? easeInOutCubic(k) * FULL_TURN : 0;
      if (k >= 1) state.flourishStart = null;
    }
    const shake = motion ? state.shiver : 0;
    heroRoot.position.set(Math.sin(clock * 47) * 0.012 * shake, state.y.value, 0);
    heroRoot.scale.set(1 - state.stretch.value * 0.45, 1 + state.stretch.value, 1 - state.stretch.value * 0.45);
    heroSpin.rotation.y = Math.sin(clock * 0.55) * 0.35 * state.sway.value + view.tiltY + flourish;
    heroTilt.rotation.z = state.tilt.value + Math.sin(clock * 55) * 0.035 * shake;
    heroTilt.rotation.x = view.tiltX * 0.6;
  }

  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const seconds = now / 1000;
    const dt = lastTime === null ? 0 : Math.min(seconds - lastTime, 0.1);
    lastTime = seconds;
    clock += dt;
    const frames = dt * 60;

    // Putaran karena digeser: ada sisa dorongan, lalu pelan-pelan kembali menghadap depan
    if (!view.dragging) {
      if (Math.abs(view.spinVelocity) > 0.002) {
        view.spin += view.spinVelocity * frames;
        view.spinVelocity *= 0.93 ** frames;
      } else {
        view.spinVelocity = 0;
        const target = Math.round(view.spin / FULL_TURN) * FULL_TURN;
        view.spin += (target - view.spin) * (1 - 0.9 ** frames);
        // Sudah menghadap depan lagi; putaran penuh sama saja dengan 0
        if (Math.abs(target - view.spin) < 0.0005) view.spin = 0;
      }
    }
    const settled = !view.dragging && view.spinVelocity === 0 && view.spin === 0;
    if (!motion && settled && !needsRender) return;
    needsRender = false;

    if (motion) {
      const follow = 1 - 0.92 ** frames;
      view.tiltY += (view.pointerX * 0.4 - view.tiltY) * follow;
      view.tiltX += (view.pointerY * 0.25 - view.tiltX) * follow;
      // posisi kotak cuma dibaca kalau memang habis di-scroll, bukan tiap frame
      if (scrollState.dirty) {
        scrollState.dirty = false;
        scrollState.target = scrollProgress(container.getBoundingClientRect(), window.innerHeight, scrollState.restTop);
      }
      view.scroll += (scrollState.target - view.scroll) * (1 - 0.88 ** frames);
      camera.position.set(0, CAMERA_REST.y + view.scroll * SCROLL_RISE, CAMERA_REST.z - view.scroll * SCROLL_CLOSER);
      camera.lookAt(CAMERA_TARGET.x, CAMERA_TARGET.y - view.scroll * SCROLL_LOOK_DOWN, CAMERA_TARGET.z);
    }

    updateHero(dt);
    updateUlekan(dt);
    updateRawits(dt);
    splash.update(dt);
    sambal.update(clock);
    applyHeroTransform();
    stage.rotation.y = view.spin + view.tiltY * 0.15 + view.scroll * SCROLL_TURN;

    renderer.render(scene, camera);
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

  // Diukur ulang setiap ukuran berubah, karena tata letak hero ikut berubah
  const measureRest = () => {
    scrollState.restTop = container.getBoundingClientRect().top + window.scrollY;
    scrollState.dirty = true;
  };
  const markScrolled = () => {
    scrollState.dirty = true;
  };

  const resize = () => {
    measureRest();
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    needsRender = true;
  };

  // Posisi kursor dihitung dari tengah scene, dinormalkan dengan ukuran layar
  const handleWindowPointerMove = (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = container.getBoundingClientRect();
    view.pointerX = clamp((event.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 2), -1, 1);
    view.pointerY = clamp((event.clientY - (rect.top + rect.height / 2)) / (window.innerHeight / 2), -1, 1);
  };

  const resetPointer = () => {
    view.pointerX = 0;
    view.pointerY = 0;
  };

  const handlePointerEnter = (event) => {
    if (motion && event.pointerType === "mouse" && heroState.mode === "hover") heroState.shiver = 1;
  };

  const handlePointerDown = (event) => {
    view.dragging = true;
    view.moved = false;
    view.downX = event.clientX;
    view.downY = event.clientY;
    view.lastPointerX = event.clientX;
    view.spinVelocity = 0;
    container.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (!view.dragging) return;
    if (!view.moved && Math.hypot(event.clientX - view.downX, event.clientY - view.downY) < 6) return;
    view.moved = true;
    const step = (event.clientX - view.lastPointerX) * 0.012;
    view.lastPointerX = event.clientX;
    view.spin += step;
    view.spinVelocity = step;
    needsRender = true;
  };

  // Kalau dilepas tanpa digeser, dianggap klik dan cabai diulek
  const handlePointerUp = (event) => {
    if (!view.dragging) return;
    view.dragging = false;
    if (container.hasPointerCapture(event.pointerId)) container.releasePointerCapture(event.pointerId);
    if (event.type === "pointerup" && !view.moved) ulek();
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
  window.addEventListener("scroll", markScrolled, { passive: true });
  window.addEventListener("resize", measureRest);
  document.documentElement.addEventListener("pointerleave", resetPointer);
  container.addEventListener("pointerenter", handlePointerEnter);
  container.addEventListener("pointerdown", handlePointerDown);
  container.addEventListener("pointermove", handlePointerMove);
  container.addEventListener("pointerup", handlePointerUp);
  container.addEventListener("pointercancel", handlePointerUp);

  return {
    ulek,
    release() {
      if (heroState.mode === "submerged" && heroState.wait === Infinity) heroState.wait = heroState.modeTime + 0.2;
    },
    dispose() {
      stop();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("scroll", markScrolled);
      window.removeEventListener("resize", measureRest);
      document.documentElement.removeEventListener("pointerleave", resetPointer);
      container.removeEventListener("pointerenter", handlePointerEnter);
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerup", handlePointerUp);
      container.removeEventListener("pointercancel", handlePointerUp);

      hero.dispose();
      rawits.forEach((rawit) => rawit.chili.dispose());
      stone.dispose();
      cobek.geometry.dispose();
      ulekan.geometry.dispose();
      sambal.dispose();
      splash.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      contactShadow.geometry.dispose();
      contactShadow.material.map.dispose();
      contactShadow.material.dispose();
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
