import { useEffect, useRef, useState } from "react";
import ChiliMascot from "./ChiliMascot";
import { baselineFraction } from "./framing";
import "./SidebarMascot.css";

const SEAT = baselineFraction("full");

// Maskot kecil yang duduk di garis atas footer sidebar dashboard (PIC dan Admin), kakinya diayun-ayun.
// Melambai saat kursor lewat. Induknya (footer sidebar) harus position: relative.
// Maskot baru dimuat kalau ruang kosong di atas footer cukup. Di laptop yang layarnya pendek menu sidebar
// bisa mepet ke footer, jadi maskot tidak ditampilkan supaya tidak menutupi menu (three.js juga tidak diunduh).
export default function SidebarMascot() {
  const seatRef = useRef(null);
  const [hasRoom, setHasRoom] = useState(false);
  const [action, setAction] = useState(null);

  useEffect(() => {
    const seat = seatRef.current;
    const footer = seat?.parentElement;
    const sidebar = footer?.parentElement;
    if (!sidebar) return undefined;

    const measure = () => {
      const above = footer.previousElementSibling;
      const need = seat.offsetHeight * (1 - SEAT);
      const room = above ? footer.getBoundingClientRect().top - above.getBoundingClientRect().bottom : 0;
      setHasRoom(need > 0 && room >= need + 6);
    };

    // isi sidebar bisa berubah tinggi (nama cabang panjang, badge menu), jadi semua anaknya ikut dipantau
    const observer = new ResizeObserver(measure);
    observer.observe(sidebar);
    for (const child of sidebar.children) observer.observe(child);
    return () => observer.disconnect();
  }, []);

  const handlePointerEnter = (event) => {
    if (event.pointerType === "mouse") setAction({ name: "wave", key: event.timeStamp });
  };

  return (
    <div ref={seatRef} className="sidebar-mascot" style={{ "--seat": SEAT }}>
      {hasRoom && (
        <ChiliMascot pose="sit" mood="happy" look="cursor" action={action} onPointerEnter={handlePointerEnter} />
      )}
    </div>
  );
}
