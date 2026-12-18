import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { clearSession, DASHBOARD_BY_ROLE, getSession } from "../../../utils/session";
import useActiveSection from "../../../hooks/useActiveSection";
import useTypedWord from "../../../hooks/useTypedWord";
import { PinIcon } from "./LandingIcons";
import { BrandMark } from "./LandingParts";
import HeroChili3D from "./HeroChili3D";

// Urutannya sama dengan urutan section di halaman, supaya link yang menyala bergerak searah scroll.
const NAV_LINKS = [
  { id: "beranda", label: "Beranda" },
  { id: "menu", label: "Menu" },
  { id: "riwayat", label: "Riwayat" },
  { id: "tentang", label: "Tentang" },
  { id: "cabang", label: "Cabang" },
  { id: "faq", label: "FAQ" },
];
const SECTION_IDS = NAV_LINKS.map((link) => link.id);

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

// Lauk utama = empat lauk teratas di menu (urutannya ikut nota cabang: ayam, nila, lele, bandeng presto).
// Lele didahulukan karena itu yang paling dikenal dari Sambal Joelid, sekaligus kata yang tampil sebelum menu termuat.
const FIRST_WORD = "lele";

function mainDishes(menuItems = []) {
  const dishes = menuItems
    .filter((item) => item.category === "Lauk")
    .slice(0, 4)
    .map((item) => ({ word: item.name.toLowerCase(), price: Number(item.price) }));
  const first = dishes.findIndex((dish) => dish.word === FIRST_WORD);
  return first > 0 ? [...dishes.slice(first), ...dishes.slice(0, first)] : dishes;
}

function joinWords(words) {
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")}${words.length > 2 ? "," : ""} dan ${words.at(-1)}`;
}

function AccountButton() {
  const [role, setRole] = useState(() => getSession()?.user.role);

  if (DASHBOARD_BY_ROLE[role]) {
    return <Link className="button button--nav" to={DASHBOARD_BY_ROLE[role]}>Dashboard</Link>;
  }

  if (role) {
    const logout = () => {
      clearSession();
      setRole(undefined);
    };
    return <button className="button button--nav" type="button" onClick={logout}>Keluar</button>;
  }

  return <Link className="button button--nav" to="/login">Masuk</Link>;
}

export default function LandingHero({ branchCount, menuItems = [] }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const heroRef = useRef(null);
  const dishes = mainDishes(menuItems);
  const words = dishes.length ? dishes.map((dish) => dish.word) : [FIRST_WORD];
  const typed = useTypedWord(words, heroRef);
  const shownDish = typed.text ? dishes[typed.index] : undefined;
  const startPrice = dishes.length ? Math.min(...dishes.map((dish) => dish.price)) : 0;
  const activeSection = useActiveSection(SECTION_IDS);

  return (
    <header className="hero-section" id="beranda" ref={heroRef}>
      <div className="hero-grid" aria-hidden="true" />
      {/* Nav menempel di atas layar. Sengaja di luar .hero-container yang punya z-index sendiri,
          supaya tidak tertimpa isi section lain saat halaman digulir. */}
      <nav className="site-nav" aria-label="Navigasi utama">
        <BrandMark />
        <button
          className="mobile-nav-toggle"
          type="button"
          aria-expanded={mobileNavOpen}
          aria-controls="landing-nav-links"
          aria-label={mobileNavOpen ? "Tutup navigasi" : "Buka navigasi"}
          onClick={() => setMobileNavOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
        <div id="landing-nav-links" className={`nav-links${mobileNavOpen ? " nav-links--open" : ""}`}>
          {NAV_LINKS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={activeSection === id ? "true" : undefined}
              onClick={() => setMobileNavOpen(false)}
            >
              {label}
            </a>
          ))}
        </div>
        <AccountButton />
      </nav>

      <div className="hero-container">
        <div className="hero-content">
          <div className="hero-copy">
            <h1 className="hero-title">
              <span className="sr-only">Sambal khas Joelid, temannya {joinWords(words)}.</span>
              <span aria-hidden="true">
                <span className="hero-title-line">Sambal khas Joelid,</span>
                <span className="hero-title-line">temannya</span>
                <span className={`hero-title-line hero-title-typed${typed.still ? " hero-title-typed--still" : ""}`}>
                  <span className="hero-typed">{typed.text}</span>
                  <span className="hero-caret" />
                </span>
              </span>
            </h1>
            <p className="hero-description">
              Menu lengkap dan harganya ada di sini. Pilih yang kamu mau, lalu datang ke cabang terdekat
              untuk makan di tempat atau dibawa pulang.
            </p>
            <div className="hero-actions">
              <a className="button button--yellow" href="#menu">Lihat menu</a>
              <a className="button button--outline" href="#cabang">
                <PinIcon size={16} /> Cari cabang
              </a>
            </div>
            <ul className="hero-stats" aria-label="Sambal Joelid dalam angka">
              {menuItems.length > 0 && <li><strong>{menuItems.length}</strong><span>Pilihan menu</span></li>}
              {branchCount > 0 && <li><strong>{branchCount}</strong><span>Cabang</span></li>}
              {startPrice > 0 && <li><strong>{rupiah.format(startPrice)}</strong><span>Lauk utama mulai</span></li>}
            </ul>
          </div>

          <div className="hero-art-wrap">
            <div className="hero-art-circle">
              <HeroChili3D />
              <div className="hero-art-caption">
                <strong>Pedasnya bikin balik lagi.</strong>
                <span>Sambal khas, teman makan favorit.</span>
              </div>
            </div>
            {/* harga lauk yang sedang diketik di judul; sama dengan yang ada di daftar menu */}
            {shownDish && (
              <div className="hero-art-note" aria-hidden="true" key={shownDish.word}>
                <strong>{shownDish.word}</strong>
                <span>{rupiah.format(shownDish.price)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
