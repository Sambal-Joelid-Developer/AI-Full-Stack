import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp, createNoise, smoothstep } from "./utils";

// Generator cabai 3D. Dipakai untuk cabai besar di hero, cabai rawit di samping cobek,
// dan badan maskot; bedanya cuma jalur badan, ketebalan, warna, dan ukuran kelopak.
// Semua dibuat dari geometri three.js (tanpa file .glb).

export const CHILI_PRESETS = {
  hero: {
    // pundak dekat tangkai (kanan atas) melengkung ke ujung (kiri bawah)
    points: [[0.95, 0.98, 0], [0.6, 0.55, 0.04], [0.2, 0.02, 0.06], [-0.3, -0.5, 0.04], [-0.78, -0.82, 0], [-1.12, -0.86, -0.04]],
    radius: 0.33,
    color: "#d8191c",
    deepColor: "#8c0c12",
    calyxRadius: 0.34,
    stemRadius: 0.07,
    stemLength: 1,
    seed: 7,
  },
  rawitGreen: {
    points: [[0.46, 0.06, 0], [0.18, 0.04, 0.02], [-0.1, -0.03, 0.01], [-0.4, 0.02, 0]],
    radius: 0.085,
    color: "#46a23a",
    deepColor: "#1d5a1b",
    calyxRadius: 0.095,
    stemRadius: 0.022,
    stemLength: 1.6,
    seed: 21,
  },
  rawitRed: {
    points: [[0.44, -0.05, 0], [0.16, 0.02, 0.02], [-0.12, 0.05, 0], [-0.42, -0.01, -0.01]],
    radius: 0.08,
    color: "#ee4b1d",
    deepColor: "#a31a10",
    calyxRadius: 0.09,
    stemRadius: 0.02,
    stemLength: 1.6,
    seed: 33,
  },
};

// Ketebalan cabai di sepanjang badan: 0 = pundak, 1 = ujung lancip
function bodyProfile(t) {
  if (t < 0.05) return 0.7 + 0.3 * Math.sin((t / 0.05) * (Math.PI / 2));
  if (t < 0.45) return 1 - 0.12 * ((t - 0.05) / 0.4);
  return Math.max(0.02, 0.88 * (1 - ((t - 0.45) / 0.55) ** 1.5));
}

// preset.profile dan preset.lobes opsional, dipakai maskot yang badannya lebih bulat
export function createBodyGeometry(path, preset, noise) {
  const profile = preset.profile ?? bodyProfile;
  const lobes = preset.lobes ?? 0.05;
  const tubularSegments = 160;
  const radialSegments = 36;
  let geometry = new THREE.TubeGeometry(path, tubularSegments, preset.radius, radialSegments, false);

  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const baseColor = new THREE.Color(preset.color);
  const deepColor = new THREE.Color(preset.deepColor);
  const color = new THREE.Color();
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    path.getPointAt(t, center);
    for (let j = 0; j <= radialSegments; j += 1) {
      const angle = (j / radialSegments) * Math.PI * 2;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);

      // 3 lekukan halus di pundak, kerutan dekat tangkai, dan permukaan yang tidak rata sempurna
      const lobe = lobes * Math.cos(angle * 3) * (1 - t);
      const wrinkle = noise.noise3d(t * 14, ca * 1.5, sa * 1.5) * 0.035 * (1 - smoothstep(0.05, 0.3, t));
      const uneven = noise.noise3d(t * 4 + 10, ca, sa) * 0.02;
      const scale = profile(t) * (1 + lobe + wrinkle + uneven);

      const index = i * (radialSegments + 1) + j;
      vertex.fromBufferAttribute(position, index).sub(center).multiplyScalar(scale).add(center);
      position.setXYZ(index, vertex.x, vertex.y, vertex.z);

      // Warna lebih tua ke arah ujung dan di pundak, dengan belang tipis
      const darken = smoothstep(0.55, 1, t) * 0.75
        + (1 - smoothstep(0, 0.1, t)) * 0.35
        + noise.noise3d(t * 6 + 30, ca * 0.8, sa * 0.8) * 0.08;
      color.copy(baseColor).lerp(deepColor, clamp(darken, 0, 1));
      colors[index * 3] = color.r;
      colors[index * 3 + 1] = color.g;
      colors[index * 3 + 2] = color.b;
    }
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  // Gabungkan vertex di sambungan tabung supaya tidak muncul garis bayangan
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  geometry = mergeVertices(geometry);
  geometry.computeVertexNormals();
  return geometry;
}

