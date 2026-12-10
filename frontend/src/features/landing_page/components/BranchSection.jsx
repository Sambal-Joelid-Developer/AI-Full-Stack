import { useEffect } from "react";
import { ArrowRightIcon, BuddySpot, PinIcon, SearchIcon, SectionHeading } from "./index";
import { branches } from "../data/branchData";
import useBranches from "../hooks/useBranches";
import { emitBuddy } from "../../../components/mascot/buddyEvents";

export default function BranchSection({ showNotice }) {
  const {
    branchQuery, setBranchQuery, filteredBranches, isSearching,
    showAllBranches, toggleAllBranches, locationMessage, requestLocation,
  } = useBranches();
  const noResults = isSearching && filteredBranches.length === 0;

  // Maskot geleng-geleng saat pencarian cabang tidak menemukan hasil
  useEffect(() => {
    if (noResults) emitBuddy("shake");
  }, [noResults]);

  return (
    <section className="branch-section section-shell" id="cabang">
      <div className="content-container">
        <div className="branch-layout">
          <div className="branch-intro">
            <SectionHeading
              eyebrow="CABANG"
              title={<>6 cabang, cari yang<br />paling dekat</>}
              description="Jam buka, alamat, dan jangkauan antar setiap cabang bisa dicek di sini sebelum memesan."
            />
            <label className="branch-search-label" htmlFor="branch-search">Cari cabang atau daerah</label>
            <div className="branch-search">
              <SearchIcon size={17} />
              <input
                id="branch-search"
                type="search"
                value={branchQuery}
                onChange={(event) => setBranchQuery(event.target.value)}
                placeholder="Contoh: Tebet"
              />
            </div>
            <button className="location-button" type="button" onClick={requestLocation}>
              <PinIcon size={14} /> Pakai lokasi saya sekarang
            </button>
            {locationMessage && <p className="location-message" role="status">{locationMessage}</p>}
            <BuddySpot name="cabang" />
          </div>

          <div className="branch-results" aria-live="polite">
            {filteredBranches.length > 0 ? (
              filteredBranches.map((branch) => (
                <article className="branch-card" key={branch.id}>
                  <div className="branch-card-heading">
                    <h3>{branch.name}</h3>
                    <span className="branch-status">Cabang</span>
                  </div>
                  <p className="branch-area">{branch.area}</p>
                  <p className="branch-address"><PinIcon size={13} /> {branch.address}</p>
                  <p className="branch-hours">{branch.openingHours}</p>
                  <div className="branch-card-actions">
                    {/* TODO(ORDER API): Teruskan cabang terpilih ke alur pemesanan. */}
                    <button
                      className="branch-order-link"
                      type="button"
                      onClick={() => showNotice(`Pilihan cabang ${branch.name} akan tersedia saat pemesanan online aktif.`)}
                    >
                      Pesan di sini
                    </button>
                    {/* TODO(MAPS): Ganti notifikasi dengan URL Google Maps cabang yang terverifikasi. */}
                    <button
                      className="branch-directions-link"
                      type="button"
                      onClick={() => showNotice("Petunjuk arah akan ditampilkan setelah alamat dan koordinat cabang tersedia.")}
                    >
                      Petunjuk arah <ArrowRightIcon diagonal size={12} />
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="branch-no-results">
                <SearchIcon size={22} />
                <strong>Cabang tidak ditemukan</strong>
                <span>Coba kata kunci nama atau area lainnya.</span>
              </div>
            )}
            {!isSearching && (
              <button
                className="branch-more-card"
                type="button"
                onClick={toggleAllBranches}
              >
                {showAllBranches ? "Tampilkan lebih sedikit" : `Lihat semua ${branches.length} cabang`}
                <ArrowRightIcon />
              </button>
            )}
          </div>
        </div>

        <div className="branch-map-heading">
          <h3>Peta lokasi cabang</h3>
          <span>Ilustrasi lokasi · menunggu koordinat cabang</span>
        </div>
        <div className="branch-map" role="img" aria-label="Ilustrasi peta untuk enam cabang Sambal Joelid">
          <div className="map-road map-road--diagonal" />
          <div className="map-road map-road--vertical" />
          <div className="map-road map-road--horizontal" />
          {branches.map((branch) => (
            <div
              className="map-marker"
              key={branch.id}
              style={{
                left: branch.mapPosition.x,
                top: branch.mapPosition.y,
              }}
            >
              <span>{branch.name}</span>
              <i><PinIcon size={14} /></i>
            </div>
          ))}
          <span className="map-note">Peta interaktif akan dipasang setelah data lokasi tersedia</span>
        </div>
      </div>
    </section>
  );
}
