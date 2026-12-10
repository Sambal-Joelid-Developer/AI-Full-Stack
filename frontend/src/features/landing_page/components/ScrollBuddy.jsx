import { useEffect, useRef, useState } from "react";
import ChiliMascot from "../../../components/mascot/ChiliMascot";
import { baselineFraction } from "../../../components/mascot/framing";
import { onBuddy } from "../../../components/mascot/buddyEvents";
import { isIntroDone, onIntroDone } from "../../../components/mascot/introState";

// Maskot cabai yang ikut turun saat halaman digulir.
// Desktop: melompat dari section ke section dan berdiri/duduk di titik .buddy-spot tiap section,
//          sedikit tertinggal saat digulir lalu memantul balik ke tempatnya.
// HP/tablet: tidak ada ruang kosong untuk berdiri, jadi maskot cuma mengintip dari tepi bawah layar
//          dan ekspresinya berganti mengikuti section.

const DESKTOP_QUERY = "(min-width: 1024px)";

// key = nilai data-buddy-spot di section. Versi HP cuma memakai mood-nya (posenya selalu mengintip).
const STATIONS = {
  menu: { pose: "hungry", mood: "hungry" },
  riwayat: { pose: "sit", mood: "sleepy" },
  tentang: { pose: "point", mood: "proud" },
  cabang: { pose: "pin", mood: "happy" },
  faq: { pose: "ponder", mood: "think" },
  bantuan: { pose: "phone", mood: "happy" },
  footer: { pose: "wave", mood: "joy" },
};

function readStations() {
  return [...document.querySelectorAll("[data-buddy-spot]")].map((spot) => ({
    key: spot.dataset.buddySpot,
    spot,
    section: spot.closest("section, footer"),
  }));
}

// Section yang sedang dibaca = section yang memotong garis 55% tinggi layar.
// Di hero tidak ada stasiun (sudah ada cabai besar di sana), di dasar halaman pindah ke footer.
function findActiveStation(stations) {
  const scrolledToEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
  if (scrolledToEnd && stations.some((station) => station.key === "footer")) return "footer";
  const line = window.innerHeight * 0.55;
  const active = stations.find((station) => {
    if (station.key === "footer") return false;
    const rect = station.section.getBoundingClientRect();
    return rect.top <= line && rect.bottom > line;
  });
  return active?.key ?? null;
}

export default function ScrollBuddy() {
  const [desktop, setDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);
  const [introDone, setIntroDone] = useState(isIntroDone);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const handleChange = () => setDesktop(query.matches);
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (introDone) return undefined;
    return onIntroDone(() => setIntroDone(true));
  }, [introDone]);

  if (!introDone) return null;
  return desktop ? <StationBuddy /> : <DockBuddy />;
}

