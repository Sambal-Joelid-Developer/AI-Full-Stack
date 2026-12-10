import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createBodyGeometry, createCalyxGeometry, createChiliMaterials, createStemMesh } from "./chiliModel";
import { clamp, createNoise, seededRandom, smoothstep, stepSpring } from "./utils";

// Maskot cabai Sambal Joelid: badan cabai berdiri dengan wajah, tangan, dan kaki.
// Satuan model: telapak kaki di y = 0, tinggi sampai ujung tangkai sekitar 2.1.
// Tangan dan kaki digerakkan lewat IK dua ruas, jadi pose cukup ditulis sebagai "tangan/kaki ada di mana".

const BODY = {
  points: [[0, 1.72, 0], [0, 1.46, 0.03], [0.01, 1.16, 0.04], [0.02, 0.9, 0], [-0.03, 0.68, -0.08], [-0.17, 0.52, -0.18], [-0.37, 0.47, -0.22], [-0.53, 0.57, -0.2]],
  radius: 0.45,
  color: "#d8191c",
  deepColor: "#8c0c12",
  lobes: 0.02,
  seed: 11,
  // Lebih gemuk dari cabai biasa: bagian atas jadi kepala, ujungnya melengkung ke samping seperti ekor
  profile(t) {
    if (t < 0.07) return 0.62 + 0.38 * Math.sin((t / 0.07) * (Math.PI / 2));
    if (t < 0.46) return 1 - 0.16 * ((t - 0.07) / 0.39) ** 1.3;
    return Math.max(0.025, 0.84 * (1 - ((t - 0.46) / 0.54) ** 1.25));
  },
};

export const EDGE_HEIGHT = 0.9;
const HIP_Y = 0.57;
const SHOULDER_Y = 1.02;
const ARM = { upper: 0.29, lower: 0.3, radius: 0.04, hand: 0.085 };
const LEG = { upper: 0.22, lower: 0.25, radius: 0.052 };
const FACE = { eyeX: 0.16, eyeY: 1.3, browY: 1.455, mouthY: 1.09, cheekX: 0.28, cheekY: 1.17 };

// Pose dasar. Posisi tangan/kaki dalam satuan model; poles = arah siku/lutut menekuk.
// look = arah lirikan bawaan pose (-1..1), dipakai kalau tidak ada target lirikan dari luar.
const POSES = {
  stand: {
    hands: [[-0.6, 0.64, 0.12], [0.6, 0.64, 0.12]],
    poles: [[-0.6, -0.2, -1], [0.6, -0.2, -1]],
  },
  wave: {
    hands: [[-0.6, 0.64, 0.12], [0.72, 1.52, 0.22]],
    poles: [[-0.6, -0.2, -1], [1, -0.7, 0.1]],
    animate(t, pose) {
      pose.hands[1][0] += Math.sin(t * 10) * 0.08;
      pose.hands[1][1] += Math.abs(Math.cos(t * 10)) * 0.03;
      pose.lean[1] += Math.sin(t * 10) * 0.025;
    },
  },
  cheer: {
    hands: [[-0.64, 1.7, 0.14], [0.64, 1.7, 0.14]],
    poles: [[-1, -0.4, 0], [1, -0.4, 0]],
  },
  think: {
    hands: [[-0.2, 0.84, 0.5], [0.06, 0.99, 0.6]],
    poles: [[-0.4, -1, 0.3], [1, -1, 0]],
    lean: [0.04, -0.07],
    look: [0.55, 0.75],
  },
  cover: {
    hands: [[-0.17, 1.28, 0.58], [0.17, 1.28, 0.58]],
    poles: [[-1, -1, 0], [1, -1, 0]],
    lean: [0.05, 0],
  },
  peek: {
    hands: [[-0.17, 1.28, 0.58], [0.38, 1.05, 0.52]],
    poles: [[-1, -1, 0], [1, -1, -0.2]],
    lean: [0.03, 0.06],
    look: [0.25, -0.2],
  },
  point: {
    hands: [[-0.5, 0.72, 0.22], [1.04, 1.18, 0.34]],
    poles: [[-0.6, -0.2, -1], [0, -1, -0.4]],
    turn: 0.22,
    look: [0.9, 0.05],
  },
  hips: {
    hands: [[-0.43, 0.74, 0.1], [0.43, 0.74, 0.1]],
    poles: [[-1, 0.15, -0.1], [1, 0.15, -0.1]],
    lean: [-0.05, 0],
  },
  hungry: {
    hands: [[-0.12, 0.86, 0.48], [0.6, 0.64, 0.12]],
    poles: [[-0.5, -1, 0.3], [0.6, -0.2, -1]],
    look: [-0.55, -0.55],
    animate(t, pose) {
      // usap-usap perut
      pose.hands[0][0] += Math.cos(t * 6) * 0.07;
      pose.hands[0][1] += Math.sin(t * 6) * 0.05;
    },
  },
  phone: {
    // pamer layar ponsel ke penonton (ajakan chat di bagian bantuan)
    hands: [[-0.6, 0.64, 0.12], [0.5, 0.92, 0.5]],
    poles: [[-0.6, -0.2, -1], [1, -1, -0.2]],
    lean: [0.02, 0.04],
    look: [0.35, -0.1],
    prop: "phone",
  },
  pin: {
    hands: [[-0.6, 0.64, 0.12], [0.52, 1.72, 0.22]],
    poles: [[-0.6, -0.2, -1], [1, -0.5, 0]],
    look: [0.45, 0.85],
    prop: "pin",
  },
  grip: {
    hands: [[-0.3, EDGE_HEIGHT + 0.02, 0.52], [0.3, EDGE_HEIGHT + 0.02, 0.52]],
    poles: [[-1, -0.6, -0.2], [1, -0.6, -0.2]],
    lean: [0.06, 0],
  },
  sit: {
    seat: 0.46,
    hands: [[-0.55, 0.52, 0.16], [0.55, 0.52, 0.16]],
    poles: [[-0.4, 0.4, -1], [0.4, 0.4, -1]],
    feet: [[-0.17, 0.27, 0.36], [0.17, 0.27, 0.36]],
    animate: swingLegs,
  },
  // duduk sambil bertopang dagu
  ponder: {
    seat: 0.46,
    hands: [[-0.2, 0.84, 0.5], [0.06, 0.99, 0.6]],
    poles: [[-0.4, -1, 0.3], [1, -1, 0]],
    feet: [[-0.17, 0.27, 0.36], [0.17, 0.27, 0.36]],
    look: [0.5, 0.7],
    animate: swingLegs,
  },
};

