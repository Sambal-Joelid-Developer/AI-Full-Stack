import { useEffect, useState } from "react";
import ChiliMascot from "./ChiliMascot";
import { baselineFraction } from "./framing";
import "./AuthMascot.css";

// Maskot yang mengintip dari tepi atas kartu login/daftar dan ikut memperhatikan form:
// - kolom teks diisi   : matanya mengikuti posisi kursor ketik
// - kolom kata sandi   : menutup mata (kolom ditandai data-secret-field)
// - kata sandi dilihat : mengintip dari sela jari
// - error / berhasil   : geleng kepala / bersorak
// Taruh di dalam pembungkus kartu yang position: relative.
export default function AuthMascot({ error = null, busy = false, success = false, spice = 0 }) {
  const [field, setField] = useState({ kind: "none", caret: null });

  useEffect(() => {
    const measure = document.createElement("canvas").getContext("2d");
    let frame = 0;

    const read = () => {
      frame = 0;
      const next = readFocusedField(measure);
      setField((current) => (sameField(current, next) ? current : next));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };

    const events = ["focusin", "focusout", "input", "keyup", "click", "selectionchange"];
    events.forEach((name) => document.addEventListener(name, schedule));
    window.addEventListener("resize", schedule);
    return () => {
      events.forEach((name) => document.removeEventListener(name, schedule));
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  let pose = "grip";
  let mood = "happy";
  if (field.kind === "text") mood = "neutral";
  if (field.kind === "secret") {
    pose = "cover";
    mood = "shy";
  }
  if (field.kind === "peek") {
    pose = "peek";
    mood = "sly";
  }
  if (busy) mood = "think";
  // pedas (kekuatan kata sandi) cuma ditunjukkan selama kolom kata sandi diisi
  const secretSpice = field.kind === "secret" || field.kind === "peek" ? spice : 0;

  const look = field.caret ?? (field.kind === "none" ? "cursor" : null);
  const action = success ? { name: "cheer", key: "success" } : error ? { name: "shake", key: error } : null;

  return (
    <div className="auth-mascot" style={{ "--edge": baselineFraction("peek") }}>
      <ChiliMascot framing="peek" pose={pose} mood={mood} spice={secretSpice} look={look} action={action} />
    </div>
  );
}

function readFocusedField(measure) {
  const element = document.activeElement;
  const secretField = element?.closest?.("[data-secret-field]");
  if (secretField) {
    const input = secretField.querySelector("input");
    const shown = input?.type === "text";
    return { kind: shown ? "peek" : "secret", caret: shown && element === input ? caretPoint(input, measure) : null };
  }
  const typing = element?.tagName === "INPUT" && ["text", "email", "tel", "search"].includes(element.type);
  if (typing || element?.tagName === "SELECT") return { kind: "text", caret: caretPoint(element, measure) };
  return { kind: "none", caret: null };
}

// Perkiraan posisi kursor ketik di layar: lebar teks sebelum kursor diukur dengan font input itu sendiri
function caretPoint(input, measure) {
  const rect = input.getBoundingClientRect();
  const middle = Math.round(rect.top + rect.height / 2);
  if (input.tagName === "SELECT") return [Math.round(rect.left + rect.width * 0.3), middle];

  const style = getComputedStyle(input);
  measure.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const offset = parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth);
  const text = input.value.slice(0, input.selectionStart ?? input.value.length);
  const width = Math.min(measure.measureText(text).width - input.scrollLeft, rect.width - offset * 2);
  return [Math.round(rect.left + offset + Math.max(0, width)), middle];
}

function sameField(a, b) {
  return a.kind === b.kind && a.caret?.[0] === b.caret?.[0] && a.caret?.[1] === b.caret?.[1];
}
