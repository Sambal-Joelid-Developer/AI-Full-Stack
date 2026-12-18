import { useEffect, useState } from "react";
import { ArrowRightIcon, PinIcon, SearchIcon } from "./LandingIcons";
import { BuddySpot, SectionHeading } from "./LandingParts";
import { emitBuddy } from "../../../components/mascot/buddyEvents";
import { apiAssetUrl } from "../../../utils/apiAsset";
import logoUrl from "../../../assets/icons/logo_main.png";

// Foto cabang dari admin. Kalau belum ada, latar hijau dengan logo supaya tinggi kartunya tetap sama.
function BranchPhoto({ branch }) {
  const photo = apiAssetUrl(branch.image_url);
  return (
    <div className={`branch-card-photo${photo ? "" : " branch-card-photo--empty"}`}>
      {photo ? <img src={photo} alt="" loading="lazy" decoding="async" /> : <img src={logoUrl} alt="" className="branch-card-logo" />}
    </div>
  );
}

export default function BranchSection({ branches, status, retry }) {
  const [branchQuery, setBranchQuery] = useState("");
  const [mapBranchId, setMapBranchId] = useState("");
  const query = branchQuery.trim().toLocaleLowerCase("id-ID");
  const filteredBranches = branches.filter(({ nama_cabang, alamat }) =>
    `${nama_cabang} ${alamat ?? ""}`.toLocaleLowerCase("id-ID").includes(query)
  );
  const noResults = status === "ready" && query !== "" && filteredBranches.length === 0;
  const mapBranches = branches.filter((branch) =>
    branch.maps_embed_url?.startsWith("https://www.google.com/maps/embed?")
  );
  const mapBranch = mapBranches.find((branch) => branch.id_store === mapBranchId) ?? mapBranches[0];

  useEffect(() => {
    if (noResults) emitBuddy("shake");
  }, [noResults]);

  return (
    <section className="branch-section section-shell" id="cabang">
      <div className="content-container">
        <div className="branch-layout">
          <div className="branch-intro">
            <SectionHeading
              eyebrow="Cabang"
              title={branches.length ? `${branches.length} cabang Sambal Joelid` : "Temukan cabang kami"}
              description="Pesan antar lewat GoFood cabang terdekat, atau buka Google Maps untuk petunjuk arah."
            />
            <label className="branch-search-label" htmlFor="branch-search">Cari cabang</label>
            <div className="branch-search">
              <SearchIcon size={17} />
              <input
                id="branch-search"
                type="search"
                value={branchQuery}
                onChange={(event) => setBranchQuery(event.target.value)}
                placeholder="Contoh: Cervino"
                disabled={status !== "ready" || branches.length === 0}
              />
            </div>
            <BuddySpot name="cabang" />
          </div>

          <div className="branch-results" aria-live="polite" aria-busy={status === "loading"}>
            {status === "loading" && (
              <div className="branch-no-results"><strong>Memuat daftar cabang…</strong></div>
            )}
            {status === "error" && (
              <div className="branch-no-results">
                <strong>Daftar cabang gagal dimuat</strong>
                <button className="branch-directions-link" type="button" onClick={retry}>Coba lagi</button>
              </div>
            )}
            {status === "ready" && filteredBranches.length === 0 && (
              <div className="branch-no-results">
                <SearchIcon size={22} />
                <strong>{noResults ? "Cabang tidak ditemukan" : "Belum ada cabang yang ditampilkan"}</strong>
                {noResults && <span>Coba nama cabang atau alamat lain.</span>}
              </div>
            )}
            {filteredBranches.map((branch) => (
              <article className="branch-card" key={branch.id_store}>
                <BranchPhoto branch={branch} />
                <div className="branch-card-body">
                  <h3>{branch.nama_cabang}</h3>
                  {branch.alamat && <p className="branch-address"><PinIcon size={13} /> {branch.alamat}</p>}
                  <div className="branch-card-actions">
                    {branch.gofood_url && (
                      <a
                        className="branch-order-link"
                        href={branch.gofood_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Pesan lewat GoFood di cabang ${branch.nama_cabang}`}
                      >
                        Pesan lewat GoFood <ArrowRightIcon diagonal size={12} />
                      </a>
                    )}
                    {branch.maps_url && (
                      <a
                        className="branch-directions-link"
                        href={branch.maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Buka Google Maps untuk ${branch.nama_cabang}`}
                      >
                        Buka Google Maps <ArrowRightIcon diagonal size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
        {mapBranch && (
          <section className="branch-map-panel" aria-labelledby="branch-map-title">
            <div className="branch-map-header">
              <h3 id="branch-map-title">Peta lokasi cabang</h3>
              <div className="branch-map-picker">
                <label htmlFor="branch-map-store">Cabang di peta</label>
                <select
                  id="branch-map-store"
                  value={mapBranch.id_store}
                  onChange={(event) => setMapBranchId(event.target.value)}
                >
                  {mapBranches.map((branch) => (
                    <option key={branch.id_store} value={branch.id_store}>{branch.nama_cabang}</option>
                  ))}
                </select>
              </div>
            </div>
            <iframe
              className="branch-map-frame"
              src={mapBranch.maps_embed_url}
              title={`Peta cabang ${mapBranch.nama_cabang}`}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </section>
        )}
      </div>
    </section>
  );
}
