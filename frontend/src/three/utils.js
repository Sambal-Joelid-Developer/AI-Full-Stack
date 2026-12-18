import { SimplexNoise } from "three/addons/math/SimplexNoise.js";

// Helper kecil untuk scene 3D: angka acak ber-seed (hasil selalu sama tiap reload),
// noise, easing, dan pegas sederhana untuk gerakan yang terasa "berbobot".

export function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const createNoise = (seed) => new SimplexNoise({ random: seededRandom(seed) });

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

// Pegas teredam: { value, velocity } ditarik ke target. Dipecah jadi langkah kecil supaya stabil.
export function stepSpring(spring, target, stiffness, damping, dt) {
  const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / steps;
  for (let i = 0; i < steps; i += 1) {
    spring.velocity += (-stiffness * (spring.value - target) - damping * spring.velocity) * h;
    spring.value += spring.velocity * h;
  }
  return spring.value;
}

// Seberapa jauh kotak scene sudah ter-scroll dari posisi awalnya (restTop = jarak kotak dari atas halaman),
// dihitung per satu tinggi layar: 0 = belum bergeser, 1 = sudah naik satu layar penuh.
export function scrollProgress(rect, viewportHeight, restTop = rect.top) {
  return clamp((restTop - rect.top) / viewportHeight, 0, 1);
}
