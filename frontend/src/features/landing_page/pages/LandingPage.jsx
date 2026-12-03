import { useEffect, useMemo, useRef, useState } from "react";
import "./LandingPage.css";
import {
  ArrowRightIcon,
  BrandMark,
  ChiliIllustration,
  HistoryIcon,
  MenuDishIcon,
  PinIcon,
  PlusIcon,
  SearchIcon,
  SectionHeading,
  Toast,
} from "../components";
import { branches } from "../data/branchData";
import { storyTimeline } from "../data/aboutData";
import { faqs } from "../data/faqData";
import { menuCategories, menuItems } from "../data/menuData";

import {useNavigate} from "react-router-dom";

// Format harga ke Rupiah. Isi angka price di data/menuData.js setelah harga resmi tersedia.
function formatMenuPrice(price) {
  if (price == null) return "Harga segera diperbarui";

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);
}

function LandingPage() {
  // STATE: Semua state interaksi halaman pelanggan disimpan di sini.
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [activeFaq, setActiveFaq] = useState(0);
  const [branchQuery, setBranchQuery] = useState("");
  const [showAllBranches, setShowAllBranches] = useState(false);
  const [selectedItems, setSelectedItems] = useState([]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [locationMessage, setLocationMessage] = useState("");
  const toastTimerRef = useRef(null);

  const navigate = useNavigate();

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  // DERIVED DATA: Filter menu dan cabang dihitung dari state pencarian/kategori.
  const filteredMenu = useMemo(
    () =>
      activeCategory === "Semua"
        ? menuItems
        : menuItems.filter((item) => item.category === activeCategory),
    [activeCategory],
  );

  const filteredBranches = useMemo(() => {
    const query = branchQuery.trim().toLowerCase();
    const matching = branches.filter((branch) =>
      `${branch.name} ${branch.area} ${branch.address}`.toLowerCase().includes(query),
    );
    return showAllBranches || query ? matching : matching.slice(0, 4);
  }, [branchQuery, showAllBranches]);

  const selectedCount = selectedItems.reduce((total, item) => total + item.quantity, 0);

  // HANDLERS: Aksi UI sementara. Ganti dengan navigasi/API saat endpoint siap.
  const showNotice = (message) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 3600);
  };

  // TODO(ORDER API): Saat endpoint keranjang/pemesanan siap, hubungkan handler ini ke service API.
  const addMenuItem = (item) => {
    setSelectedItems((current) => {
      const existing = current.find((entry) => entry.id === item.id);
      if (existing) {
        return current.map((entry) =>
          entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry,
        );
      }
      return [...current, { ...item, quantity: 1 }];
    });
    showNotice(`${item.name} ditambahkan ke daftar pilihan.`);
  };

  // TODO(MAPS): Gunakan koordinat cabang resmi untuk menghitung dan mengurutkan jarak cabang.
  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage("Browser ini belum mendukung akses lokasi.");
      return;
    }
    setLocationMessage("Meminta izin lokasi dari perangkat...");
    navigator.geolocation.getCurrentPosition(
      () => setLocationMessage("Lokasi berhasil dibaca. Data jarak cabang akan tersedia setelah koordinat cabang ditambahkan."),
      () => setLocationMessage("Lokasi belum dapat diakses. Kamu tetap bisa mencari cabang melalui kolom pencarian."),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  const closeMobileNav = () => setMobileNavOpen(false);

  return (
    <div className="joelid-site" id="beranda">
      {/* SECTION 01 — HERO & NAVBAR: Ubah copywriting dan tautan navigasi di sini. */}
      <header className="hero-section">
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-container">
          <nav className="site-nav" aria-label="Navigasi utama">
            <BrandMark />
            <button
              className="mobile-nav-toggle"
              type="button"
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? "Tutup navigasi" : "Buka navigasi"}
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              <span />
              <span />
              <span />
            </button>
            <div className={`nav-links${mobileNavOpen ? " nav-links--open" : ""}`}>
              <a href="#menu" onClick={closeMobileNav}>Menu</a>
              <a href="#riwayat" onClick={closeMobileNav}>Riwayat</a>
              <a href="#cabang" onClick={closeMobileNav}>Cabang</a>
              <a href="#tentang" onClick={closeMobileNav}>Tentang</a>
              <a href="#faq" onClick={closeMobileNav}>FAQ</a>
            </div>
            {/* TODO(AUTH): Hubungkan tombol Login ke alur autentikasi pelanggan. */}
            <button
              className="button button--nav"
              type="button"
              onClick={() => navigate("/login")}
            >
              Login
            </button>
          </nav>

          <div className="hero-content">
            <div className="hero-copy">
              <p className="hero-kicker"><span /> PECEL LELE DAN SAMBAL KHAS JOELID</p>
              <h1>
                Pesan makanan favoritmu, tanpa bingung, tanpa <em>antre lama.</em>
              </h1>
              <p className="hero-description">
                Makan di tempat, ambil sendiri, atau diantar dari cabang terdekat. Pilih caranya,
                pilih menunya, lalu pantau pesananmu sampai siap.
              </p>
              <div className="hero-actions">
                <a className="button button--yellow" href="#menu">
                  Mulai Pesan <ArrowRightIcon />
                </a>
                <a className="button button--outline" href="#cabang">
                  Cari Cabang Terdekat <PinIcon size={15} />
                </a>
              </div>
              <div className="hero-highlights">
                <span>6 cabang</span>
                <i />
                <span>Ambil sendiri</span>
                <i />
                <span>Antar dari cabang</span>
              </div>
            </div>

            <div className="hero-art-wrap">
              <div className="hero-art-circle">
                <ChiliIllustration />
                <div className="hero-art-caption">
                  <strong>Pedasnya bikin balik lagi.</strong>
                  <span>Sambal khas, teman makan favorit.</span>
                </div>
              </div>
              <div className="hero-art-note"><PinIcon size={14} /> 6 cabang · pilih yang terdekat</div>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 02 — MENU: Data menu/kategori berada di ../data/menuData.js. */}
        <section className="menu-section section-shell" id="menu">
          <div className="content-container">
            <div className="menu-section-top">
              <SectionHeading eyebrow="MENU" title="Yang paling sering dipesan" />
              <div className="menu-top-actions">
                {selectedCount > 0 && <span className="selected-count">{selectedCount} pilihan</span>}
                <a className="text-link" href="#menu-list">
                  Lihat semua menu <ArrowRightIcon size={14} />
                </a>
              </div>
            </div>

            <div className="category-tabs" role="tablist" aria-label="Filter kategori menu">
              {menuCategories.map((category) => (
                <button
                  className={`category-tab${activeCategory === category ? " is-active" : ""}`}
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === category}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="menu-grid" id="menu-list">
              {filteredMenu.map((item) => (
                <article className="menu-card" key={item.id}>
                  <MenuDishIcon emoji={item.emoji} />
                  <div className="menu-card-copy">
                    <span className="menu-card-category">{item.category}</span>
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                    <span className="menu-price">{formatMenuPrice(item.price)}</span>
                  </div>
                  <button
                    className="menu-add-button"
                    type="button"
                    aria-label={`Tambah ${item.name} ke daftar pilihan`}
                    onClick={() => addMenuItem(item)}
                  >
                    <PlusIcon />
                  </button>
                </article>
              ))}
            </div>
            <p className="section-footnote">Harga dan ketersediaan menu mengikuti masing-masing cabang.</p>
          </div>
        </section>

        {/* SECTION 03 — RIWAYAT PELANGGAN: Integrasikan endpoint riwayat setelah auth siap. */}
        <section className="history-section section-shell" id="riwayat">
          <div className="content-container history-layout">
            <div className="history-copy">
              <SectionHeading
                eyebrow="RIWAYAT PELANGGAN"
                title={<>Pesanan kemarin,<br />gampang dicari lagi.</>}
                description="Lihat kembali menu, cabang, dan detail pesananmu dalam satu tempat. Tidak perlu mengingat-ingat pesanan favoritmu."
              />
              {/* TODO(HISTORY API): Ganti notifikasi ini dengan navigasi ke halaman riwayat pelanggan. */}
              <button
                className="button button--green"
                type="button"
                onClick={() => showNotice("Riwayat pesanan akan aktif setelah fitur akun pelanggan terhubung.")}
              >
                Lihat Riwayat <ArrowRightIcon />
              </button>
            </div>

            <div className="history-preview">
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

        {/* SECTION 04 — TENTANG KAMI: Konten sejarah berada di ../data/aboutData.js. */}
        <section className="about-section section-shell" id="tentang">
          <div className="content-container about-layout">
            <div className="about-copy">
              <SectionHeading
                eyebrow="TENTANG KAMI"
                title="Cerita di balik sambalnya"
                description="Kenali perjalanan Sambal Joelid, menu favorit, dan cerita di balik sambal khas yang menemani setiap hidangan."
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
            </div>

            <div className="about-visual">
              <div className="about-photo-placeholder">
                <img src="/logo_main.png" alt="Logo Sambal Joelid" />
                <span>Foto warung pertama atau pemilik</span>
              </div>
              <div className="about-stats">
                <div className="about-stat about-stat--yellow">
                  <strong>6</strong>
                  <span>Cabang</span>
                </div>
                <div className="about-stat about-stat--green">
                  <strong>Joelid</strong>
                  <span>Pedasnya bikin balik lagi</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 05 — CABANG & PETA: Data cabang berada di ../data/branchData.js. */}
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
                {!branchQuery && (
                  <button
                    className="branch-more-card"
                    type="button"
                    onClick={() => setShowAllBranches((show) => !show)}
                  >
                    {showAllBranches ? "Tampilkan lebih sedikit" : "Lihat semua 6 cabang"}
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

        {/* SECTION 06 — FAQ: Pertanyaan/jawaban berada di ../data/faqData.js. */}
        <section className="faq-section section-shell" id="faq">
          <div className="content-container faq-layout">
            <div className="faq-intro">
              <SectionHeading
                eyebrow="FAQ"
                title={<>Masih ada<br />yang ditanyakan?</>}
                description="Temukan jawaban singkat seputar pemesanan, riwayat pelanggan, dan cabang Sambal Joelid."
              />
              <div className="faq-help">
                <span>Belum menemukan jawabannya?</span>
                <a href="#bantuan">Chat via WhatsApp <ArrowRightIcon diagonal size={13} /></a>
              </div>
            </div>

            <div className="faq-list">
              {faqs.map((faq, index) => {
                const isOpen = activeFaq === index;
                return (
                  <article className={`faq-item${isOpen ? " is-open" : ""}`} key={faq.question}>
                    <button
                      type="button"
                      className="faq-question"
                      aria-expanded={isOpen}
                      onClick={() => setActiveFaq(isOpen ? -1 : index)}
                    >
                      <span>{faq.question}</span>
                      <i>{isOpen ? "−" : "+"}</i>
                    </button>
                    {isOpen && <p className="faq-answer">{faq.answer}</p>}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 07 — BANTUAN: Ganti nomor WhatsApp setelah kontak resmi dikonfirmasi. */}
        <section className="help-section section-shell" id="bantuan">
          <div className="content-container help-panel">
            <div>
              <h2>Ada pertanyaan atau keluhan?</h2>
              <p>Tim Sambal Joelid siap membantu pertanyaan seputar menu, cabang, dan pesananmu.</p>
            </div>
            {/* TODO(CONTACT): Ganti handler dengan tautan WhatsApp resmi Sambal Joelid. */}
            <button
              className="button button--white"
              type="button"
              onClick={() => showNotice("Nomor WhatsApp resmi Sambal Joelid belum dimasukkan ke website.")}
            >
              Chat via WhatsApp <ArrowRightIcon diagonal />
            </button>
            <span className="help-caption">Nomor kontak akan diperbarui</span>
          </div>
        </section>
      </main>

      {/* SECTION 08 — FOOTER: Ubah tautan sosial/kontak setelah data resmi tersedia. */}
      <footer className="site-footer">
        <div className="content-container">
          <div className="footer-main">
            <div className="footer-brand-column">
              <BrandMark light />
              <p>Pecel lele dan sambal khas Joelid. Nikmati di tempat, ambil sendiri, atau diantar dari cabang terdekat.</p>
              <strong>Pedasnya bikin balik lagi.</strong>
            </div>
            <div className="footer-column">
              <h3>Jelajahi</h3>
              <a href="#menu">Menu</a>
              <a href="#cabang">Cabang</a>
              <a href="#tentang">Tentang kami</a>
            </div>
            <div className="footer-column">
              <h3>Pelanggan</h3>
              <a href="#riwayat">Riwayat pesanan</a>
              <a href="#faq">FAQ</a>
              <a href="#bantuan">Bantuan &amp; keluhan</a>
            </div>
            <div className="footer-column">
              <h3>Tim Joelid</h3>
              <button type="button" onClick={() => showNotice("Halaman login PIC dan Admin akan dihubungkan oleh tim pengembang.")}>Login PIC &amp; Admin</button>
              <span>Akses khusus pengelola</span>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 Sambal Joelid</span>
            <span>Menu favorit, lebih dekat denganmu.</span>
          </div>
        </div>
      </footer>

      <Toast message={toast} onClose={() => setToast("")} />
    </div>
  );
}

export default LandingPage;
