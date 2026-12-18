import { ArrowRightIcon, PinIcon } from "./LandingIcons";
import { BuddySpot, SectionHeading } from "./LandingParts";
import { storyTimeline } from "../../../data/aboutData";
import { emitBuddy } from "../../../components/mascot/buddyEvents";
import aboutPhotoUrl from "../../../assets/images/tentang-joelid.jpeg";
import { formatPhone, whatsappLink } from "../../../utils/phone";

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

// Nomor WhatsApp resmi diisi lewat VITE_WHATSAPP_NUMBER (Vercel). Chat yang masuk tampil di menu WhatsApp admin.
// Selama nomornya belum diisi, pelanggan diarahkan ke cabang supaya tidak ada tombol yang tidak bekerja.
const GREETING = "Halo Sambal Joelid, saya mau tanya.";

export function HelpSection() {
  const number = import.meta.env.VITE_WHATSAPP_NUMBER;

  return (
    <section className="help-section section-shell" id="bantuan">
      <div className="content-container help-panel">
        <div>
          <h2>Ada pertanyaan atau keluhan?</h2>
          <p>Tim Sambal Joelid siap membantu pertanyaan seputar menu, cabang, dan pesananmu.</p>
        </div>
        <BuddySpot name="bantuan" />
        {number ? (
          <a
            className="button button--white"
            href={whatsappLink(number, GREETING)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => emitBuddy("wave")}
          >
            Chat via WhatsApp <ArrowRightIcon diagonal />
          </a>
        ) : (
          <a className="button button--white" href="#cabang">
            Sampaikan di cabang terdekat <ArrowRightIcon diagonal />
          </a>
        )}
        <span className="help-caption">{number ? formatPhone(number) : "Kasir cabang siap membantu"}</span>
      </div>
    </section>
  );
}
