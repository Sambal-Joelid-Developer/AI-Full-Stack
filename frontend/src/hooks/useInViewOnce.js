import { useEffect, useState } from "react";

// true sekali elemen sudah kelihatan di layar, lalu berhenti memantau.
// Tanpa animasi (kurangi gerak) atau tanpa IntersectionObserver langsung dianggap sudah kelihatan.
export default function useInViewOnce(ref, threshold = 0.35) {
  const [shown, setShown] = useState(
    () => typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const target = ref.current;
    if (shown || !target) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShown(true);
      observer.disconnect();
    }, { threshold });
    observer.observe(target);
    return () => observer.disconnect();
  }, [ref, shown, threshold]);

  return shown;
}