// kaki diayun-ayun bergantian saat duduk
function swingLegs(t, pose) {
  pose.feet[0][2] += Math.sin(t * 3.2) * 0.07;
  pose.feet[1][2] += Math.sin(t * 3.2 + Math.PI) * 0.07;
}

// Ekspresi wajah. brow > 0 = alis bagian dalam naik (cemas/sedih), < 0 = turun (serius/pedas).
const MOODS = {
  neutral: { mouth: "smile", brow: 0, raise: 0, eye: 1, eyes: "open", blush: 0 },
  happy: { mouth: "grin", brow: 0.08, raise: 0.015, eye: 1, eyes: "open", blush: 0.2 },
  joy: { mouth: "grin", brow: 0.12, raise: 0.03, eye: 1, eyes: "happy", blush: 0.4 },
  sad: { mouth: "frown", brow: 0.42, raise: 0.01, eye: 0.82, eyes: "open", blush: 0 },
  think: { mouth: "flat", brow: -0.12, raise: 0.02, eye: 0.88, eyes: "open", blush: 0 },
  surprised: { mouth: "o", brow: 0.18, raise: 0.045, eye: 1.14, eyes: "open", blush: 0 },
  shy: { mouth: "smile", brow: 0.3, raise: 0.012, eye: 1, eyes: "open", blush: 0.75 },
  sly: { mouth: "smile", brow: -0.2, raise: 0, eye: 0.72, eyes: "open", blush: 0.35 },
  spicy: { mouth: "tongue", brow: -0.26, raise: 0, eye: 1.08, eyes: "open", blush: 0.9 },
  hungry: { mouth: "lick", brow: 0.08, raise: 0.02, eye: 1, eyes: "open", blush: 0.2 },
  sleepy: { mouth: "o", brow: 0.04, raise: -0.01, eye: 0, eyes: "closed", blush: 0.1 },
  proud: { mouth: "smile", brow: -0.1, raise: 0.02, eye: 0.82, eyes: "open", blush: 0.15 },
};

const FORWARD = new THREE.Vector3(0, 0, 1);
const _dir = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _upper = new THREE.Vector3();
const _lower = new THREE.Vector3();
const _joint = new THREE.Vector3();
const _end = new THREE.Vector3();
const _bx = new THREE.Vector3();
const _by = new THREE.Vector3();
const _bz = new THREE.Vector3();
const _basis = new THREE.Matrix4();
const _jointQuaternion = new THREE.Quaternion();

// Orientasi ruas: sumbu -Y lokal searah ruas, sumbu X lokal = sumbu tekuk
function boneQuaternion(direction, bendAxis, out) {
  _by.copy(direction).negate();
  _bz.crossVectors(bendAxis, _by).normalize();
  _bx.crossVectors(_by, _bz).normalize();
  _basis.makeBasis(_bx, _by, _bz);
  return out.setFromRotationMatrix(_basis);
}

// IK dua ruas (bahu-siku-tangan / pinggul-lutut-kaki). target dan pole dalam ruang induk pivot.
function solveTwoBone(pivot, joint, upper, lower, target, pole) {
  _dir.subVectors(target, pivot.position);
  const distance = clamp(_dir.length(), Math.abs(upper - lower) + 0.001, upper + lower - 0.001);
  _dir.normalize();
  _axis.crossVectors(_dir, _pole.copy(pole).normalize());
  if (_axis.lengthSq() < 1e-6) _axis.set(1, 0, 0);
  _axis.normalize();

  const angle = Math.acos(clamp((upper * upper + distance * distance - lower * lower) / (2 * upper * distance), -1, 1));
  _upper.copy(_dir).applyAxisAngle(_axis, angle);
  _joint.copy(pivot.position).addScaledVector(_upper, upper);
  _end.copy(pivot.position).addScaledVector(_dir, distance);
  _lower.subVectors(_end, _joint).normalize();

  boneQuaternion(_upper, _axis, pivot.quaternion);
  boneQuaternion(_lower, _axis, _jointQuaternion);
  joint.quaternion.copy(pivot.quaternion).invert().multiply(_jointQuaternion);
}

// Titik di permukaan badan, dicari dengan menembakkan sinar ke arah badan
function findSurface(mesh, origin, direction) {
  const raycaster = new THREE.Raycaster(origin, direction.clone().normalize(), 0, 10);
  const [hit] = raycaster.intersectObject(mesh, false);
  if (!hit) return { point: origin.clone(), normal: direction.clone().negate().normalize() };
  return { point: hit.point.clone(), normal: hit.face.normal.clone().normalize() };
}

function placeOnSurface(object, surface, offset) {
  object.position.copy(surface.point).addScaledVector(surface.normal, offset);
  object.quaternion.setFromUnitVectors(FORWARD, surface.normal);
}

// Garis lengkung tipis di bidang XY lokal (senyum, mata ^^, mata terpejam)
function createArcGeometry(width, depth, bend, radius) {
  const points = [];
  for (let i = 0; i <= 12; i += 1) {
    const u = i / 12 * 2 - 1;
    points.push(new THREE.Vector3(u * width, bend * u * u, -depth * u * u));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, radius, 8, false);
}

