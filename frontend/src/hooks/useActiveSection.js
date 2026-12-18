import { useEffect, useState } from "react";

// Section yang sedang lewat di tengah layar, dipakai untuk menyalakan link navigasinya.
// Garis pantaunya dibuat tipis di tengah layar supaya cuma satu section yang dianggap aktif.
export default function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  const idsKey = ids.join(",");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: "-45% 0px -54% 0px" });

    idsKey.split(",").forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, [idsKey]);

  return active;
}