function StationBuddy() {
  const wrapRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const stations = readStations();
    const spots = new Map(stations.map((station) => [station.key, station.spot]));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const baseline = baselineFraction("full");

    // Posisi telapak kaki maskot dalam koordinat layar
    const body = { mode: "hidden", key: null, x: 0, y: 0, vx: 0, vy: 0, travel: null, leaveTime: 0 };
    const motion = { x: 0, y: 0, vx: 0, vy: 0 };
    let pending = null;
    let pendingSince = 0;
    let lastTime = performance.now();
    let frame = 0;
    let lookTimer = 0;

    const spotPoint = (key) => {
      const rect = spots.get(key).getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.bottom };
    };

    const arrive = (scene) => {
      const station = STATIONS[body.key];
      scene.setPose(station.pose);
      scene.setMood(station.mood);
      scene.setShadow(true);
      scene.clearLook();
    };

    const startDrop = (scene) => {
      const point = spotPoint(body.key);
      body.mode = "drop";
      body.x = point.x;
      body.y = -30;
      body.vy = 0;
      scene.setPose("stand");
      scene.setShadow(false);
      scene.play("air", { mood: "surprised" });
    };

    // Sesudah keluar layar: jatuh ke stasiun berikutnya, atau sembunyi kalau sudah kembali ke hero
    const afterLeave = (scene) => {
      if (body.key) startDrop(scene);
      else body.mode = "hidden";
    };

    const startLeave = (scene) => {
      const height = wrap.offsetHeight;
      const visible = body.y > -40 && body.y - height < window.innerHeight;
      if (!visible) {
        // sedang di luar layar (mis. habis scroll jauh), tidak perlu animasi lompat keluar
        afterLeave(scene);
        return;
      }
      body.mode = "leave";
      body.vy = -1900;
      body.leaveTime = 0;
      scene.setPose("stand");
      scene.setShadow(false);
      scene.play("air", { mood: "joy" });
    };

    const moveTo = (key, scene) => {
      body.key = key;

      if (reducedMotion) {
        if (!key) {
          body.mode = "hidden";
          return;
        }
        Object.assign(body, spotPoint(key), { mode: "perch" });
        arrive(scene);
        return;
      }

      if (!key) {
        if (body.mode !== "hidden") startLeave(scene);
        return;
      }
      if (body.mode === "hidden") {
        startDrop(scene);
        return;
      }
      if (body.mode === "leave" || body.mode === "drop") return; // lanjut, tujuan dibaca ulang tiap frame

      const point = spotPoint(key);
      const distance = Math.hypot(point.x - body.x, point.y - body.y);
      if (distance > window.innerHeight * 0.9) {
        // terlalu jauh untuk sekali lompat: keluar lewat atas, lalu jatuh di section tujuan
        startLeave(scene);
        return;
      }
      const duration = Math.min(1.05, 0.62 + distance / 1500);
      body.mode = "hop";
      body.travel = {
        time: 0,
        duration,
        fromX: body.x,
        fromDocY: body.y + window.scrollY,
        height: Math.min(200, 70 + distance * 0.3),
        airborne: false,
        arrived: false,
      };
      scene.setPose("stand");
      scene.setLook(point.x > body.x ? 0.7 : -0.7, -0.15);
      scene.play("hop", { inPlace: true, duration, dust: true });
    };

    const step = (scene, dt) => {
      if (body.mode === "drop") {
        const point = spotPoint(body.key);
        body.x += (point.x - body.x) * (1 - Math.exp(-dt * 10));
        body.vy += 2600 * dt;
        body.y += body.vy * dt;
        if (body.y >= point.y) {
          body.y = point.y;
          body.vx = 0;
          body.vy = 0;
          body.mode = "perch";
          arrive(scene);
          scene.play("land");
        }
      } else if (body.mode === "leave") {
        body.vy += 1200 * dt;
        body.y += body.vy * dt;
        body.leaveTime += dt;
        // batas waktu untuk jaga-jaga kalau lompatan tidak sampai keluar layar
        if (body.y < -40 || body.leaveTime > 1.4) afterLeave(scene);
      } else if (body.mode === "hop") {
        const travel = body.travel;
        travel.time += dt;
        const u = travel.time / travel.duration;
        const point = spotPoint(body.key);
        const fromY = travel.fromDocY - window.scrollY;
        if (u < 0.2) {
          body.x = travel.fromX;
          body.y = fromY;
        } else if (u < 0.8) {
          const k = (u - 0.2) / 0.6;
          if (!travel.airborne) {
            travel.airborne = true;
            scene.setShadow(false);
          }
          body.x = travel.fromX + (point.x - travel.fromX) * k;
          body.y = fromY + (point.y - fromY) * k - travel.height * 4 * k * (1 - k);
        } else {
          body.x = point.x;
          body.y = point.y;
          if (!travel.arrived) {
            travel.arrived = true;
            arrive(scene);
          }
        }
        if (u >= 1) {
          body.mode = "perch";
          body.vx = 0;
          body.vy = 0;
          body.travel = null;
        }
      } else if (body.mode === "perch") {
        // Pegas yang sedikit kurang redam: tertinggal saat digulir, lalu memantul ke tempatnya
        const point = spotPoint(body.key);
        if (reducedMotion) {
          body.x = point.x;
          body.y = point.y;
          return;
        }
        body.vx += ((point.x - body.x) * 170 - body.vx * 18) * dt;
        body.vy += ((point.y - body.y) * 170 - body.vy * 18) * dt;
        body.x += body.vx * dt;
        body.y += body.vy * dt;
        const lag = body.y - point.y;
        if (Math.abs(lag) > 110) body.y = point.y + Math.sign(lag) * 110;
      }
    };

    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const scene = sceneRef.current;
      if (!scene) return;

      // Ganti stasiun setelah section aktif stabil sebentar, supaya tidak loncat-loncat saat scroll cepat
      const active = findActiveStation(stations);
      if (active === body.key) {
        pending = null;
      } else if (active !== pending) {
        pending = active;
        pendingSince = now;
      } else if (now - pendingSince > 160) {
        pending = null;
        moveTo(active, scene);
      }

      step(scene, dt);

      if (body.mode === "hidden") {
        // digeser keluar layar supaya scene berhenti menggambar
        wrap.style.transform = "translate3d(-200vw, 0, 0)";
        return;
      }
      const width = wrap.offsetWidth;
      const height = wrap.offsetHeight;
      wrap.style.transform = `translate3d(${body.x - width / 2}px, ${body.y - height * (1 - baseline)}px, 0)`;

      // Kecepatan di layar dipakai maskot untuk condong dan memanjang
      if (dt > 0) {
        const blend = 1 - Math.exp(-dt * 12);
        motion.vx += ((body.x - motion.x) / dt - motion.vx) * blend;
        motion.vy += ((body.y - motion.y) / dt - motion.vy) * blend;
        scene.setMotion(motion.vx, motion.vy);
      }
      motion.x = body.x;
      motion.y = body.y;
    };
    frame = requestAnimationFrame(loop);

    // Melirik kursor selama kursor bergerak, kembali ke lirikan pose setelah diam
    const handlePointerMove = (event) => {
      const scene = sceneRef.current;
      if (event.pointerType !== "mouse" || body.mode !== "perch" || !scene) return;
      scene.lookAtClient(event.clientX, event.clientY);
      window.clearTimeout(lookTimer);
      lookTimer = window.setTimeout(() => sceneRef.current?.clearLook(), 2500);
    };
    window.addEventListener("pointermove", handlePointerMove);

    const stopReactions = onBuddy((reaction) => {
      if (body.mode === "perch") sceneRef.current?.play(reaction);
    });

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(lookTimer);
      window.removeEventListener("pointermove", handlePointerMove);
      stopReactions();
    };
  }, []);

  return (
    <div ref={wrapRef} className="buddy-station">
      <ChiliMascot onReady={(scene) => { sceneRef.current = scene; }} />
    </div>
  );
}

