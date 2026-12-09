import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Model 3D cabai merah untuk hero landing page, versi 3D dari ChiliIllustration (SVG).
// Semua bentuk dibuat dari geometri three.js (tanpa file .glb), jadi bentuk & warna bisa diatur di sini.

const COLORS = {
  chili: "#d91f1f",
  calyx: "#087437",
  stem: "#0b8a45",
  stemCut: "#9fd49a",
};

const BODY_RADIUS = 0.33;

// Jalur badan cabai: pundak dekat tangkai (kanan atas) melengkung ke ujung (kiri bawah)
const BODY_POINTS = [
  [0.95, 0.98, 0],
  [0.6, 0.55, 0.04],
  [0.2, 0.02, 0.06],
  [-0.3, -0.5, 0.04],
  [-0.78, -0.82, 0],
  [-1.12, -0.86, -0.04],
];

// Ketebalan cabai di sepanjang badan: 0 = pundak, 1 = ujung lancip
function bodyProfile(t) {
  if (t < 0.05) return 0.7 + 0.3 * Math.sin((t / 0.05) * (Math.PI / 2));
  if (t < 0.45) return 1 - 0.12 * ((t - 0.05) / 0.4);
  return Math.max(0.02, 0.88 * (1 - ((t - 0.45) / 0.55) ** 1.5));
}

function createBody(material, path) {
  const tubularSegments = 160;
  const radialSegments = 36;
  let geometry = new THREE.TubeGeometry(path, tubularSegments, BODY_RADIUS, radialSegments, false);

  // Tabung biasa dibentuk ulang: tiap ring diperkecil sesuai profil,
  // ditambah 3 lekukan halus seperti cabai asli (makin hilang ke arah ujung)
  const position = geometry.attributes.position;
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  for (let i = 0; i <= tubularSegments; i += 1) {
    const t = i / tubularSegments;
    path.getPointAt(t, center);
    for (let j = 0; j <= radialSegments; j += 1) {
      const angle = (j / radialSegments) * Math.PI * 2;
      const lobe = 1 + 0.05 * Math.cos(angle * 3) * (1 - t);
      const index = i * (radialSegments + 1) + j;
      vertex.fromBufferAttribute(position, index).sub(center)
        .multiplyScalar(bodyProfile(t) * lobe).add(center);
      position.setXYZ(index, vertex.x, vertex.y, vertex.z);
    }
  }

  // Gabungkan vertex di sambungan tabung supaya tidak muncul garis bayangan
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  geometry = mergeVertices(geometry);
  geometry.computeVertexNormals();

  return new THREE.Mesh(geometry, material);
}

function createCalyx(material) {
  const capAngle = Math.PI * 0.42;
  const geometry = new THREE.SphereGeometry(0.34, 48, 16, 0, Math.PI * 2, 0, capAngle);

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

  return new THREE.Mesh(geometry, material);
}

function createStem(materials, base, backward) {
  const group = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3(1, 0, 0);

  const curve = new THREE.CatmullRomCurve3([
    base.clone(),
    base.clone().addScaledVector(backward, 0.2).addScaledVector(up, 0.04),
    base.clone().addScaledVector(backward, 0.32).addScaledVector(up, 0.2).addScaledVector(right, 0.1),
    base.clone().addScaledVector(backward, 0.3).addScaledVector(up, 0.34).addScaledVector(right, 0.3),
  ]);

  const tubularSegments = 32;
  const radialSegments = 14;
  const geometry = new THREE.TubeGeometry(curve, tubularSegments, 0.07, radialSegments, false);

  // Tangkai sedikit mengecil ke ujung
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

  // Bekas potongan di ujung tangkai
  const cut = new THREE.Mesh(new THREE.CircleGeometry(0.07 * 0.7, 16), materials.stemCut);
  cut.position.copy(curve.getPointAt(1));
  cut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(1));
  group.add(cut);

  return group;
}

export function createChili() {
  const materials = {
    chili: new THREE.MeshPhysicalMaterial({
      color: COLORS.chili,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    calyx: new THREE.MeshStandardMaterial({ color: COLORS.calyx, roughness: 0.55, side: THREE.DoubleSide }),
    stem: new THREE.MeshStandardMaterial({ color: COLORS.stem, roughness: 0.5 }),
    stemCut: new THREE.MeshStandardMaterial({ color: COLORS.stemCut, roughness: 0.8 }),
  };

  const chili = new THREE.Group();
  const path = new THREE.CatmullRomCurve3(BODY_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  chili.add(createBody(materials.chili, path));

  // Kelopak menutup pundak cabai, menghadap ke arah tangkai
  const shoulder = path.getPointAt(0);
  const backward = path.getTangentAt(0).negate();
  const calyx = createCalyx(materials.calyx);
  calyx.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), backward);
  calyx.scale.set(1, 0.75, 1);
  calyx.position.copy(shoulder).addScaledVector(backward, -0.08);
  chili.add(calyx);

  chili.add(createStem(materials, shoulder.clone().addScaledVector(backward, 0.16), backward));

  // Titik tengah model dipindah ke (0, 0, 0) supaya putarannya pas di tengah
  const box = new THREE.Box3().setFromObject(chili);
  chili.position.sub(box.getCenter(new THREE.Vector3()));
  const group = new THREE.Group();
  group.add(chili);

  return {
    group,
    dispose() {
      group.traverse((child) => child.geometry?.dispose());
      Object.values(materials).forEach((material) => material.dispose());
    },
  };
}
