import { ArrowRightIcon, HistoryIcon, PinIcon } from "./LandingIcons";
import { BuddySpot, SectionHeading } from "./LandingParts";
import { storyTimeline } from "../../../data/aboutData";
import { emitBuddy } from "../../../components/mascot/buddyEvents";
import aboutPhotoUrl from "../../../assets/images/tentang-joelid.jpeg";

export function HistorySection({ showNotice }) {
  return (
    <section className="history-section section-shell" id="riwayat">
      <div className="content-container history-layout">
        <div className="history-copy">
          <SectionHeading
            eyebrow="Riwayat pelanggan"
            title={<>Pesanan kemarin,<br />gampang dicari lagi.</>}
            description="Lihat kembali menu, cabang, dan detail pesananmu dalam satu tempat. Tidak perlu mengingat-ingat pesanan favoritmu."
          />
          <button
            className="button button--green"
            type="button"
            onClick={() => showNotice("Riwayat pesanan akan aktif setelah fitur akun pelanggan terhubung.")}
          >
            Lihat Riwayat <ArrowRightIcon />
          </button>
        </div>

        <div className="history-preview">
          <BuddySpot name="riwayat" />
          <div className="history-preview-top">
            <h3>Riwayat pesanan</h3>
            <span>0 pesanan</span>
          </div>
          <div className="history-empty-icon"><HistoryIcon size={30} /></div>
          <strong>Belum ada pesanan</strong>
          <p>Riwayat pesananmu akan muncul di sini setelah kamu memesan.</p>
          <a className="button button--green button--small" href="#menu">
            Mulai Pesan <ArrowRightIcon size={14} />
          </a>
        </div>
      </div>
    </section>
  );
}

export function AboutSection({ branchCount }) {
  return (
    <section className="about-section section-shell" id="tentang">
      <div className="band-grid" aria-hidden="true" />
      <div className="content-container about-layout">
        <div className="about-copy">
          <SectionHeading
            eyebrow="Tentang kami"
            title="Cerita di balik sambalnya"
            description="Dari pilihan menu di meja makan sampai informasi cabang yang bisa kamu cari di sini, kenalan lebih dekat dengan Sambal Joelid."
          />
          <ol className="story-timeline">
            {storyTimeline.map((item) => (
              <li key={item.date}>
                <span className="timeline-dot" />
                <div>
                  <strong>{item.date}</strong>
                  <p>{item.title}</p>
                </div>
              </li>
            ))}
          </ol>
          <BuddySpot name="tentang" />
        </div>

        <div className="about-visual">
          <img
            className="about-photo"
            src={aboutPhotoUrl}
            alt="Tujuh orang berkumpul di meja makan di depan mural Sambal Joelid"
            width="900"
            height="1600"
            loading="lazy"
          />
          {/* slogan ini tertulis di mural pada foto */}
          <p className="about-chip about-chip--quote">Pedesnya kelewatan dan bikin nagih!</p>
          {branchCount > 0 && (
            <a className="about-chip about-chip--branches" href="#cabang">
              <span className="about-chip-icon"><PinIcon size={18} /></span>
              <span>
                <strong>{branchCount} cabang</strong>
                <small>Lihat lokasinya</small>
              </span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

export function HelpSection({ showNotice }) {
  return (
    <section className="help-section section-shell" id="bantuan">
      <div className="content-container help-panel">
        <div>
          <h2>Ada pertanyaan atau keluhan?</h2>
          <p>Tim Sambal Joelid siap membantu pertanyaan seputar menu, cabang, dan pesananmu.</p>
        </div>
        <BuddySpot name="bantuan" />
        <button
          className="button button--white"
          type="button"
          onClick={() => {
            showNotice("Nomor WhatsApp resmi Sambal Joelid belum dimasukkan ke website.");
            emitBuddy("wave");
          }}
        >
          Chat via WhatsApp <ArrowRightIcon diagonal />
        </button>
        <span className="help-caption">Nomor kontak akan diperbarui</span>
      </div>
    </section>
  );
}
