import Button from "../../../components/dashboard/Button";
import DataTable from "../../../components/dashboard/DataTable";
import { inputClass } from "../../../components/dashboard/Field";
import StatusPill from "../../../components/dashboard/StatusPill";
import { getInitials } from "../../../utils/initials";
import { formatPhone } from "../../../utils/phone";

export const PicStatus = ({ status }) => (status === "active"
  ? <StatusPill tone="green">Aktif</StatusPill>
  : <StatusPill tone="red">Nonaktif</StatusPill>);

export default function PicTable({ pics, branches, savingId, onMove, onOpen }) {
  const columns = [
    {
      key: "nama_lengkap", header: "Nama",
      render: ({ nama_lengkap }) => (
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-pill-green-bg text-xs font-bold text-pill-green">
            {getInitials(nama_lengkap)}
          </span>
          <span className="font-semibold">{nama_lengkap}</span>
        </span>
      ),
    },
    {
      key: "id_store", header: "Cabang",
      render: ({ id_user, nama_lengkap, id_store }) => (
        <select
          aria-label={`Cabang ${nama_lengkap}`}
          value={id_store ?? ""}
          disabled={savingId === id_user}
          onChange={(event) => onMove(id_user, event.target.value || null)}
          className={`${inputClass} min-h-9 w-44 py-1`}
        >
          <option value="">Belum ditentukan</option>
          {/* satu cabang satu PIC: cabang yang sudah dipegang PIC lain tidak bisa dipilih */}
          {branches.map(({ id_store: id, nama_cabang, jumlah_pic }) => {
            const taken = id !== id_store && jumlah_pic > 0;
            return <option key={id} value={id} disabled={taken}>{taken ? `${nama_cabang} (sudah ada PIC)` : nama_cabang}</option>;
          })}
        </select>
      ),
    },
    { key: "email", header: "Email", className: "text-dash-muted" },
    { key: "no_whatsapp", header: "WhatsApp", className: "whitespace-nowrap tabular", render: ({ no_whatsapp }) => formatPhone(no_whatsapp) },
    { key: "status", header: "Status", render: ({ status }) => <PicStatus status={status} /> },
    {
      key: "action", header: "Aksi", srOnly: true, align: "right",
      render: ({ id_user, nama_lengkap }) => (
        <Button size="sm" onClick={() => onOpen(id_user)}>Lihat{" "}<span className="sr-only">akun {nama_lengkap}</span></Button>
      ),
    },
  ];

  return <DataTable label="Daftar akun PIC" columns={columns} rows={pics} rowKey="id_user" minWidth="46rem" />;
}
