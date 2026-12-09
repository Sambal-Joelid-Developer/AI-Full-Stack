import { useEffect, useRef, useState } from "react";
import { ChiliIllustration } from "./index";

// Cabai 3D di dalam lingkaran hero. three.js dimuat terpisah (lazy) supaya bundle awal tetap ringan.
// Kalau WebGL tidak tersedia, kembali ke ilustrasi cabai SVG.
export default function HeroChili3D() {
  const stageRef = useRef(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let scene = null;
    let cancelled = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    import("../three/chiliScene")
      .then(({ createChiliScene }) => {
        if (cancelled || !stageRef.current) return;
        scene = createChiliScene(stageRef.current, { reducedMotion });
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      scene?.dispose();
    };
  }, []);

  if (status === "error") return <ChiliIllustration />;

  return (
    <div
      ref={stageRef}
      className={`hero-chili-3d${status === "ready" ? " hero-chili-3d--ready" : ""}`}
      role="img"
      aria-label="Cabai merah 3D Sambal Joelid. Geser ke kiri atau kanan untuk memutar."
    />
  );
}
