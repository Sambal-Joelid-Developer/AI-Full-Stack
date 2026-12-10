import * as THREE from "three";
import { createNoise, seededRandom, smoothstep } from "../../../three/utils";

// Cobek batu, ulekan, permukaan sambal, dan cipratan sambal.
// Satuan scene: cobek berdiri di lantai (y = 0) dengan jari-jari luar sekitar 1.

export const SAMBAL_LEVEL = 0.34;
const SAMBAL_RADIUS = 0.8;
const COBEK_RADIUS = 1.03;

// Profil cobek (jari-jari, tinggi), urut dari dasar luar, dinding luar, bibir, dinding dalam, sampai dasar dalam
const COBEK_PROFILE = [
  [0, 0], [0.6, 0], [0.7, 0.012], [0.76, 0.045], [0.86, 0.12], [0.96, 0.24], [1.02, 0.35], [1.03, 0.41],
  [1.01, 0.455], [0.97, 0.47], [0.92, 0.455], [0.86, 0.4], [0.74, 0.31], [0.55, 0.23], [0.3, 0.19], [0, 0.18],
];

// Profil ulekan dari ujung penggerus (y = 0) sampai pangkal gagang
const ULEKAN_PROFILE = [
  [0, 0], [0.09, 0.004], [0.14, 0.025], [0.165, 0.07], [0.16, 0.14], [0.135, 0.28],
  [0.11, 0.48], [0.1, 0.66], [0.105, 0.8], [0.11, 0.88], [0.095, 0.95], [0.055, 0.985], [0, 0.995],
];

function smoothProfile(points, samples) {
  const curve = new THREE.CatmullRomCurve3(points.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, "centripetal");
  return curve.getSpacedPoints(samples).map((point) => new THREE.Vector2(Math.max(0, point.x), Math.max(0, point.y)));
}

// Batu tidak pernah bulat sempurna: geser sedikit tiap vertex ke luar/dalam
function roughenStone(geometry, noise, amount) {
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    vertex.fromBufferAttribute(position, i);
    const radius = Math.hypot(vertex.x, vertex.z);
    if (radius < 0.01) continue;
    const scale = (radius + noise.noise3d(vertex.x * 2.2, vertex.y * 2.2, vertex.z * 2.2) * amount) / radius;
    position.setXYZ(i, vertex.x * scale, vertex.y, vertex.z * scale);
  }
  geometry.computeVertexNormals();
}

// Tekstur batu cobek: bercak, pori-pori gelap, dan bintik terang. Digambar menyambung di semua tepi.
function createStoneTextures() {
  const random = seededRandom(17);
  const width = 512;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.fillStyle = "#8d8781";
  context.fillRect(0, 0, width, height);

  const drawWrapped = (x, y, draw) => {
    [-width, 0, width].forEach((dx) => [-height, 0, height].forEach((dy) => draw(x + dx, y + dy)));
  };

  for (let i = 0; i < 220; i += 1) {
    const x = random() * width;
    const y = random() * height;
    const radius = 8 + random() * 28;
    const tone = random() < 0.55 ? "30, 26, 22" : "240, 235, 225";
    const alpha = 0.04 + random() * 0.08;
    drawWrapped(x, y, (cx, cy) => {
      const gradient = context.createRadialGradient(cx, cy, 0, cx, cy, radius);
      gradient.addColorStop(0, `rgba(${tone}, ${alpha})`);
      gradient.addColorStop(1, `rgba(${tone}, 0)`);
      context.fillStyle = gradient;
      context.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    });
  }

  for (let i = 0; i < 2800; i += 1) {
    const x = random() * width;
    const y = random() * height;
    const isPore = random() < 0.75;
    const radius = isPore ? 0.5 + random() * 1.5 : 0.4 + random() * 0.8;
    context.fillStyle = isPore
      ? `rgba(18, 16, 14, ${0.35 + random() * 0.5})`
      : `rgba(240, 236, 228, ${0.25 + random() * 0.35})`;
    drawWrapped(x, y, (cx, cy) => {
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.fill();
    });
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(canvas);
  [map, bumpMap].forEach((texture) => {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 2);
    texture.anisotropy = 4;
  });
  return { map, bumpMap };
}

export function createStoneMaterials() {
  const { map, bumpMap } = createStoneTextures();
  const cobek = new THREE.MeshStandardMaterial({ color: "#5f5852", map, bumpMap, bumpScale: 2.5, roughness: 0.93 });
  const ulekan = new THREE.MeshStandardMaterial({ color: "#716961", map, bumpMap, bumpScale: 2, roughness: 0.88 });
  return {
    cobek,
    ulekan,
    dispose() {
      [cobek, ulekan, map, bumpMap].forEach((item) => item.dispose());
    },
  };
}

