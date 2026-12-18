import { useEffect, useRef, useState } from "react";
import { isIntroDone, onIntroDone } from "../components/mascot/introState";

// Tempo ketikan dalam milidetik: per huruf diketik, ditahan utuh, per huruf dihapus, jeda sebelum kata berikutnya.
const START_MS = 300;
const TYPE_MS = 100;
const HOLD_MS = 2000;
const DELETE_MS = 50;
const GAP_MS = 350;
const TICK_MS = 50;

// Teks yang tampil setelah `elapsed` ms. Dihitung dari waktu saja, jadi kalau daftar kata berubah
// di tengah jalan (data menu baru datang) ketikan tetap nyambung tanpa mulai dari nol.
export function typedTextAt(words, elapsed) {
  let t = elapsed - START_MS;
  if (!words.length || t < 0) return { text: "", index: 0 };

  const cycle = words.reduce((total, word) => total + word.length * (TYPE_MS + DELETE_MS) + HOLD_MS + GAP_MS, 0);
  t %= cycle;

  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    const typing = word.length * TYPE_MS;
    if (t < typing) return { text: word.slice(0, Math.floor(t / TYPE_MS) + 1), index };
    t -= typing;

    if (t < HOLD_MS) return { text: word, index };
    t -= HOLD_MS;

    const deleting = word.length * DELETE_MS;
    if (t < deleting) return { text: word.slice(0, word.length - Math.floor(t / DELETE_MS) - 1), index };
    t -= deleting;

    if (t < GAP_MS) return { text: "", index };
    t -= GAP_MS;
  }
  return { text: "", index: 0 };
}

// Mengetik kata bergantian di elemen `targetRef`. Baru jalan setelah tirai pembuka naik, dan berhenti
// sementara kalau hero sudah lewat dari layar atau tab disembunyikan supaya HP tidak kerja percuma.
export default function useTypedWord(words, targetRef) {
  const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [introDone, setIntroDone] = useState(isIntroDone);
  const [onScreen, setOnScreen] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [typed, setTyped] = useState({ text: "", index: 0 });
  const elapsedRef = useRef(0);
  const wordsKey = words.join("|");

  useEffect(() => onIntroDone(() => setIntroDone(true)), []);

  useEffect(() => {
    const target = targetRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetRef]);

  useEffect(() => {
    const update = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const running = !reducedMotion && introDone && onScreen && pageVisible;

  useEffect(() => {
    if (!running) return undefined;
    const list = wordsKey.split("|");
    const timer = setInterval(() => {
      elapsedRef.current += TICK_MS;
      const next = typedTextAt(list, elapsedRef.current);
      setTyped((previous) => (previous.text === next.text && previous.index === next.index ? previous : next));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [running, wordsKey]);

  // Tanpa animasi: kata pertama langsung tampil utuh.
  if (reducedMotion) return { text: words[0] ?? "", index: 0, still: true };
  return { ...typed, still: false };
}
