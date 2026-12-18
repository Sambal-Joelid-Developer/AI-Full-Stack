// Tabel dashboard, warnanya sama dengan tabel halaman PIC: header hijau muda, teks hijau tua. columns: [{ key, header, align, render, className }].
export default function DataTable({ label, columns, rows, rowKey = "id", minWidth = "44rem", footer, rowClassName }) {
  return (
    // relative: teks khusus pembaca layar (posisi absolute) ikut terpotong di sini, tidak melebarkan halaman di HP.
    <div tabIndex={0} role="region" aria-label={label} className="relative overflow-x-auto focus-visible:outline-3 focus-visible:outline-dash-focus">
      <table className="w-full border-collapse text-left text-sm" style={{ minWidth }}>
        <thead>
          <tr className="bg-dash-head text-[13px] font-bold whitespace-nowrap text-dash-green-dark">
            {columns.map(({ key, header, align, srOnly }) => (
              <th key={key} scope="col" className={`px-4 py-[13px] first:rounded-l-xl last:rounded-r-xl ${align === "right" ? "text-right" : ""}`}>
                {srOnly ? <span className="sr-only">{header}</span> : header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]} className={`border-b border-dash-line last:border-0 ${rowClassName?.(row) ?? ""}`}>
              {columns.map(({ key, align, render, className = "" }) => (
                <td key={key} className={`px-4 py-3.5 align-middle ${align === "right" ? "text-right" : ""} ${className}`}>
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
