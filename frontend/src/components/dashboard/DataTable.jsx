import { useLayoutEffect, useRef, useState } from "react";

// Ubah "44rem" atau "640px" jadi piksel.
function toPixels(size) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return parseFloat(size) * (size.endsWith("rem") ? rem : 1);
}

// true kalau wadah tabel lebih sempit dari lebar minimum tabel. Yang diukur wadahnya, bukan layar, karena lebar
// area isi ikut berubah saat sidebar dibuka, dikecilkan, atau disembunyikan.
function useNarrow(boxRef, minWidth) {
  const [narrow, setNarrow] = useState(false);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box || typeof ResizeObserver === "undefined") return undefined;
    const need = toPixels(minWidth);
    const check = () => setNarrow(box.clientWidth < need);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(box);
    return () => observer.disconnect();
  }, [boxRef, minWidth]);

  return narrow;
}

// Tabel dashboard, warnanya sama dengan tabel halaman PIC: header hijau muda, teks hijau tua. columns: [{ key, header, align, render, className }].
// minWidth: lebar paling sempit tabel masih enak dibaca. Kalau wadahnya lebih sempit (HP, tablet, laptop kecil),
// tiap baris ditumpuk jadi kartu (CSS .dash-table--cards di App.css) dan data-label jadi label tiap sel di kartu itu.
export default function DataTable({ label, columns, rows, rowKey = "id", minWidth = "44rem", footer, rowClassName }) {
  const boxRef = useRef(null);
  const cards = useNarrow(boxRef, minWidth);

  return (
    // relative: teks khusus pembaca layar (posisi absolute) ikut terpotong di sini, tidak melebarkan halaman di HP.
    <div ref={boxRef} tabIndex={0} role="region" aria-label={label} className="relative overflow-x-auto focus-visible:outline-3 focus-visible:outline-dash-focus">
      <table className={`dash-table w-full border-collapse text-left text-sm ${cards ? "dash-table--cards" : ""}`} style={{ "--table-min": minWidth }}>
        <thead>
          <tr className="bg-dash-head text-[13px] font-bold whitespace-nowrap text-dash-green-dark">
            {columns.map(({ key, header, align, srOnly }) => (
              <th key={key} scope="col" className={`px-3 py-[13px] first:rounded-l-xl last:rounded-r-xl ${align === "right" ? "text-right" : ""}`}>
                {srOnly ? <span className="sr-only">{header}</span> : header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]} className={`border-b border-dash-line last:border-0 ${rowClassName?.(row) ?? ""}`}>
              {columns.map(({ key, header, srOnly, align, render, className = "" }) => (
                <td key={key} data-label={srOnly ? undefined : header} className={`px-3 py-3.5 align-middle ${align === "right" ? "text-right" : ""} ${className}`}>
                  {render ? render(row) : row[key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && <tfoot>{footer}</tfoot>}
      </table>
    </div>
  );
}
