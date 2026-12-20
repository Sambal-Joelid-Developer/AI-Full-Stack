import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import Card from "../../../components/dashboard/Card";
import { inputClass } from "../../../components/dashboard/Field";
import useToast from "../../../hooks/useToast";
import { downloadMonthlyExcel } from "../../../services/adminApi";
import { shiftDate } from "../../../utils/reportDate";

const MONTH_COUNT = 12;
const monthName = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", month: "long", year: "numeric" });
const labelClass = "grid min-w-0 gap-1.5 text-[13px] font-semibold text-dash-ink";

// Bulan ini dan 11 bulan sebelumnya, dalam bentuk 2026-12.
function getMonths(today) {
  const months = [today.slice(0, 7)];
  while (months.length < MONTH_COUNT) months.push(shiftDate(`${months.at(-1)}-01`, -1).slice(0, 7));
  return months;
}

export default function MonthlyExcelCard({ today, branches }) {
  const toast = useToast();
  const months = getMonths(today);
  const [month, setMonth] = useState(months[0]);
  const [branchId, setBranchId] = useState("");
  const [downloading, setDownloading] = useState(false);
  const branch = branches.find(({ id }) => id === branchId) ?? branches[0];

  async function download() {
    setDownloading(true);
    try {
      await downloadMonthlyExcel({ month, branch });
      toast("File Excel bulanan diunduh.");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card
      className="mb-5"
      title="Excel bulanan"
      description="Satu file untuk satu cabang, satu tab per tanggal. Isinya pesanan per pelanggan, stok tiap menu, dan uang hari itu."
    >
      <div className="grid items-end gap-3 sm:grid-cols-3">
        <label className={labelClass}>
          Bulan
          <select value={month} onChange={(event) => setMonth(event.target.value)} className={inputClass}>
            {months.map((value) => <option key={value} value={value}>{monthName.format(new Date(`${value}-01T12:00:00+07:00`))}</option>)}
          </select>
        </label>
        <label className={labelClass}>
          Cabang yang diunduh
          <select value={branch?.id ?? ""} onChange={(event) => setBranchId(event.target.value)} className={inputClass}>
            {branches.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <Button variant="primary" icon={FileSpreadsheet} disabled={!branch || downloading} onClick={download}>
          {downloading ? "Menyiapkan…" : "Unduh Excel bulanan"}
        </Button>
      </div>
    </Card>
  );
}
