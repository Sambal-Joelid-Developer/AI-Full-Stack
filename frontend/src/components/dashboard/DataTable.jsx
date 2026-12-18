// Tabel dashboard: header krem, huruf kapital kecil abu. columns: [{ key, header, align, render, className }].
export default function DataTable({ label, columns, rows, rowKey = "id", minWidth = "44rem", footer, rowClassName }) {
  return (
    // relative: teks khusus pembaca layar (posisi absolute) ikut terpotong di sini, tidak melebarkan halaman di HP.
    <div tabIndex={0} role="region" aria-label={label} className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-dash-green">
      <table className="w-full border-collapse text-left text-sm" style={{ minWidth }}>
        <thead>
          <tr className="bg-dash-head text-[11px] font-semibold tracking-wide text-dash-muted uppercase">
            {columns.map(({ key, header, align, srOnly }) => (
              <th key={key} scope="col" className={`px-4 py-3 first:rounded-l-xl last:rounded-r-xl ${align === "right" ? "text-right" : ""}`}>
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