export function createCalyxGeometry(radius) {
  const capAngle = Math.PI * 0.42;
  const geometry = new THREE.SphereGeometry(radius, 48, 16, 0, Math.PI * 2, 0, capAngle);

  // Tepi tudung ditarik jadi 5 kelopak yang menjuntai ke pundak cabai
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  const spherical = new THREE.Spherical();
  for (let i = 0; i < position.count; i += 1) {
    spherical.setFromVector3(vertex.fromBufferAttribute(position, i));
    const edge = (spherical.phi / capAngle) ** 3;
    const petal = 0.5 + 0.5 * Math.cos(spherical.theta * 5);
    spherical.phi *= 1 + 0.45 * edge * petal;
    vertex.setFromSpherical(spherical);
    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Tangkai dari kurva bebas: tabung yang sedikit mengecil ke ujung, plus bekas potongan di ujungnya
export function createStemMesh(curve, radius, materials) {
  const group = new THREE.Group();
  const tubularSegments = 32;
  const radialSegments = 14;
  const geometry = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);

  const position = geometry.attributes.position;
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    for (let j = 0; j <= radialSegments; j += 1) {
      const index = i * (radialSegments + 1) + j;
      vertex.fromBufferAttribute(position, index).sub(center).multiplyScalar(1 - 0.3 * t).add(center);
      position.setXYZ(index, vertex.x, vertex.y, vertex.z);
    }
  }
  geometry.computeVertexNormals();
  group.add(new THREE.Mesh(geometry, materials.stem));

  const cut = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.7, 16), materials.stemCut);
  cut.position.copy(curve.getPointAt(1));
  cut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(1));
  group.add(cut);

  return group;
}

function createStem(preset, materials, base, backward) {
  const size = (preset.calyxRadius / 0.34) * preset.stemLength;
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3(1, 0, 0);

  const curve = new THREE.CatmullRomCurve3([
    base.clone(),
    base.clone().addScaledVector(backward, 0.2 * size).addScaledVector(up, 0.04 * size),
    base.clone().addScaledVector(backward, 0.32 * size).addScaledVector(up, 0.2 * size).addScaledVector(right, 0.1 * size),
    base.clone().addScaledVector(backward, 0.3 * size).addScaledVector(up, 0.34 * size).addScaledVector(right, 0.3 * size),
  ]);
  return createStemMesh(curve, preset.stemRadius, materials);
}

// Material cabai: badan mengilap (warna dari vertex color), kelopak, tangkai, dan bekas potongan tangkai
export function createChiliMaterials() {
  return {
    body: new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.24,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    }),
    calyx: new THREE.MeshStandardMaterial({ color: "#1f7a35", roughness: 0.6, side: THREE.DoubleSide }),
    stem: new THREE.MeshStandardMaterial({ color: "#3f8a35", roughness: 0.55 }),
    stemCut: new THREE.MeshStandardMaterial({ color: "#c4d99a", roughness: 0.85 }),
  };
}

export function createChili(preset) {
  const noise = createNoise(preset.seed);
  const materials = createChiliMaterials();

  const chili = new THREE.Group();
  const path = new THREE.CatmullRomCurve3(preset.points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  chili.add(new THREE.Mesh(createBodyGeometry(path, preset, noise), materials.body));

  // Kelopak menutup pundak cabai, menghadap ke arah tangkai
  const shoulder = path.getPointAt(0);
  const backward = path.getTangentAt(0).negate();
  const calyxScale = preset.calyxRadius / 0.34;
  const calyx = new THREE.Mesh(createCalyxGeometry(preset.calyxRadius), materials.calyx);
  calyx.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), backward);
  calyx.scale.set(1, 0.75, 1);
  calyx.position.copy(shoulder).addScaledVector(backward, -0.08 * calyxScale);
  chili.add(calyx);

  chili.add(createStem(preset, materials, shoulder.clone().addScaledVector(backward, 0.16 * calyxScale), backward));

  // Titik tengah model dipindah ke (0, 0, 0) supaya putarannya pas di tengah
  const center = new THREE.Box3().setFromObject(chili).getCenter(new THREE.Vector3());
  chili.position.sub(center);
  const group = new THREE.Group();
  group.add(chili);

  return {
    group,
    materials: Object.values(materials),
    dispose() {
      group.traverse((child) => child.geometry?.dispose());
      Object.values(materials).forEach((material) => material.dispose());
    },
  };
}
