import { useEffect, useRef, useState } from "react";
import "./mascot.css";

// Maskot cabai 3D yang dipakai di landing, login/daftar, dan sidebar dashboard.
// three.js dimuat terpisah (lazy) supaya bundle awal tetap ringan. Maskot cuma hiasan,
// jadi kalau WebGL tidak tersedia komponen ini tidak menampilkan apa-apa.
//
// look   : null (melirik sendiri), "cursor" (ikut kursor, kembali sendiri saat kursor diam),
//          atau [clientX, clientY] untuk melihat satu titik di layar
// action : { name, key, ...opsi } aksi sekali jalan; ganti key untuk memutar ulang aksi yang sama
// onReady: menerima objek scene (lihat three/mascotScene.js), dan null saat scene dibuang
export default function ChiliMascot({
  framing = "full",
  pose = "stand",
  mood = "neutral",
  spice = 0,
  look = null,
  action = null,
  onReady,
  className = "",
  ...rest
}) {
  const containerRef = useRef(null);
  const onReadyRef = useRef(onReady);
  const actionRef = useRef(action);
  const [scene, setScene] = useState(null);
  const [failed, setFailed] = useState(false);
  const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    onReadyRef.current = onReady;
    actionRef.current = action;
  });

  useEffect(() => {
    let cancelled = false;
    let created = null;
    let notify = null;

    import("../../three/mascotScene")
      .then(({ createMascotScene }) => {
        if (cancelled || !containerRef.current) return;
        created = createMascotScene(containerRef.current, { framing, reducedMotion });
        notify = onReadyRef.current;
        setScene(created);
        notify?.(created);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      notify?.(null);
      created?.dispose();
    };
  }, [framing, reducedMotion]);

  useEffect(() => {
    scene?.setPose(pose);
  }, [scene, pose]);

  useEffect(() => {
    scene?.setMood(mood);
  }, [scene, mood]);

  useEffect(() => {
    scene?.setSpice(spice);
  }, [scene, spice]);

  const lookMode = look === "cursor" ? "cursor" : Array.isArray(look) ? "point" : "none";
  const lookX = lookMode === "point" ? look[0] : 0;
  const lookY = lookMode === "point" ? look[1] : 0;

  useEffect(() => {
    if (!scene || lookMode === "none") return undefined;

    if (lookMode === "point") {
      scene.lookAtClient(lookX, lookY);
      return () => scene.clearLook();
    }

    let idleTimer = 0;
    const handlePointerMove = (event) => {
      if (event.pointerType !== "mouse") return;
      scene.lookAtClient(event.clientX, event.clientY);
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => scene.clearLook(), 2500);
    };
    window.addEventListener("pointermove", handlePointerMove);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.clearTimeout(idleTimer);
      scene.clearLook();
    };
  }, [scene, lookMode, lookX, lookY]);

  const actionName = action?.name;
  const actionKey = action?.key;

  useEffect(() => {
    if (!scene || !actionName) return;
    scene.play(actionName, actionRef.current);
  }, [scene, actionName, actionKey]);

  if (failed) return null;

  return (
    <div
      ref={containerRef}
      className={`chili-mascot${scene ? " chili-mascot--ready" : ""}${className ? ` ${className}` : ""}`}
      aria-hidden="true"
      {...rest}
    />
  );
}