function DockBuddy() {
  const wrapRef = useRef(null);
  const [stationKey, setStationKey] = useState(null);
  const [action, setAction] = useState(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const stations = readStations();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let current = null;
    let pending = null;
    let pendingSince = 0;
    let lastTime = performance.now();
    let lastScroll = window.scrollY;
    let speed = 0;
    const dip = { value: 0, velocity: 0 };
    let frame = 0;

    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const active = findActiveStation(stations);
      if (active === current) {
        pending = null;
      } else if (active !== pending) {
        pending = active;
        pendingSince = now;
      } else if (now - pendingSince > 200) {
        pending = null;
        current = active;
        setStationKey(active);
        if (active) setAction({ name: "hop", key: now, height: 0.22, arms: false });
      }

      // Saat digulir cepat maskot merunduk ke balik tepi layar, lalu muncul lagi saat berhenti
      if (!reducedMotion && dt > 0) {
        const scrollSpeed = Math.abs(window.scrollY - lastScroll) / dt;
        speed += (scrollSpeed - speed) * (1 - Math.exp(-dt * 8));
        const target = Math.min(1, speed / 1800) * 0.5;
        dip.velocity += ((target - dip.value) * 140 - dip.velocity * 13) * dt;
        dip.value += dip.velocity * dt;
        wrap.style.setProperty("--dip", dip.value.toFixed(3));
      }
      lastScroll = window.scrollY;
    };
    frame = requestAnimationFrame(loop);

    const stopReactions = onBuddy((reaction) => {
      if (current) setAction({ name: reaction, key: performance.now() });
    });

    return () => {
      cancelAnimationFrame(frame);
      stopReactions();
    };
  }, []);

  const station = stationKey ? STATIONS[stationKey] : null;

  return (
    <div ref={wrapRef} className={`buddy-dock${station ? " buddy-dock--shown" : ""}`}>
      <ChiliMascot
        framing="peek"
        pose={stationKey === "footer" ? "wave" : "grip"}
        mood={station?.mood ?? "happy"}
        action={action}
      />
    </div>
  );
}
