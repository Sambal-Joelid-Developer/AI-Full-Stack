import { useEffect, useRef, useState } from "react";

const NOTICE_DURATION_MS = 3600;

export default function useLandingNotice() {
  const [notice, setNotice] = useState("");
  const timer = useRef(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function showNotice(message) {
    window.clearTimeout(timer.current);
    setNotice(message);
    timer.current = window.setTimeout(() => setNotice(""), NOTICE_DURATION_MS);
  }

  function dismissNotice() {
    window.clearTimeout(timer.current);
    setNotice("");
  }

  return { notice, showNotice, dismissNotice };
}
