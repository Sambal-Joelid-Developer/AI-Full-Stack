import { MapPin, Pencil, Users } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import ReportStatusPill from "./ReportStatusPill";

export default function BranchCards({ branches, statuses, onEdit, onShowPics }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {branches.map((branch) => (
        <li key={branch.id_store}>
          <article className="flex h-full flex-col rounded-2xl border border-dash-line bg-dash-card p-5 shadow-[0_1px_2px_rgb(31_36_33/.04)]">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-semibold text-dash-ink">{branch.nama_cabang}</h3>
              {statuses?.[branch.id_store] && <ReportStatusPill status={statuses[branch.id_store]} />}
            </div>
            <p className="mt-2 flex gap-2 text-sm text-dash-muted">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>{branch.alamat}</span>
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm text-dash-muted">
              <Users aria-hidden="true" className="size-4 shrink-0" />
              {branch.jumlah_pic ? `${branch.jumlah_pic} PIC aktif` : "Belum ada PIC"}
            </p>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <Button size="sm" variant="accent" icon={Pencil} onClick={() => onEdit(branch)}>
                Ubah{" "}<span className="sr-only">{branch.nama_cabang}</span>
              </Button>
              <Button size="sm" onClick={() => onShowPics(branch.id_store)}>
                Lihat PIC{" "}<span className="sr-only">{branch.nama_cabang}</span>
              </Button>
              {branch.maps_url && (
                <Button size="sm" variant="ghost" href={branch.maps_url}>
                  Buka peta{" "}<span className="sr-only">{branch.nama_cabang}</span>
                </Button>
              )}
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
