import { REPORT_STATUSES } from "../../../data/reportStatuses";

const fieldClass = "min-h-[clamp(2.125rem,3.3vw,3rem)] w-full min-w-0 rounded-lg border border-stone-300 bg-[#fffdf4] px-2.5 py-1.5 shadow-[0_3px_0_var(--color-stone-300)] focus-visible:outline-2 focus-visible:outline-green-joelid";

function FilterField({ label, children }) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-[0.9em]">{label}</span>
      {children}
    </label>
  );
}

export function ReportFilters({ filters, branches, invalidRange, onChange, onReset }) {
  return (
    <section aria-label="Saringan laporan" className="rounded-xl border border-stone-300 bg-[#fffdf4] p-[clamp(0.75rem,1.2vw,1rem)] shadow-[0_4px_0_var(--color-stone-300)]">
      <div className="grid grid-cols-2 items-end gap-x-2.5 gap-y-3 sm:grid-cols-4 min-[56.25rem]:grid-cols-5">
        <FilterField label="Dari tanggal">
          <input type="date" value={filters.from} onChange={(event) => onChange("from", event.target.value)} aria-invalid={invalidRange} aria-describedby={invalidRange ? "admin-report-date-error" : undefined} className={fieldClass} />
        </FilterField>
        <FilterField label="Sampai tanggal">
          <input type="date" value={filters.to} onChange={(event) => onChange("to", event.target.value)} aria-invalid={invalidRange} aria-describedby={invalidRange ? "admin-report-date-error" : undefined} className={fieldClass} />
        </FilterField>
        <FilterField label="Cabang">
          <select value={filters.branchId} onChange={(event) => onChange("branchId", event.target.value)} className={fieldClass}>
            <option value="">Semua cabang</option>
            {branches.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </FilterField>
        <FilterField label="Cari">
          <input
            type="search"
            value={filters.search}
            onChange={(event) => onChange("search", event.target.value)}
            placeholder="Nama PIC atau cabang"
            className={`${fieldClass} placeholder:text-[0.88em]`}
          />
        </FilterField>
        <button type="button" onClick={onReset} className="col-span-2 justify-self-start rounded-md px-1 py-2 font-semibold text-green-joelid hover:underline focus-visible:outline-2 focus-visible:outline-green-joelid sm:col-span-4 min-[56.25rem]:col-span-1 min-[56.25rem]:min-h-9">
          Hapus semua saringan
        </button>
      </div>
      {invalidRange && (
        <p id="admin-report-date-error" role="alert" className="mt-3 text-red-700">Tanggal awal harus sama dengan atau sebelum tanggal akhir.</p>
      )}
    </section>
  );
}

const STATUS_FILTERS = [["all", "Semua"], ...Object.entries(REPORT_STATUSES)];

export function ReportStatusFilters({ status, counts, onChange }) {
  return (
    <div role="group" aria-label="Status laporan" className="flex flex-wrap gap-2">
      {STATUS_FILTERS.map(([value, label]) => {
        const selected = status === value;
        const theme = selected
          ? "border-green-joelid bg-green-joelid font-semibold text-white shadow-[0_3px_0_var(--color-arang)]"
          : value === "needs_revision"
            ? "border-red-300 bg-[#fffdf4] text-red-700 hover:bg-red-50"
            : "border-stone-300 bg-[#fffdf4] shadow-[0_3px_0_var(--color-stone-300)] hover:bg-white";

        return (
          <button key={value} type="button" onClick={() => onChange(value)} aria-pressed={selected} className={`rounded-md border px-3 py-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-joelid ${theme}`}>
            {label}{counts && ` · ${counts[value] ?? 0}`}
          </button>
        );
      })}
    </div>
  );
}
