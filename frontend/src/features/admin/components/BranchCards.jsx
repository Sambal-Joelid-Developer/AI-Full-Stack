import { MapPin, Pencil, ShoppingBag, Store, Users } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import { apiAssetUrl } from "../../../utils/apiAsset";
import ReportStatusPill from "./ReportStatusPill";

export default function BranchCards({ branches, statuses, onEdit, onShowPics }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {branches.map((branch) => (
        <li key={branch.id_store}>
          <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-dash-line bg-dash-card shadow-ledge">
            {/* foto yang sama dengan kartu cabang di website */}
            {branch.image_url ? (
              <img src={apiAssetUrl(branch.image_url)} alt="" loading="lazy" className="aspect-[5/2] w-full object-cover" />
            ) : (
              <div className="grid aspect-[5/2] w-full place-items-center bg-dash-head text-[13px] text-dash-muted">
                <span className="flex items-center gap-2"><Store aria-hidden="true" className="size-4" />Belum ada foto</span>
              </div>
            )}
            <div className="flex flex-1 flex-col p-5">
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
                {branch.jumlah_pic ? "Sudah ada PIC" : "Belum ada PIC"}
              </p>
              <p className="mt-2 flex items-center gap-2 text-sm text-dash-muted">
                <ShoppingBag aria-hidden="true" className="size-4 shrink-0" />
                {branch.gofood_url ? "Link GoFood terpasang" : "Belum ada link GoFood"}
              </p>
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <Button size="sm" variant="primary" icon={Pencil} onClick={() => onEdit(branch)}>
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
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
