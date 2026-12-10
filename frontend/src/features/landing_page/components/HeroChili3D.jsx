import { useEffect, useRef, useState } from "react";
import { ChiliIllustration } from "./index";

// Cabai 3D di atas cobek dalam lingkaran hero. three.js dimuat terpisah (lazy) supaya bundle awal tetap ringan.
// Klik / Enter / Spasi untuk mengulek. Kalau WebGL tidak tersedia, kembali ke ilustrasi cabai SVG.
export default function HeroChili3D() {
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const [status, setStatus] = useState("loading");
  const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    let cancelled = false;

    import("../three/chiliScene")
      .then(({ createChiliScene }) => {
        if (cancelled || !stageRef.current) return;
        sceneRef.current = createChiliScene(stageRef.current, { reducedMotion });
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [reducedMotion]);

  const handleKeyDown = (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    sceneRef.current?.ulek();
  };

  if (status === "error") return <ChiliIllustration />;

  const className = `hero-chili-3d${status === "ready" ? " hero-chili-3d--ready" : ""}`;

  if (reducedMotion) {
    return (
      <div
        ref={stageRef}
        className={className}
        role="img"
        aria-label="Cabai merah 3D di atas cobek berisi sambal. Geser untuk memutar cobek."
      />
    );
  }

  return (
    <div
      ref={stageRef}
      className={className}
      role="button"
      tabIndex={0}
      aria-label="Cabai merah 3D di atas cobek. Tekan untuk mengulek cabai ke dalam sambal, geser untuk memutar cobek."
      onKeyDown={handleKeyDown}
    />
  );
}