export function createCobek(stone) {
  const geometry = new THREE.LatheGeometry(smoothProfile(COBEK_PROFILE, 90), 96);
  roughenStone(geometry, createNoise(3), 0.014);
  return new THREE.Mesh(geometry, stone.cobek);
}

// Titik (0, 0, 0) ulekan ada di ujung penggerus, gagangnya mengarah ke +Y
export function createUlekan(stone) {
  const geometry = new THREE.LatheGeometry(smoothProfile(ULEKAN_PROFILE, 50), 40);
  roughenStone(geometry, createNoise(5), 0.008);
  return new THREE.Mesh(geometry, stone.ulekan);
}

export function createSambal() {
  const noise = createNoise(9);
  const random = seededRandom(9);
  const geometry = new THREE.RingGeometry(0.001, SAMBAL_RADIUS, 96, 28);
  geometry.rotateX(-Math.PI / 2);

  const position = geometry.attributes.position;
  const count = position.count;
  const polar = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    polar[i * 2] = Math.hypot(position.getX(i), position.getZ(i));
    polar[i * 2 + 1] = Math.atan2(position.getZ(i), position.getX(i));
  }
  const colors = new Float32Array(count * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.34,
    clearcoat: 0.85,
    clearcoatRoughness: 0.22,
  });
  const surface = new THREE.Mesh(geometry, material);

  // Biji cabai yang ikut berputar saat sambal diulek
  const seedCount = 36;
  const seedMaterial = new THREE.MeshStandardMaterial({ color: "#f1dca5", roughness: 0.45 });
  const seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 10, 6), seedMaterial, seedCount);
  const seedData = Array.from({ length: seedCount }, () => ({
    radius: Math.sqrt(random()) * SAMBAL_RADIUS * 0.72,
    angle: random() * Math.PI * 2,
    spin: random() * Math.PI,
  }));

  const group = new THREE.Group();
  group.add(surface, seeds);

  const palette = {
    base: new THREE.Color("#a81f17"),
    chunk: new THREE.Color("#e0582b"),
    deep: new THREE.Color("#5e120d"),
    herb: new THREE.Color("#5f8f26"),
  };
  const color = new THREE.Color();
  const dummy = new THREE.Object3D();
  const sample = { height: 0, chunk: 0, herb: 0 };
  const ripples = [];
  let swirl = 0;
  let dirty = true;

  // Bentuk permukaan: cembung di tengah, bergumpal kasar, dan bisa berpusar (swirl) dari tengah
  const sampleSurface = (radius, angle) => {
    const a = angle - swirl * (1 - radius / SAMBAL_RADIUS);
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    sample.chunk = noise.noise(x * 3.2, z * 3.2);
    sample.herb = noise.noise(x * 14 + 40, z * 14 + 40);
    const fine = noise.noise(x * 9 + 5, z * 9 + 5);
    const inner = smoothstep(SAMBAL_RADIUS, SAMBAL_RADIUS * 0.82, radius);
    const dome = 0.06 * (1 - (radius / SAMBAL_RADIUS) ** 2);
    sample.height = SAMBAL_LEVEL + dome + (sample.chunk * 0.032 + fine * 0.011) * (0.35 + 0.65 * inner);
    return sample;
  };

  // Riak dari titik jatuhnya cabai: cekungan sesaat di tengah lalu gelombang melebar
  const rippleAt = (x, z, time) => {
    let offset = 0;
    ripples.forEach((ripple) => {
      const age = time - ripple.start;
      const distance = Math.hypot(x - ripple.x, z - ripple.z);
      const front = distance - age * 1.1;
      offset += ripple.strength * Math.exp(-age * 2.8)
        * (Math.exp(-front * front * 60) - 0.6 * Math.exp(-distance * distance * 40) * Math.exp(-age * 6));
    });
    return offset;
  };

  return {
    group,
    surface,
    get swirl() {
      return swirl;
    },
    setSwirl(value) {
      if (value === swirl) return;
      swirl = value;
      dirty = true;
    },
    addRipple(x, z, strength, time) {
      ripples.push({ x, z, strength, start: time });
    },
    update(time) {
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        if (time - ripples[i].start > 1.6) ripples.splice(i, 1);
      }
      const rippling = ripples.length > 0;
      if (!dirty && !rippling) return;
      dirty = rippling;

      for (let i = 0; i < count; i += 1) {
        const radius = polar[i * 2];
        const angle = polar[i * 2 + 1];
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const { height, chunk, herb } = sampleSurface(radius, angle);
        position.setY(i, height + rippleAt(x, z, time));

        color.copy(palette.base);
        if (chunk > 0.25) color.lerp(palette.chunk, smoothstep(0.25, 0.75, chunk));
        else if (chunk < -0.2) color.lerp(palette.deep, smoothstep(-0.2, -0.75, chunk));
        if (herb > 0.72) color.lerp(palette.herb, smoothstep(0.72, 0.85, herb));
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }
      position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
      geometry.computeVertexNormals();

      seedData.forEach((seed, index) => {
        const angle = seed.angle + swirl * (1 - seed.radius / SAMBAL_RADIUS);
        const x = Math.cos(angle) * seed.radius;
        const z = Math.sin(angle) * seed.radius;
        dummy.position.set(x, sampleSurface(seed.radius, angle).height + rippleAt(x, z, time) + 0.004, z);
        dummy.rotation.set(0, seed.spin + angle, 0);
        dummy.scale.set(1, 0.35, 0.7);
        dummy.updateMatrix();
        seeds.setMatrixAt(index, dummy.matrix);
      });
      seeds.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      seeds.geometry.dispose();
      seedMaterial.dispose();
    },
  };
}

