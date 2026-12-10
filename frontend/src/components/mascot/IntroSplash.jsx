import { useCallback, useEffect, useRef, useState } from "react";
import { stageBounds } from "./framing";
import { isIntroDone, markIntroDone } from "./introState";
import "./IntroSplash.css";

// Animasi pembuka, sekali per sesi: cabai jatuh dan mendarat di atas tulisan "Sambal Joelid",
// melambai, lalu melompat keluar sambil menarik tirai hijau ke atas. Klik, sentuh, gulir,
// atau tekan tombol apa saja untuk langsung membuka tirai.

const STAGE_HEIGHT = 0.34;
const TITLE = "Sambal Joelid";
const TITLE_CENTER = (TITLE.length - 1) / 2;

// Garis pijakan maskot dari atas layar; tulisan judul diletakkan tepat di garis ini
const stage = stageBounds(STAGE_HEIGHT);
const FLOOR = stage.maxY / (stage.maxY - stage.minY);

export default function IntroSplash() {
  const [active, setActive] = useState(() => !isIntroDone());
  const handleFinish = useCallback(() => setActive(false), []);

  if (!active) return null;
  return <IntroCurtain onFinish={handleFinish} />;
}

function IntroCurtain({ onFinish }) {
  const stageRef = useRef(null);
  const [phase, setPhase] = useState("enter");

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("intro-lock");

    let disposed = false;
    let scene = null;
    let landed = false;
    let leaving = false;
    const timers = [];
    const later = (callback, ms) => timers.push(window.setTimeout(callback, ms));

    const finish = () => {
      if (disposed) return;
      markIntroDone();
      onFinish();
    };

    // Tirai naik; waktu finish disamakan dengan durasi transisi di CSS
    const leave = (quick) => {
      if (leaving) return;
      leaving = true;
      setPhase(quick ? "skip" : "exit");
      scene?.play("leap", { until: 4.6 });
      later(finish, quick ? 480 : 980);
    };

    const land = (waveFor) => {
      landed = true;
      setPhase("landed");
      later(() => leave(false), waveFor);
    };

    import("../../three/mascotScene")
      .then(({ createMascotScene }) => {
        if (disposed || landed || leaving || !stageRef.current) return;
        scene = createMascotScene(stageRef.current, { framing: "stage", stageHeight: STAGE_HEIGHT });
        scene.setMood("surprised");
        scene.play("drop", {
          height: 5.2,
          onLand: () => {
            if (leaving) return;
            land(1050);
            later(() => scene.play("wave", { duration: 0.85, mood: "joy" }), 160);
          },
        });
      })
      .catch(() => {});

    // three.js lambat dimuat atau WebGL tidak ada: tulisan tetap tampil sebentar lalu tirai dibuka
    later(() => {
      if (!scene && !leaving) land(650);
    }, 1100);

    const skip = () => leave(true);
    const skipEvents = ["pointerdown", "keydown", "wheel", "touchstart"];
    skipEvents.forEach((name) => window.addEventListener(name, skip, { passive: true }));

    return () => {
      disposed = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      skipEvents.forEach((name) => window.removeEventListener(name, skip));
      root.classList.remove("intro-lock");
      scene?.dispose();
    };
  }, [onFinish]);

  return (
    <div className={`intro-curtain intro-curtain--${phase}`} style={{ "--floor": FLOOR }} aria-hidden="true">
      <div className="intro-grid" />
      <div className="intro-word">
        <p className="intro-title">
          {[...TITLE].map((letter, index) => (
            <span key={index} style={{ "--ripple": Math.abs(index - TITLE_CENTER) }}>
              {letter === " " ? " " : letter}
            </span>
          ))}
        </p>
        <p className="intro-tagline">Pedasnya bikin balik lagi.</p>
      </div>
      <div ref={stageRef} className="intro-stage" />
    </div>
  );
}