function createMouthShapeGeometry(width, height, flatTop) {
  const shape = new THREE.Shape();
  if (flatTop) {
    // bentuk "D" terbalik: atas rata, bawah membulat
    shape.moveTo(-width, 0);
    shape.lineTo(width, 0);
    shape.absellipse(0, 0, width, height, 0, -Math.PI, true);
  } else {
    shape.absellipse(0, 0, width, height, 0, Math.PI * 2, false);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 24,
  });
  geometry.translate(0, 0, -0.02);
  return geometry;
}

const DEFAULT_FEET = [[-0.15, 0.1, 0.02], [0.15, 0.1, 0.02]];

function createSpringVec(values) {
  return values.map((value) => ({ value, velocity: 0 }));
}

function stepSpringVec(spring, target, stiffness, damping, dt) {
  for (let i = 0; i < spring.length; i += 1) stepSpring(spring[i], target[i], stiffness, damping, dt);
}

function clonePose(pose) {
  return {
    hands: pose.hands.map((hand) => [...hand]),
    poles: pose.poles.map((pole) => [...pole]),
    feet: (pose.feet ?? DEFAULT_FEET).map((foot) => [...foot]),
    lean: [...(pose.lean ?? [0, 0])],
    turn: pose.turn ?? 0,
    seat: pose.seat ?? 0,
    look: pose.look ?? null,
  };
}