// Tinggi permukaan atas cobek (bibir) pada jari-jari tertentu, untuk tetes sambal yang mendarat di sana
function rimHeightAt(radius) {
  if (radius < 0.86) return THREE.MathUtils.mapLinear(radius, SAMBAL_RADIUS, 0.86, SAMBAL_LEVEL + 0.01, 0.4);
  if (radius < 0.97) return THREE.MathUtils.mapLinear(radius, 0.86, 0.97, 0.4, 0.47);
  return THREE.MathUtils.mapLinear(radius, 0.97, COBEK_RADIUS, 0.47, 0.41);
}

// Tetes sambal yang muncrat: terbang, lalu jatuh lagi ke sambal, menempel di bibir cobek, atau di lantai
export function createSplash() {
  const random = seededRandom(23);
  const count = 48;
  const material = new THREE.MeshPhysicalMaterial({ color: "#b3221a", roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.2 });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 12, 8), material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;

  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  const drops = Array.from({ length: count }, () => ({
    state: "idle",
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    size: 1,
    age: 0,
  }));

  const writeMatrices = () => {
    drops.forEach((drop, index) => {
      dummy.position.copy(drop.position);
      dummy.quaternion.identity();
      if (drop.state === "idle") {
        dummy.scale.setScalar(0);
      } else if (drop.state === "flying") {
        // Tetes yang melesat sedikit memanjang searah geraknya
        const speed = drop.velocity.length();
        dummy.quaternion.setFromUnitVectors(up, direction.copy(drop.velocity).divideScalar(speed || 1));
        dummy.scale.set(drop.size, drop.size * (1 + speed * 0.12), drop.size);
      } else {
        const fade = 1 - smoothstep(0.8, 1.5, drop.age);
        dummy.scale.set(1.5 * drop.size * fade, 0.4 * drop.size * fade, 1.5 * drop.size * fade);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  writeMatrices();

  const land = (drop, height) => {
    drop.position.y = height;
    drop.state = "landed";
    drop.age = 0;
  };

  return {
    mesh,
    burst(origin, amount, power) {
      let spawned = 0;
      drops.forEach((drop) => {
        if (spawned >= amount || drop.state !== "idle") return;
        const angle = random() * Math.PI * 2;
        const speed = power * (0.45 + random() * 1.05);
        drop.state = "flying";
        drop.size = 0.6 + random() * 0.7;
        drop.position.set(origin.x + Math.cos(angle) * 0.06, origin.y, origin.z + Math.sin(angle) * 0.06);
        drop.velocity.set(Math.cos(angle) * speed, power * (1.3 + random() * 1.3), Math.sin(angle) * speed);
        spawned += 1;
      });
    },
    update(dt) {
      drops.forEach((drop) => {
        if (drop.state === "flying") {
          drop.velocity.y -= 7.5 * dt;
          drop.position.addScaledVector(drop.velocity, dt);
          if (drop.velocity.y >= 0) return;
          const radius = Math.hypot(drop.position.x, drop.position.z);
          if (radius < SAMBAL_RADIUS) {
            if (drop.position.y <= SAMBAL_LEVEL + 0.03) drop.state = "idle";
          } else if (radius < COBEK_RADIUS) {
            if (drop.position.y <= rimHeightAt(radius)) land(drop, rimHeightAt(radius));
          } else if (drop.position.y <= 0.012) {
            land(drop, 0.012);
          }
        } else if (drop.state === "landed") {
          drop.age += dt;
          if (drop.age > 1.5) drop.state = "idle";
        }
      });
      writeMatrices();
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
