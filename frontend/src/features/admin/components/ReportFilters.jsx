import { RotateCcw } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import { inputClass } from "../../../components/dashboard/Field";
import SearchInput from "../../../components/dashboard/SearchInput";
import Tabs from "../../../components/dashboard/Tabs";
import { REPORT_STATUSES } from "../../../data/reportStatuses";

const labelClass = "grid min-w-0 gap-1.5 text-[13px] font-semibold text-dash-ink";

export function ReportFilters({ filters, branches, invalidRange, onChange, onReset }) {
  const dateProps = {
    "aria-invalid": invalidRange || undefined,
    "aria-describedby": invalidRange ? "admin-report-date-error" : undefined,
    className: inputClass,
  };

  return (
    <div className="grid gap-3">
      <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(14rem,1.4fr)_repeat(3,minmax(9rem,1fr))_auto]">
        <SearchInput label="Cari PIC atau cabang" value={filters.search} onChange={(event) => onChange("search", event.target.value)} className="sm:col-span-2 xl:col-span-1" />
        <label className={labelClass}>
          Dari tanggal
          <input type="date" value={filters.from} onChange={(event) => onChange("from", event.target.value)} {...dateProps} />
        </label>
        <label className={labelClass}>
          Sampai tanggal
          <input type="date" value={filters.to} onChange={(event) => onChange("to", event.target.value)} {...dateProps} />
        </label>
        <label className={labelClass}>
          Cabang
          <select value={filters.branchId} onChange={(event) => onChange("branchId", event.target.value)} className={inputClass}>
            <option value="">Semua cabang</option>
            {branches.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <Button variant="ghost" icon={RotateCcw} onClick={onReset}>Hapus saringan</Button>
      </div>
      {invalidRange && (
        <p id="admin-report-date-error" role="alert" className="text-sm font-medium text-dash-danger">
          Tanggal awal harus sama dengan atau sebelum tanggal akhir.
        </p>
      )}
    </div>
  );
}

const STATUS_TABS = [["all", "Semua"], ...Object.entries(REPORT_STATUSES)];

export function ReportStatusTabs({ status, counts, onChange }) {
  return (
    <Tabs
      label="Status laporan"
      value={status}
      onChange={onChange}
      tabs={STATUS_TABS.map(([id, label]) => ({ id, label, count: counts ? counts[id] ?? 0 : undefined }))}
    />
  );
}