export function createMascot({ seed = 3 } = {}) {
  const random = seededRandom(seed);
  const noise = createNoise(BODY.seed);
  const chili = createChiliMaterials();
  const materials = {
    ...chili,
    limb: new THREE.MeshStandardMaterial({ color: "#2f8a3a", roughness: 0.5 }),
    hand: new THREE.MeshStandardMaterial({ color: "#2f8a3a", roughness: 0.5 }),
    shoe: new THREE.MeshStandardMaterial({ color: "#ffd51b", roughness: 0.42 }),
    sole: new THREE.MeshStandardMaterial({ color: "#c48a12", roughness: 0.7 }),
    eyeWhite: new THREE.MeshStandardMaterial({ color: "#fffdf4", roughness: 0.22 }),
    pupil: new THREE.MeshStandardMaterial({ color: "#17301f", roughness: 0.18 }),
    shine: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    ink: new THREE.MeshStandardMaterial({ color: "#3b0b09", roughness: 0.4 }),
    mouth: new THREE.MeshStandardMaterial({ color: "#4a0d0b", roughness: 0.5 }),
    tongue: new THREE.MeshStandardMaterial({ color: "#ff8a8f", roughness: 0.38 }),
    blush: new THREE.MeshBasicMaterial({ color: "#ffb347", transparent: true, opacity: 0, depthWrite: false }),
    sweat: new THREE.MeshStandardMaterial({ color: "#d6f1ff", roughness: 0.1, transparent: true, opacity: 0.9 }),
    phone: new THREE.MeshStandardMaterial({ color: "#1d2b22", roughness: 0.35 }),
    screen: new THREE.MeshBasicMaterial({ color: "#9fe0b4" }),
    pin: new THREE.MeshStandardMaterial({ color: "#d91f1f", roughness: 0.35 }),
  };
  const geometries = [];
  const track = (geometry) => {
    geometries.push(geometry);
    return geometry;
  };

  // Urutan induk ke anak: root (lompat), squash (pivot di telapak kaki), hips (jongkok), lalu body (condong, pivot di pinggul)
  const root = new THREE.Group();
  const squash = new THREE.Group();
  root.add(squash);
  const hips = new THREE.Group();
  squash.add(hips);
  const body = new THREE.Group();
  body.position.y = HIP_Y;
  hips.add(body);
  const torso = new THREE.Group();
  torso.position.y = -HIP_Y;
  body.add(torso);

  const path = new THREE.CatmullRomCurve3(BODY.points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const bodyMesh = new THREE.Mesh(track(createBodyGeometry(path, BODY, noise)), materials.body);
  torso.add(bodyMesh);

  // Kelopak jadi "topi", tangkai melingkar seperti jambul
  const crown = new THREE.Group();
  crown.position.copy(path.getPointAt(0));
  torso.add(crown);
  const calyxRadius = 0.46;
  const calyx = new THREE.Mesh(track(createCalyxGeometry(calyxRadius)), materials.calyx);
  // sedikit lebih lebar dari badan supaya ujung kelopak tidak tembus kulit cabai
  calyx.scale.set(1.1, 0.7, 1.1);
  calyx.position.y = -0.13;
  crown.add(calyx);
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, 0),
    new THREE.Vector3(0.01, 0.26, 0.02),
    new THREE.Vector3(0.06, 0.37, 0.06),
    new THREE.Vector3(0.15, 0.41, 0.09),
    new THREE.Vector3(0.22, 0.36, 0.08),
  ]);
  const stem = createStemMesh(stemCurve, 0.055, materials);
  stem.traverse((child) => child.geometry && geometries.push(child.geometry));
  crown.add(stem);

  // Wajah ditempel ke permukaan badan
  const face = new THREE.Group();
  torso.add(face);
  const front = (x, y) => findSurface(bodyMesh, new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1));

  const sphere = track(new THREE.SphereGeometry(1, 28, 18));
  const happyArc = track(createArcGeometry(0.075, 0.006, -0.055, 0.016));
  const closedArc = track(createArcGeometry(0.075, 0.006, 0.03, 0.014));
  const eyes = [-1, 1].map((side) => {
    const holder = new THREE.Group();
    placeOnSurface(holder, front(side * FACE.eyeX, FACE.eyeY), 0.012);
    face.add(holder);

    const open = new THREE.Group();
    holder.add(open);
    const white = new THREE.Mesh(sphere, materials.eyeWhite);
    white.scale.set(0.1, 0.126, 0.05);
    open.add(white);
    const pupil = new THREE.Group();
    pupil.position.z = 0.038;
    open.add(pupil);
    const iris = new THREE.Mesh(sphere, materials.pupil);
    iris.scale.set(0.056, 0.07, 0.028);
    pupil.add(iris);
    const shine = new THREE.Mesh(sphere, materials.shine);
    shine.scale.setScalar(0.019);
    shine.position.set(0.022, 0.03, 0.022);
    pupil.add(shine);

    const happy = new THREE.Mesh(happyArc, materials.ink);
    happy.position.set(0, -0.02, 0.012);
    happy.visible = false;
    holder.add(happy);
    const closed = new THREE.Mesh(closedArc, materials.ink);
    closed.position.set(0, -0.015, 0.012);
    closed.visible = false;
    holder.add(closed);

    return { side, holder, open, pupil, happy, closed };
  });

  const browGeometry = track(new THREE.CapsuleGeometry(0.016, 0.085, 4, 10));
  browGeometry.rotateZ(Math.PI / 2);
  const brows = [-1, 1].map((side) => {
    const holder = new THREE.Group();
    placeOnSurface(holder, front(side * (FACE.eyeX + 0.005), FACE.browY), 0.012);
    face.add(holder);
    const brow = new THREE.Mesh(browGeometry, materials.ink);
    holder.add(brow);
    return { side, holder, brow, baseY: holder.position.y };
  });

  const mouth = new THREE.Group();
  placeOnSurface(mouth, front(0, FACE.mouthY), 0.01);
  face.add(mouth);
  const mouthInner = new THREE.Group();
  mouth.add(mouthInner);
  const smile = new THREE.Mesh(track(createArcGeometry(0.075, 0.012, 0.04, 0.015)), materials.ink);
  smile.position.y = -0.012;
  const grin = new THREE.Mesh(track(createMouthShapeGeometry(0.085, 0.085, true)), materials.mouth);
  grin.position.y = 0.025;
  const ooh = new THREE.Mesh(track(createMouthShapeGeometry(0.04, 0.05, false)), materials.mouth);
  const tongue = new THREE.Mesh(sphere, materials.tongue);
  mouthInner.add(smile, grin, ooh, tongue);

  const cheeks = [-1, 1].map((side) => {
    const cheek = new THREE.Mesh(track(new THREE.CircleGeometry(1, 24)), materials.blush);
    placeOnSurface(cheek, front(side * FACE.cheekX, FACE.cheekY), 0.008);
    cheek.scale.set(0.07, 0.042, 1);
    cheek.renderOrder = 2;
    face.add(cheek);
    return cheek;
  });

  // Keringat di pelipis saat gugup/kepedasan
  const sweat = new THREE.Group();
  placeOnSurface(sweat, findSurface(bodyMesh, new THREE.Vector3(3, 1.38, 0.25), new THREE.Vector3(-1, 0, -0.2)), 0.03);
  const drop = new THREE.Mesh(sphere, materials.sweat);
  drop.scale.set(0.038, 0.05, 0.03);
  const dropTip = new THREE.Mesh(track(new THREE.ConeGeometry(0.03, 0.06, 12)), materials.sweat);
  dropTip.position.y = 0.055;
  sweat.add(drop, dropTip);
  sweat.visible = false;
  face.add(sweat);

  // Tangan tersusun dari bahu, lengan atas, siku, lengan bawah, lalu telapak (bulat seperti sarung tangan)
  const upperArm = track(new THREE.CapsuleGeometry(ARM.radius, ARM.upper - ARM.radius, 4, 10));
  upperArm.translate(0, -ARM.upper / 2, 0);
  const lowerArm = track(new THREE.CapsuleGeometry(ARM.radius * 0.95, ARM.lower - ARM.radius, 4, 10));
  lowerArm.translate(0, -ARM.lower / 2, 0);
  const arms = [-1, 1].map((side) => {
    const surface = findSurface(bodyMesh, new THREE.Vector3(side * 3, SHOULDER_Y, 0.12), new THREE.Vector3(-side, 0, 0));
    const shoulder = new THREE.Group();
    shoulder.position.copy(surface.point).addScaledVector(surface.normal, -0.03);
    torso.add(shoulder);
    shoulder.add(new THREE.Mesh(upperArm, materials.limb));
    const elbow = new THREE.Group();
    elbow.position.y = -ARM.upper;
    shoulder.add(elbow);
    elbow.add(new THREE.Mesh(lowerArm, materials.limb));
    const hand = new THREE.Group();
    hand.position.y = -ARM.lower;
    elbow.add(hand);
    const palm = new THREE.Mesh(sphere, materials.hand);
    palm.scale.set(ARM.hand, ARM.hand * 1.05, ARM.hand * 0.8);
    palm.position.y = -0.04;
    const thumb = new THREE.Mesh(sphere, materials.hand);
    thumb.scale.setScalar(0.034);
    thumb.position.set(-side * 0.05, -0.02, 0.045);
    hand.add(palm, thumb);
    return { side, shoulder, elbow, hand };
  });

  // Properti kecil yang dipegang tangan kanan: ponsel (bantuan) dan pin peta (cabang).
  // Ditaruh di holder yang rotasinya dibatalkan tiap frame, jadi properti selalu tegak
  // mengikuti badan, tidak ikut miring sesuai arah lengan.
  const holder = new THREE.Group();
  arms[1].hand.add(holder);

  const phone = new THREE.Group();
  const phoneBody = new THREE.Mesh(track(new RoundedBoxGeometry(0.2, 0.34, 0.04, 3, 0.035)), materials.phone);
  const phoneScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.162, 0.282)), materials.screen);
  phoneScreen.position.z = 0.0207;
  const bubble = new THREE.Mesh(track(new THREE.CircleGeometry(0.052, 24)), materials.shine);
  bubble.scale.set(1.25, 0.85, 1);
  bubble.position.set(0, 0.03, 0.022);
  const bubbleTail = new THREE.Mesh(track(new THREE.CircleGeometry(0.025, 3)), materials.shine);
  bubbleTail.rotation.z = -0.45;
  bubbleTail.position.set(-0.036, -0.012, 0.022);
  phone.add(phoneBody, phoneScreen, bubble, bubbleTail);
  phone.position.set(0.01, 0.13, 0.08);
  phone.rotation.set(-0.1, -0.3, 0.12);
  phone.visible = false;
  holder.add(phone);

  const pin = new THREE.Group();
  const pinHead = new THREE.Mesh(sphere, materials.pin);
  pinHead.scale.setScalar(0.13);
  pinHead.position.y = 0.26;
  const pinPoint = new THREE.Mesh(track(new THREE.ConeGeometry(0.112, 0.25, 24)), materials.pin);
  pinPoint.rotation.x = Math.PI;
  pinPoint.position.y = 0.105;
  const pinDot = new THREE.Mesh(sphere, materials.eyeWhite);
  pinDot.scale.setScalar(0.05);
  pinDot.position.set(0, 0.27, 0.105);
  pin.add(pinHead, pinPoint, pinDot);
  pin.position.set(0, 0, 0.03);
  pin.visible = false;
  holder.add(pin);

  // Kaki tersusun dari pinggul, paha, lutut, betis, lalu sepatu kuning
  const upperLeg = track(new THREE.CapsuleGeometry(LEG.radius, LEG.upper - LEG.radius, 4, 10));
  upperLeg.translate(0, -LEG.upper / 2, 0);
  const lowerLeg = track(new THREE.CapsuleGeometry(LEG.radius * 0.92, LEG.lower - LEG.radius, 4, 10));
  lowerLeg.translate(0, -LEG.lower / 2, 0);
  const legs = [-1, 1].map((side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.15, HIP_Y, -0.05);
    hips.add(hip);
    hip.add(new THREE.Mesh(upperLeg, materials.limb));
    const knee = new THREE.Group();
    knee.position.y = -LEG.upper;
    hip.add(knee);
    knee.add(new THREE.Mesh(lowerLeg, materials.limb));
    const ankle = new THREE.Group();
    ankle.position.y = -LEG.lower;
    knee.add(ankle);
    const shoe = new THREE.Mesh(sphere, materials.shoe);
    shoe.scale.set(0.095, 0.062, 0.14);
    shoe.position.set(side * 0.01, -0.035, 0.045);
    const sole = new THREE.Mesh(sphere, materials.sole);
    sole.scale.set(0.09, 0.025, 0.132);
    sole.position.set(side * 0.01, -0.07, 0.045);
    ankle.add(shoe, sole);
    return { side, hip, knee, ankle };
  });

  // Kepulan asap (pedas) dan debu (mendarat) dari kumpulan mesh kecil yang dipakai ulang
  const puffs = Array.from({ length: 12 }, () => {
    const material = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, opacity: 0, depthWrite: false });
    const mesh = new THREE.Mesh(sphere, material);
    mesh.visible = false;
    root.add(mesh);
    return { mesh, material, life: 0, age: 0, velocity: new THREE.Vector3(), from: 0.05, to: 0.12, alpha: 0.8 };
  });

  const state = {
    poseName: "stand",
    pose: POSES.stand,
    moodName: "neutral",
    look: null,
    spice: 0,
    time: 0,
    hands: [createSpringVec(POSES.stand.hands[0]), createSpringVec(POSES.stand.hands[1])],
    feet: DEFAULT_FEET.map((foot) => createSpringVec(foot)),
    poles: [new THREE.Vector3(-0.6, -0.2, -1), new THREE.Vector3(0.6, -0.2, -1)],
    lean: createSpringVec([0, 0]),
    turn: { value: 0, velocity: 0 },
    crouch: { value: 0, velocity: 0 },
    seat: { value: 0, velocity: 0 },
    squash: { value: 0, velocity: 0 },
    hop: 0,
    spin: 0,
    eye: { value: 1, velocity: 0 },
    brow: { value: 0, velocity: 0 },
    raise: { value: 0, velocity: 0 },
    blush: { value: 0, velocity: 0 },
    pupil: createSpringVec([0, 0]),
    stem: createSpringVec([0, 0]),
    mouthShape: "smile",
    mouthPop: 1,
    blinkIn: 1.5 + random() * 2,
    blinkTime: -1,
    glanceIn: 3,
    glance: [0, 0],
    action: null,
    motion: { vx: 0, vy: 0 },
    steamIn: 0,
  };

  const setMouth = (shape) => {
    if (shape === state.mouthShape) return;
    state.mouthShape = shape;
    state.mouthPop = 0.7;
  };

  const emitPuff = (position, velocity, { life = 1, from = 0.05, to = 0.14, alpha = 0.75, color = "#ffffff" } = {}) => {
    const puff = puffs.find((item) => item.life <= 0);
    if (!puff) return;
    puff.life = life;
    puff.age = 0;
    puff.from = from;
    puff.to = to;
    puff.alpha = alpha;
    puff.material.color.set(color);
    puff.mesh.position.copy(position);
    puff.velocity.copy(velocity);
    puff.mesh.visible = true;
  };

  const landingDust = () => {
    for (let i = 0; i < 6; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      emitPuff(
        new THREE.Vector3(side * (0.18 + random() * 0.12), 0.05, 0.1 + random() * 0.1),
        new THREE.Vector3(side * (0.5 + random() * 0.4), 0.15 + random() * 0.2, random() * 0.2),
        { life: 0.55, from: 0.05, to: 0.13, alpha: 0.55, color: "#efe6cc" },
      );
    }
  };

  // Aksi sekali jalan. Mengembalikan true kalau aksi sudah selesai.
  const ACTIONS = {
    hop(action, pose, t) {
      const d = action.duration;
      if (t < 0.2 * d) {
        pose.crouchTarget = 0.07;
        pose.squashTarget = -0.12;
      } else if (t < 0.8 * d) {
        const u = (t - 0.2 * d) / (0.6 * d);
        state.hop = action.inPlace ? 0 : action.height * 4 * u * (1 - u);
        pose.squashTarget = u < 0.5 ? 0.12 : 0.02;
        pose.feet.forEach((foot) => { foot[1] += 0.12; foot[2] += 0.04; });
        if (action.arms !== false) {
          pose.hands[0] = [-0.6, 1.45, 0.1];
          pose.hands[1] = [0.6, 1.45, 0.1];
          pose.poles[0] = [-1, -0.4, 0];
          pose.poles[1] = [1, -0.4, 0];
        }
        if (action.spin) state.spin = Math.PI * 2 * smoothstep(0, 1, u);
      } else {
        state.hop = 0;
        state.spin = 0;
        if (!action.landed) {
          action.landed = true;
          state.squash.value = -0.16;
          state.squash.velocity = 0;
          if (action.dust) landingDust();
        }
        pose.squashTarget = 0;
      }
      return t >= d;
    },
    cheer(action, pose, t) {
      pose.hands[0] = [-0.64, 1.7, 0.14];
      pose.hands[1] = [0.64, 1.7, 0.14];
      pose.poles[0] = [-1, -0.4, 0];
      pose.poles[1] = [1, -0.4, 0];
      pose.mood = "joy";
      const u = clamp(t / 0.55, 0, 1);
      state.hop = t < 0.55 ? 0.28 * 4 * u * (1 - u) : 0;
      pose.squashTarget = t < 0.1 ? -0.1 : t < 0.55 ? 0.08 : 0;
      return t >= action.duration;
    },
    shake(action, pose, t) {
      pose.turnOffset = Math.sin(t * 22) * 0.32 * (1 - t / action.duration);
      pose.mood = action.mood ?? "sad";
      return t >= action.duration;
    },
    nod(action, pose, t) {
      pose.lean[0] += Math.max(0, Math.sin(t * 14)) * 0.14 * (1 - t / action.duration);
      pose.mood = action.mood ?? "happy";
      return t >= action.duration;
    },
    shiver(action, pose, t) {
      pose.turnOffset = Math.sin(t * 60) * 0.05;
      pose.mood = action.mood ?? "spicy";
      return t >= action.duration;
    },
    wave(action, pose, t) {
      pose.hands[1] = [0.72 + Math.sin(t * 10) * 0.08, 1.52 + Math.abs(Math.cos(t * 10)) * 0.03, 0.22];
      pose.poles[1] = [1, -0.7, 0.1];
      pose.mood = action.mood ?? "happy";
      return t >= action.duration;
    },
    // Jatuh dari atas lalu mendarat (pembuka)
    drop(action, pose, t) {
      if (!action.landed) {
        action.velocity = (action.velocity ?? 0) - 22 * action.dt;
        state.hop = Math.max(0, (action.height ?? state.hop) + action.velocity * action.dt);
        action.height = state.hop;
        pose.squashTarget = clamp(-action.velocity * 0.012, 0, 0.18);
        pose.hands[0] = [-0.66, 1.4, 0.05];
        pose.hands[1] = [0.66, 1.4, 0.05];
        pose.poles[0] = [-1, -0.4, 0];
        pose.poles[1] = [1, -0.4, 0];
        pose.feet.forEach((foot) => { foot[1] += 0.06; });
        pose.mood = "surprised";
        if (state.hop <= 0) {
          action.landed = t;
          state.squash.value = -0.22;
          state.squash.velocity = 0;
          state.crouch.value = 0.1;
          landingDust();
          action.onLand?.();
        }
        return false;
      }
      pose.mood = "surprised";
      return t - action.landed > 0.35;
    },
    // Ancang-ancang lalu melompat tinggi keluar layar (penutup pembuka). Tidak pernah selesai sendiri;
    // onExit dipanggil sekali saat maskot sudah lewat dari atas layar.
    leap(action, pose, t) {
      if (t < 0.18) {
        pose.crouchTarget = 0.12;
        pose.squashTarget = -0.15;
        pose.hands[0] = [-0.55, 0.62, -0.15];
        pose.hands[1] = [0.55, 0.62, -0.15];
        return false;
      }
      action.velocity = (action.velocity ?? 14) - 6 * action.dt;
      state.hop += action.velocity * action.dt;
      pose.squashTarget = 0.18;
      pose.hands[0] = [-0.5, 1.6, 0.1];
      pose.hands[1] = [0.5, 1.6, 0.1];
      pose.poles[0] = [-1, -0.4, 0];
      pose.poles[1] = [1, -0.4, 0];
      pose.feet.forEach((foot) => { foot[1] += 0.1; });
      pose.mood = "joy";
      if (!action.exited && state.hop > (action.until ?? 7)) {
        action.exited = true;
        action.onExit?.();
      }
      return false;
    },
    // Melayang saat dipindah dari luar (maskot landing yang melompat antar section).
    // Tidak selesai sendiri; diganti aksi "land" begitu menyentuh tujuan.
    air(action, pose) {
      pose.hands[0] = [-0.62, 1.42, 0.08];
      pose.hands[1] = [0.62, 1.42, 0.08];
      pose.poles[0] = [-1, -0.4, 0];
      pose.poles[1] = [1, -0.4, 0];
      pose.feet.forEach((foot) => { foot[1] += 0.12; foot[2] += 0.04; });
      pose.squashTarget += 0.06;
      pose.mood = action.mood ?? "surprised";
      return false;
    },
    land(action, pose, t) {
      if (!action.landed) {
        action.landed = true;
        state.squash.value = -0.2;
        state.squash.velocity = 0;
        state.crouch.value = 0.08;
        if (action.dust !== false) landingDust();
      }
      return t >= 0.3;
    },
  };

  const play = (name, options = {}) => {
    const defaults = {
      hop: { duration: 0.62, height: 0.35 },
      cheer: { duration: 1.1 },
      shake: { duration: 0.75 },
      nod: { duration: 0.7 },
      shiver: { duration: 0.6 },
      wave: { duration: 1.6 },
      drop: { duration: Infinity, height: 6 },
      leap: { duration: Infinity },
      air: { duration: Infinity },
      land: { duration: 0.3 },
    };
    if (!ACTIONS[name]) return;
    state.action = { name, time: 0, dt: 0, ...defaults[name], ...options };
    if (name === "drop") state.hop = state.action.height;
  };

  const handTarget = new THREE.Vector3();
  const poleTarget = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  function update(dt) {
    state.time += dt;
    const t = state.time;

    // 1. Target pose = pose dasar + animasi pose + aksi
    const base = state.pose;
    const pose = clonePose(base);
    pose.mood = state.moodName;
    pose.squashTarget = 0;
    pose.crouchTarget = 0;
    pose.turnOffset = 0;
    base.animate?.(t, pose);

    // Reaksi terhadap gerak dari luar (maskot yang ikut scroll): condong & sedikit memanjang
    const { vx, vy } = state.motion;
    pose.lean[1] += clamp(-vx / 2600, -0.22, 0.22);
    pose.lean[0] += clamp(vy / 5200, -0.1, 0.1);
    pose.squashTarget += clamp(Math.abs(vy) / 3800, 0, 0.1);

    if (state.action) {
      const action = state.action;
      action.dt = dt;
      action.time += dt;
      if (ACTIONS[action.name](action, pose, action.time)) {
        state.action = null;
        state.hop = 0;
        state.spin = 0;
        action.onDone?.();
      }
    }

    const mood = MOODS[pose.mood] ?? MOODS.neutral;

    // 2. Pegas menuju target
    state.hands.forEach((spring, i) => stepSpringVec(spring, pose.hands[i], 170, 19, dt));
    state.feet.forEach((spring, i) => stepSpringVec(spring, pose.feet[i], 260, 24, dt));
    state.poles.forEach((pole, i) => pole.lerp(tmp.fromArray(pose.poles[i]), 1 - Math.exp(-dt * 12)));
    stepSpringVec(state.lean, pose.lean, 90, 12, dt);
    stepSpring(state.turn, pose.turn + pose.turnOffset, 140, 15, dt);
    stepSpring(state.seat, pose.seat, 120, 18, dt);
    stepSpring(state.crouch, pose.crouchTarget, 160, 16, dt);
    stepSpring(state.squash, pose.squashTarget, 260, 13, dt);

    // Kedip: sesekali, kadang dua kali
    state.blinkIn -= dt;
    if (state.blinkIn <= 0) {
      state.blinkTime = 0;
      state.blinkIn = random() < 0.2 ? 0.28 : 2 + random() * 3.5;
    }
    let blink = 1;
    if (state.blinkTime >= 0) {
      state.blinkTime += dt;
      blink = state.blinkTime < 0.07 ? 1 - state.blinkTime / 0.07 : Math.min(1, (state.blinkTime - 0.07) / 0.08);
      blink = Math.max(0.06, blink);
      if (state.blinkTime > 0.15) state.blinkTime = -1;
    }

    // Lirikan: dari luar (kursor/elemen), dari pose, atau melirik-lirik sendiri saat diam
    let look = state.look ?? pose.look;
    if (!look) {
      state.glanceIn -= dt;
      if (state.glanceIn <= 0) {
        const away = state.glance[0] === 0 && state.glance[1] === 0;
        state.glance = away ? [(random() - 0.5) * 1.4, (random() - 0.4) * 0.8] : [0, 0];
        state.glanceIn = away ? 0.8 + random() * 1.2 : 2.5 + random() * 3;
      }
      look = state.glance;
    }
    stepSpringVec(state.pupil, look, 220, 22, dt);
    stepSpring(state.eye, mood.eye, 160, 18, dt);
    stepSpring(state.brow, mood.brow, 160, 16, dt);
    stepSpring(state.raise, mood.raise, 160, 16, dt);
    stepSpring(state.blush, Math.max(mood.blush, state.spice * 0.9), 60, 12, dt);
    setMouth(mood.mouth);
    state.mouthPop = Math.min(1, state.mouthPop + dt * 6);

    // Jambul tangkai bergoyang terlambat mengikuti gerakan badan
    const jiggleX = -state.squash.velocity * 0.08 - state.lean[0].velocity * 0.05 + clamp(vy / 9000, -0.12, 0.12);
    const jiggleZ = state.lean[1].velocity * 0.06 - state.turn.velocity * 0.02;
    stepSpringVec(state.stem, [jiggleX, jiggleZ], 120, 7, dt);

    // 3. Terapkan ke rig
    root.position.y = state.hop;
    root.rotation.y = state.spin;
    const s = state.squash.value;
    squash.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5);
    squash.position.y = -state.seat.value;
    hips.position.y = -state.crouch.value;
    body.rotation.set(state.lean[0].value, state.turn.value + state.pupil[0].value * 0.12, state.lean[1].value);
    const breath = Math.sin(t * 2.1) * 0.012;
    torso.scale.set(1 - breath * 0.4, 1 + breath, 1 - breath * 0.4);
    crown.rotation.set(state.stem[0].value, 0, state.stem[1].value);

    arms.forEach((arm, i) => {
      handTarget.set(state.hands[i][0].value, state.hands[i][1].value, state.hands[i][2].value);
      solveTwoBone(arm.shoulder, arm.elbow, ARM.upper, ARM.lower, handTarget, state.poles[i]);
    });
    legs.forEach((leg, i) => {
      handTarget.set(state.feet[i][0].value, state.feet[i][1].value + state.crouch.value, state.feet[i][2].value);
      poleTarget.set(leg.side * 0.15, 0.1, 1);
      solveTwoBone(leg.hip, leg.knee, LEG.upper, LEG.lower, handTarget, poleTarget);
      // sepatu tetap mendatar walaupun lutut menekuk
      leg.ankle.quaternion.copy(leg.hip.quaternion).multiply(leg.knee.quaternion).invert();
    });

    phone.visible = base.prop === "phone";
    pin.visible = base.prop === "pin";
    holder.quaternion.copy(arms[1].shoulder.quaternion).multiply(arms[1].elbow.quaternion).invert();

    const eyeOpen = state.eye.value * blink;
    eyes.forEach((eye) => {
      const style = mood.eyes;
      eye.open.visible = style === "open";
      eye.happy.visible = style === "happy";
      eye.closed.visible = style === "closed";
      eye.open.scale.set(1, Math.max(0.05, eyeOpen), 1);
      eye.pupil.position.x = state.pupil[0].value * 0.034;
      eye.pupil.position.y = state.pupil[1].value * 0.042;
    });
    brows.forEach((brow) => {
      brow.brow.rotation.z = -brow.side * state.brow.value;
      brow.brow.position.y = state.raise.value + (mood.eyes === "closed" ? -0.015 : 0);
    });

    const shape = state.mouthShape;
    smile.visible = shape === "smile" || shape === "frown" || shape === "flat" || shape === "lick";
    smile.rotation.z = shape === "frown" ? Math.PI : 0;
    smile.position.y = shape === "frown" ? 0.012 : -0.012;
    smile.scale.set(shape === "flat" ? 0.6 : 1, shape === "flat" ? 0.12 : 1, 1);
    grin.visible = shape === "grin" || shape === "tongue";
    grin.scale.setScalar(shape === "tongue" ? 0.85 : 1);
    ooh.visible = shape === "o";
    tongue.visible = shape === "grin" || shape === "tongue" || shape === "lick";
    if (shape === "grin") {
      tongue.position.set(0, -0.032, 0.012);
      tongue.scale.set(0.05, 0.026, 0.02);
      tongue.rotation.z = 0;
    } else if (shape === "tongue") {
      tongue.position.set(0.005, -0.075, 0.02);
      tongue.scale.set(0.048, 0.07 + Math.sin(t * 9) * 0.006, 0.024);
      tongue.rotation.z = 0.12;
    } else if (shape === "lick") {
      // jilat bibir seperti di logo
      tongue.position.set(0.07 + Math.sin(t * 5) * 0.012, -0.012, 0.02);
      tongue.scale.set(0.034, 0.024, 0.02);
      tongue.rotation.z = -0.5;
    }
    const pop = state.mouthPop;
    mouthInner.scale.set(pop, pop, 1);

    cheeks.forEach((cheek) => { cheek.material.opacity = clamp(state.blush.value, 0, 1) * 0.6; });

    sweat.visible = state.spice >= 0.5 || pose.mood === "sad";
    drop.position.y = -((t * 0.12) % 0.06);

    // Asap pedas keluar dari kepala
    if (state.spice >= 0.75 || pose.mood === "spicy") {
      state.steamIn -= dt;
      if (state.steamIn <= 0) {
        state.steamIn = 0.16;
        const side = random() < 0.5 ? -1 : 1;
        tmp.set(side * (0.22 + random() * 0.08), 1.62, 0.05);
        emitPuff(tmp.clone(), new THREE.Vector3(side * 0.25, 0.9 + random() * 0.3, 0), { life: 0.9, from: 0.05, to: 0.15, alpha: 0.85 });
      }
    }
    puffs.forEach((puff) => {
      if (puff.life <= 0) return;
      puff.age += dt;
      const k = puff.age / puff.life;
      if (k >= 1) {
        puff.life = 0;
        puff.mesh.visible = false;
        return;
      }
      puff.mesh.position.addScaledVector(puff.velocity, dt);
      puff.velocity.multiplyScalar(1 - dt * 1.5);
      puff.mesh.scale.setScalar(puff.from + (puff.to - puff.from) * k);
      puff.material.opacity = puff.alpha * (1 - k) * Math.min(1, k * 6);
    });
  }

  return {
    group: root,
    // material yang perlu ikut dipotong saat mode "mengintip dari balik kartu"
    clippable: [materials.body, materials.calyx, materials.stem, materials.stemCut, materials.limb, materials.shoe, materials.sole],
    get poseName() {
      return state.poseName;
    },
    get moodName() {
      return state.moodName;
    },
    get busy() {
      return state.action !== null;
    },
    get hopHeight() {
      return state.hop;
    },
    // tinggi mata saat ini (ikut turun saat duduk/jongkok), dipakai untuk menghitung arah lirikan
    get eyeHeight() {
      return FACE.eyeY + state.hop - state.seat.value - state.crouch.value;
    },
    setPose(name) {
      if (!POSES[name] || name === state.poseName) return;
      state.poseName = name;
      state.pose = POSES[name];
    },
    setMood(name) {
      if (!MOODS[name]) return;
      state.moodName = name;
    },
    // x, y: -1..1 (kanan/atas positif dari sudut pandang penonton). null = lirik sendiri.
    setLook(x, y) {
      state.look = x === null ? null : [clamp(x, -1, 1), clamp(y, -1, 1)];
    },
    setSpice(level) {
      state.spice = clamp(level, 0, 1);
    },
    setMotion(vx, vy) {
      state.motion.vx = vx;
      state.motion.vy = vy;
    },
    play,
    stop() {
      state.action = null;
      state.hop = 0;
      state.spin = 0;
    },
    // Langsung lompat ke pose akhir (dipakai saat animasi dimatikan)
    settle() {
      state.blinkTime = -1;
      state.blinkIn = Infinity;
      state.glance = [0, 0];
      state.glanceIn = Infinity;
      for (let i = 0; i < 90; i += 1) update(1 / 60);
    },
    update,
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      Object.values(materials).forEach((material) => material.dispose());
      puffs.forEach((puff) => puff.material.dispose());
    },
  };
}
